import { pipeline, env } from '@huggingface/transformers';

// ---------------------------------------------------------------------------
// URL resolution — works both when bundled under /assets/ and served from root
// ---------------------------------------------------------------------------
const workerUrl = new URL(self.location.href);
const isBundledAssetWorker = workerUrl.pathname.includes('/assets/');
const publicRootUrl = isBundledAssetWorker
    ? new URL('../', workerUrl)
    : new URL('/', workerUrl);
const localModelsUrl = new URL('models/', publicRootUrl).href;
const localWasmUrl   = new URL('wasm/',   publicRootUrl).href;

// ---------------------------------------------------------------------------
// Global error capture — surface every failure to the main thread so the UI
// never silently hangs at 0%.
// ---------------------------------------------------------------------------
self.addEventListener('error', (event) => {
    self.postMessage({
        status: 'error',
        error: `Worker Error: ${event.message} at ${event.filename}:${event.lineno}:${event.colno}`,
    });
});
self.addEventListener('unhandledrejection', (event) => {
    const reason    = event.reason;
    const errorText = reason instanceof Error
        ? `${reason.message}\n${reason.stack}`
        : String(reason);
    self.postMessage({ status: 'error', error: `Worker Unhandled Rejection: ${errorText}` });
});

// ---------------------------------------------------------------------------
// fetch() override — streaming pass-through with progress reporting
// ---------------------------------------------------------------------------
const CHUNK_TIMEOUT_MS   = 30_000;   // 30 s max gap between consecutive chunks
const OVERALL_TIMEOUT_MS = 900_000;  // 15 min wall-clock limit per file

const _nativeFetch = self.fetch.bind(self);

self.fetch = async function patchedFetch(input, init = {}) {
    const url = typeof input === 'string' ? input : input.url;

    // Only intercept large binary model files from our local origin.
    // JSON configs, tokenizer files, etc. fall through to the real fetch.
    const isLocalModelFile =
        url.startsWith(localModelsUrl) &&
        (url.endsWith('.onnx_data') || url.endsWith('.onnx') || url.endsWith('.bin'));

    if (!isLocalModelFile) {
        return _nativeFetch(input, init);
    }

    const fileName = url.split('/').pop();

    // -- Overall timeout --
    const overallAbort = new AbortController();
    const overallTimer = setTimeout(() => {
        overallAbort.abort(
            new Error(`Overall fetch timeout after ${OVERALL_TIMEOUT_MS / 1000}s for ${fileName}`)
        );
    }, OVERALL_TIMEOUT_MS);

    let response;
    try {
        response = await _nativeFetch(url, {
            signal: overallAbort.signal,
            cache:  'no-store', // prevent WebView from trying to cache a large file
        });
    } catch (err) {
        clearTimeout(overallTimer);
        throw new Error(`fetch() failed for ${fileName}: ${err.message}`);
    }

    if (!response.ok) {
        clearTimeout(overallTimer);
        throw new Error(`HTTP ${response.status} ${response.statusText} fetching ${fileName}`);
    }

    const contentLength = parseInt(response.headers.get('Content-Length') || '0', 10);

    let loaded = 0;
    self.postMessage({ status: 'fetch_progress', file: fileName, loaded: 0, total: contentLength });

    const reader = response.body.getReader();

    const stream = new ReadableStream({
        async pull(controller) {
            let chunkTimer;
            const timeoutPromise = new Promise((_, reject) => {
                chunkTimer = setTimeout(
                    () => reject(new Error(
                        `Chunk stall after ${CHUNK_TIMEOUT_MS / 1000}s at byte ${loaded} of ${fileName}`
                    )),
                    CHUNK_TIMEOUT_MS
                );
            });

            try {
                const { done, value } = await Promise.race([reader.read(), timeoutPromise]);
                clearTimeout(chunkTimer);

                if (done) {
                    clearTimeout(overallTimer);
                    self.postMessage({
                        status: 'fetch_progress',
                        file:   fileName,
                        loaded: contentLength || loaded,
                        total:  contentLength || loaded,
                    });
                    controller.close();
                    return;
                }

                loaded += value.byteLength;
                self.postMessage({
                    status: 'fetch_progress',
                    file:   fileName,
                    loaded,
                    total:  contentLength || loaded,
                });
                controller.enqueue(value);
            } catch (err) {
                clearTimeout(chunkTimer);
                overallAbort.abort();
                self.postMessage({ status: 'error', error: err.message });
                controller.error(err);
            }
        },
        cancel(reason) {
            clearTimeout(overallTimer);
            reader.cancel(reason);
        }
    });

    return new Response(stream, {
        status:  200,
        headers: {
            'Content-Type':   'application/octet-stream',
            ...(contentLength ? { 'Content-Length': String(contentLength) } : {}),
        },
    });
};

// ---------------------------------------------------------------------------
// transformers.js / ONNX Runtime environment
// ---------------------------------------------------------------------------
const LLM_DEVICE = 'wasm';
const LLM_DTYPE  = 'q4';

env.allowLocalModels  = true;
env.allowRemoteModels = false;
env.localModelPath    = localModelsUrl;

env.backends.onnx         = env.backends.onnx         ?? {};
env.backends.onnx.wasm    = env.backends.onnx.wasm    ?? {};

env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths  = localWasmUrl;
env.backends.onnx.wasm.proxy = false;

// ---------------------------------------------------------------------------
// Whisper ASR Pipeline singleton
// ---------------------------------------------------------------------------
class WhisperSingleton {
    static task        = 'automatic-speech-recognition';
    static model       = 'onnx-community/whisper-tiny.en';
    static instance    = null;
    static initPromise = null;

    static async getInstance(progress_callback = null) {
        if (this.initPromise !== null) return this.initPromise;

        this.initPromise = (async () => {
            this.instance = await pipeline(this.task, this.model, {
                progress_callback,
                device: LLM_DEVICE,
                dtype:  LLM_DTYPE,
            });
            return this.instance;
        })().catch((error) => {
            this.initPromise = null;
            throw error;
        });

        return this.initPromise;
    }
}

// ---------------------------------------------------------------------------
// Message dispatcher
// ---------------------------------------------------------------------------
self.addEventListener('message', async (event) => {
    const { action, audio } = event.data;

    // ── SPEECH RECOGNITION ─────────────────────────────────────────────────

    if (action === 'loadWhisper') {
        try {
            self.postMessage({ status: 'loading_whisper' });
            await WhisperSingleton.getInstance(x => {
                self.postMessage({ status: 'whisper_progress', progress: x });
            });
            self.postMessage({ status: 'whisper_ready' });
        } catch (error) {
            self.postMessage({ status: 'error', error: error.message });
        }
        return;
    }

    if (action === 'transcribe') {
        try {
            self.postMessage({ status: 'loading_whisper' });
            const transcriber = await WhisperSingleton.getInstance(x => {
                self.postMessage({ status: 'whisper_progress', progress: x });
            });

            self.postMessage({ status: 'transcribing' });

            const output = await transcriber(audio, {
                language: 'english',
                task:     'transcribe',
            });

            self.postMessage({ status: 'transcribe_complete', text: output.text });
        } catch (error) {
            self.postMessage({ status: 'error', error: error.message });
        }
        return;
    }
});
