import { Capacitor, registerPlugin } from '@capacitor/core';

const LlamaPlugin = registerPlugin('LlamaPlugin');
const isNative = Capacitor.isNativePlatform();

class GlobalAI {
    constructor() {
        // ── Worker ──────────────────────────────────────────────────────────
        this.worker = new Worker(
            new URL('../workers/aiWorker.js', import.meta.url),
            // No { type: 'module' } here — vite.config.js uses worker.format:'iife'
            // so the compiled bundle is a self-contained classic script.
        );
        this.worker.onmessage = (event) => this._handleMessage(event.data);
        this.worker.onerror   = (event) => {
            const msg = `Worker script error: ${event.message} at ${event.filename}:${event.lineno}`;
            console.error('[GlobalAI]', msg);
            if (!isNative) {
                this._notifyLLMListeners('onError', msg);
                this.isModelLoading = false;
            }
        };

        // ── LLM state ───────────────────────────────────────────────────────
        this.isModelReady   = false;
        this.isModelLoading = false;

        // ── Whisper state ────────────────────────────────────────────────────
        this.isWhisperReady   = false;
        this.isWhisperLoading = false;
        this.isTranscribing   = false;

        // ── LLM listener (only one active generation at a time) ─────────────
        // Stored as a plain callbacks object; replaced on each loadLLM() call.
        this._llmCallbacks = null;

        // ── generateOnce promise map ─────────────────────────────────────────
        // Maps id → { resolve, reject } so concurrent one-shot calls can coexist.
        this._onceResolvers = new Map();
        this._onceIdCounter = 0;

        // ── transcribe promise ───────────────────────────────────────────────
        this._transcribeResolver = null;
        this._transcribeRejecter = null;
        this._transcribeProgress = null;

        // ── Whisper ready callbacks ──────────────────────────────────────────
        this._whisperReadyCallbacks  = [];
        this._whisperProgressCallbacks = [];
        this._whisperErrorCallbacks = [];

        this._nativeListenersRegistered = false;
    }

    // =========================================================================
    // LLM — load
    // =========================================================================

    /**
     * Boot the LLM (if not already loading/ready) and register lifecycle callbacks.
     * Safe to call multiple times from different components — subsequent calls
     * just update the active listener without re-triggering the load.
     *
     * @param {{ onProgress?, onReady?, onUpdate?, onComplete?, onError? }} callbacks
     * @returns {() => void} unsubscribe — call in useEffect cleanup
     */
    loadLLM(callbacks = {}) {
        this._llmCallbacks = callbacks;

        if (isNative) {
            if (!this.isModelReady && !this.isModelLoading) {
                this.isModelLoading = true;
                
                if (!this._nativeListenersRegistered) {
                    LlamaPlugin.addListener('llmProgress', (data) => {
                        if (data.status === 'ready') {
                            this.isModelReady = true;
                            this.isModelLoading = false;
                            this._notifyLLMListeners('onReady');
                        } else {
                            this._notifyLLMListeners('onProgress', {
                                status: 'native_progress',
                                stage: data.status, // "loading", "copying", "initializing"
                                message: data.message,
                                percent: data.percent
                            });
                        }
                    });
                    
                    LlamaPlugin.addListener('llmUpdate', (data) => {
                        if (data.status === 'update') {
                            this._notifyLLMListeners('onUpdate', data.text);
                        } else if (data.status === 'complete') {
                            this._notifyLLMListeners('onComplete', data.text);
                        }
                    });
                    
                    this._nativeListenersRegistered = true;
                }

                LlamaPlugin.loadModel().catch(err => {
                    console.error('[GlobalAI] Native loadModel error:', err);
                    this._notifyLLMListeners('onError', err.message);
                    this.isModelLoading = false;
                });
            } else if (this.isModelReady) {
                callbacks.onReady?.();
            }
        } else {
            if (!this.isModelReady && !this.isModelLoading) {
                this.isModelLoading = true;
                this.worker.postMessage({ action: 'load' });
            } else if (this.isModelReady) {
                callbacks.onReady?.();
            }
        }

        return () => {
            // Unsubscribe: if this component's callbacks are still the active
            // ones, clear them so stale callbacks don't fire after unmount.
            if (this._llmCallbacks === callbacks) {
                this._llmCallbacks = null;
            }
        };
    }

    // =========================================================================
    // LLM — streaming generation (for Coach.jsx chat)
    // =========================================================================

    /**
     * Start a streaming generation. Token updates arrive via onUpdate();
     * the final assembled text arrives via onComplete().
     * Requires loadLLM() to have been called first.
     *
     * @param {Array<{ role: string, content: string }>} messages
     */
    generate(messages, options = {}) {
        if (!this.isModelReady) {
            this._notifyLLMListeners('onError', 'Model is not ready yet.');
            return;
        }
        
        const maxNewTokens = options.max_new_tokens || 400;
        const temperature = options.temperature || 0.7;

        if (isNative) {
            LlamaPlugin.generate({ messages, max_new_tokens: maxNewTokens, temperature: temperature, do_sample: true })
                .then(result => {
                    this._notifyLLMListeners('onComplete', result.text);
                })
                .catch(err => {
                    console.error('[GlobalAI] Native generate error:', err);
                    this._notifyLLMListeners('onError', err.message);
                });
        } else {
            this.worker.postMessage({ action: 'generate', messages, max_new_tokens: maxNewTokens, temperature: temperature });
        }
    }

    // =========================================================================
    // LLM — one-shot generation (for Identity.jsx magic-wand fill)
    // =========================================================================

    /**
     * Request a single, non-streaming generation. Returns a Promise that
     * resolves with the generated string once the worker replies.
     *
     * @param {Array<{ role: string, content: string }>} messages
     * @returns {Promise<string>}
     */
    generateOnce(messages, options = {}) {
        const maxNewTokens = options.max_new_tokens || 100;
        return new Promise((resolve, reject) => {
            if (!this.isModelReady) {
                reject(new Error('Model is not ready yet.'));
                return;
            }

            if (isNative) {
                LlamaPlugin.generateOnce({ messages, max_new_tokens: maxNewTokens, temperature: 0.05, do_sample: false })
                    .then(ret => {
                        resolve(ret.text);
                    })
                    .catch(err => {
                        console.error('[GlobalAI] Native generateOnce error:', err);
                        reject(err);
                    });
            } else {
                const id = String(this._onceIdCounter++);
                this._onceResolvers.set(id, { resolve, reject });
                this.worker.postMessage({ action: 'generateOnce', messages, id });
            }
        });
    }

    // =========================================================================
    // LLM — stop generation (abort streaming)
    // =========================================================================

    /**
     * Halts an ongoing streaming generation mid-flight.
     */
    stopGeneration() {
        if (!this.isModelReady) return;
        if (isNative) {
            LlamaPlugin.stopGeneration().catch(err => {
                console.error('[GlobalAI] Native stopGeneration error:', err);
            });
        } else {
            this.worker.postMessage({ action: 'stopGeneration' });
        }
    }

    // =========================================================================
    // Whisper — pre-load
    // =========================================================================

    /**
     * Pre-warm the Whisper ASR model. Optional — transcribe() will load it
     * on-demand if this is never called, but pre-loading improves UX.
     *
     * @param {(progress: object) => void} onProgress
     * @param {() => void} onReady
     */
    loadWhisper(onProgress, onReady, onError) {
        if (onProgress) this._whisperProgressCallbacks.push(onProgress);
        if (onReady)    this._whisperReadyCallbacks.push(onReady);
        if (onError)    this._whisperErrorCallbacks.push(onError);

        if (!this.isWhisperReady && !this.isWhisperLoading) {
            this.isWhisperLoading = true;
            this.worker.postMessage({ action: 'loadWhisper' });
        } else if (this.isWhisperReady) {
            onReady?.();
        }
    }

    // =========================================================================
    // Whisper — transcribe
    // =========================================================================

    /**
     * Transcribe a Float32Array audio buffer using Whisper Tiny.
     * Loads Whisper on-demand if not already ready.
     *
     * @param {Float32Array} audioFloat32Array
     * @param {(progress: object) => void} [onProgress]
     * @returns {Promise<string>} transcribed text
     */
    transcribe(audioFloat32Array, onProgress) {
        if (typeof audioFloat32Array === 'string') {
            return Promise.resolve(audioFloat32Array);
        }
        return new Promise((resolve, reject) => {
            if (this.isTranscribing) {
                reject(new Error('A transcription is already in progress.'));
                return;
            }

            this.isTranscribing          = true;
            this._transcribeResolver     = resolve;
            this._transcribeRejecter     = reject;
            this._transcribeProgress     = onProgress ?? null;

            this.worker.postMessage({ action: 'transcribe', audio: audioFloat32Array });
        });
    }

    // =========================================================================
    // Voice Magic Fill — Identity.jsx
    // Whisper transcribes the audio, then Gemma turns it into an affirmation
    // =========================================================================
    async voiceMagicFill(audioFloat32Array) {
        // Step 1 — transcribe
        const transcribedText = await this.transcribe(audioFloat32Array);
        if (!transcribedText?.trim()) {
            throw new Error('Could not transcribe audio. Please try again.');
        }

        // Step 2 — Gemma generates an affirmation from what was said
        const messages = [
            {
                role: 'user',
                content: `Based on this thought I just expressed: "${transcribedText.trim()}" — write one short personal affirmation or core truth in first person. Maximum 12 words. Only the affirmation, nothing else.`
            }
        ];

        const filledText = await this.generateOnce(messages, { max_new_tokens: 100 });
        return {
            transcribedText: transcribedText.trim(),
            filledText:      filledText.trim(),
        };
    }

    // =========================================================================
    // Voice Chat — Coach.jsx
    // Whisper transcribes the audio, then Gemma streams a response to it
    // =========================================================================
    async voiceChat(audioFloat32Array, conversationHistory = [], options = {}) {
        // Step 1 — transcribe
        const transcribedText = await this.transcribe(audioFloat32Array);
        if (!transcribedText?.trim()) {
            throw new Error('Could not transcribe audio. Please try again.');
        }

        const trimmed = transcribedText.trim();

        // Step 2 — append transcribed text as the new user turn and generate
        // Streaming tokens arrive via the onUpdate/onComplete callbacks
        // that Coach.jsx already has registered via loadLLM()
        this.generate([
            ...conversationHistory,
            { role: 'user', content: trimmed }
        ], options);

        // Return the text so the UI can display the user bubble immediately
        return trimmed;
    }

    // =========================================================================
    // Internal — message router
    // =========================================================================

    _handleMessage(data) {
        const { status } = data;

        switch (status) {

            // ── LLM loading ────────────────────────────────────────────────
            case 'loading':
                this.isModelLoading = true;
                break;

            case 'progress':
                this._notifyLLMListeners('onProgress', data.progress);
                break;

            case 'fetch_progress':
                // Raw byte-level progress emitted by the patched fetch() in the
                // worker during the 1.58 GB weight download. Forwarded as a
                // special progress object so the UI can distinguish between
                // "downloading weights" and "initialising model graph".
                this._notifyLLMListeners('onProgress', {
                    status:  'fetch_progress',
                    file:    data.file,
                    loaded:  data.loaded,
                    total:   data.total,
                    percent: data.total > 0
                        ? Math.round((data.loaded / data.total) * 100)
                        : 0,
                });
                break;

            case 'ready':
                this.isModelReady   = true;
                this.isModelLoading = false;
                this._notifyLLMListeners('onReady');
                break;

            // ── Streaming generation ───────────────────────────────────────
            case 'update':
                this._notifyLLMListeners('onUpdate', data.text);
                break;

            case 'complete':
                this._notifyLLMListeners('onComplete', data.text);
                break;

            // ── One-shot generation ────────────────────────────────────────
            case 'generateOnce_complete': {
                const resolver = this._onceResolvers.get(data.id);
                if (resolver) {
                    resolver.resolve(data.text);
                    this._onceResolvers.delete(data.id);
                }
                break;
            }

            case 'generateOnce_error': {
                const resolver = this._onceResolvers.get(data.id);
                if (resolver) {
                    resolver.reject(new Error(data.error));
                    this._onceResolvers.delete(data.id);
                }
                break;
            }

            // ── Whisper loading ────────────────────────────────────────────
            case 'loading_whisper':
                this.isWhisperLoading = true;
                break;

            case 'whisper_progress':
                this._whisperProgressCallbacks.forEach(cb => cb(data.progress));
                break;

            case 'whisper_ready':
                this.isWhisperReady   = true;
                this.isWhisperLoading = false;
                this._whisperReadyCallbacks.forEach(cb => cb());
                // Don't clear the arrays — late subscribers (e.g. lazy routes)
                // should still receive onReady via loadWhisper().
                break;

            // ── Transcription ──────────────────────────────────────────────
            case 'transcribing':
                // Worker has started the ASR pass — nothing to do on this side
                // beyond what isTranscribing already signals.
                break;

            case 'transcribe_complete':
                this.isTranscribing = false;
                this._transcribeResolver?.(data.text);
                this._transcribeResolver = null;
                this._transcribeRejecter = null;
                this._transcribeProgress = null;
                break;

            // ── Errors ────────────────────────────────────────────────────
            case 'error':
                console.error('[GlobalAI Worker Error]', data.error);

                // If a transcription was in flight, reject its promise.
                if (this.isTranscribing) {
                    this.isTranscribing = false;
                    this._transcribeRejecter?.(new Error(data.error));
                    this._transcribeResolver = null;
                    this._transcribeRejecter = null;
                    this._transcribeProgress = null;
                }

                // If a generateOnce was in flight, reject all pending promises.
                // (In practice only one fires at a time, but be safe.)
                if (this._onceResolvers.size > 0) {
                    this._onceResolvers.forEach(({ reject }) => reject(new Error(data.error)));
                    this._onceResolvers.clear();
                }

                // Reset loading flags so components can retry.
                this.isModelLoading   = false;
                this.isWhisperLoading = false;

                this._whisperErrorCallbacks.forEach(cb => cb(data.error));
                this._notifyLLMListeners('onError', data.error);
                break;

            default:
                console.warn('[GlobalAI] Unknown worker message status:', status, data);
        }
    }

    // =========================================================================
    // Internal — helpers
    // =========================================================================

    /**
     * Fire a named callback on the active LLM listener, if registered.
     * @param {'onProgress'|'onReady'|'onUpdate'|'onComplete'|'onError'} name
     * @param {*} [payload]
     */
    _notifyLLMListeners(name, payload) {
        if (!this._llmCallbacks) return;
        try {
            this._llmCallbacks[name]?.(payload);
        } catch (err) {
            console.error(`[GlobalAI] Exception in ${name} callback:`, err);
        }
    }
}

// Export a single shared instance — imported directly by Coach.jsx,
// Identity.jsx, and any other consumer.
export const globalAI = new GlobalAI();
