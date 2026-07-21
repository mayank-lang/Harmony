#include <jni.h>
#include <string>
#include <vector>
#include <android/log.h>
#include "llama.h"

#define LOG_TAG "LlamaJNI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO,  LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

// ── Persistent model state (lives for the app lifetime) ──────────────────────
static llama_model*   g_model   = nullptr;
static llama_context* g_ctx     = nullptr;
static int            g_n_vocab = 0;

// ── Per-generation state (reset on each initGeneration call) ─────────────────
static llama_sampler* g_sampler     = nullptr;
static llama_pos      g_n_past      = 0;   // tokens decoded so far (prompt + generated)
static int            g_n_remaining = 0;   // max new tokens still allowed
static bool           g_complete    = true;
static int            g_n_ctx       = 0;
static std::vector<llama_token> g_session_tokens; // Session token history for KV cache reuse

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

static void free_sampler() {
    if (g_sampler) {
        llama_sampler_free(g_sampler);
        g_sampler = nullptr;
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// JNI exports
// ─────────────────────────────────────────────────────────────────────────────
extern "C" {

// ---------------------------------------------------------------------------
// loadModel(String modelPath) → 0 on success, -1 on failure
//
// modelPath should be the absolute path to the .gguf file on internal storage.
// llama.cpp mmaps the file — the full 770 MB is never copied into the heap.
// ---------------------------------------------------------------------------
JNIEXPORT jint JNICALL
Java_com_harmony_app_plugins_LlamaJNI_loadModel(
    JNIEnv* env, jclass, jstring jpath
) {
    llama_backend_init();

    llama_model_params mp = llama_model_default_params();
    // Vulkan disabled per user request
    mp.n_gpu_layers = 0;

    const char* path = env->GetStringUTFChars(jpath, nullptr);
    LOGI("Loading model from: %s", path);
    g_model = llama_model_load_from_file(path, mp);
    env->ReleaseStringUTFChars(jpath, path);

    if (!g_model) { LOGE("llama_model_load_from_file failed"); return -1; }

    llama_context_params cp = llama_context_default_params();
    cp.n_ctx        = 2048;  // increased to 2048 — supports longer structured context
    cp.n_threads    = 6;    // 6 threads per user request
    cp.n_threads_batch = 6;
    cp.n_batch      = 256;
    // Removed flash_attn_type as it can cause GGML_ASSERT aborts on CPUs that don't fully support it

    g_ctx = llama_init_from_model(g_model, cp);
    if (!g_ctx) {
        LOGE("llama_init_from_model failed");
        llama_model_free(g_model);
        g_model = nullptr;
        return -1;
    }

    g_n_ctx = (int)llama_n_ctx(g_ctx);
    LOGI("Context size: %d", g_n_ctx);

    g_n_vocab = llama_vocab_n_tokens(llama_model_get_vocab(g_model));
    LOGI("Model loaded. Vocab: %d, GPU layers: 99", g_n_vocab);
    return 0;
}

// ---------------------------------------------------------------------------
// initGeneration(String prompt, int maxTokens, float temperature) → 0 / -1
//
// Tokenizes the prompt, runs the prompt through the model (fills KV cache),
// and sets up the sampler for the given temperature. After this call,
// nextToken() can be called in a loop to stream generated tokens.
// ---------------------------------------------------------------------------
JNIEXPORT jint JNICALL
Java_com_harmony_app_plugins_LlamaJNI_initGeneration(
    JNIEnv* env, jclass, jstring jprompt, jint maxTokens, jfloat temperature
) {
    if (!g_model || !g_ctx) {
        LOGE("initGeneration: model not loaded");
        return -1;
    }

    const char* prompt = env->GetStringUTFChars(jprompt, nullptr);

    // ── Tokenize ─────────────────────────────────────────────────────────────
    // First call with nullptr to get token count, second to fill the vector.
    int n_prompt = -llama_tokenize(
        llama_model_get_vocab(g_model), prompt, (int)strlen(prompt),
        nullptr, 0, /*add_special=*/true, /*parse_special=*/true
    );
    if (n_prompt <= 0) {
        env->ReleaseStringUTFChars(jprompt, prompt);
        LOGE("Tokenization failed");
        return -1;
    }
    std::vector<llama_token> tokens(n_prompt);
    llama_tokenize(
        llama_model_get_vocab(g_model), prompt, (int)strlen(prompt),
        tokens.data(), n_prompt,
        /*add_special=*/true, /*parse_special=*/true
    );
    env->ReleaseStringUTFChars(jprompt, prompt);
    LOGI("Prompt tokens: %d", n_prompt);

    // ── KV Cache Reuse ────────────────────────────────────────────────────────
    int match_len = 0;
    while (match_len < (int)g_session_tokens.size() && match_len < n_prompt && g_session_tokens[match_len] == tokens[match_len]) {
        match_len++;
    }

    if (match_len < g_n_past) {
        // Remove discarded tokens from the KV cache
        llama_memory_seq_rm(llama_get_memory(g_ctx), -1, match_len, -1);
        g_n_past = match_len;
    }

    g_session_tokens.resize(match_len);
    free_sampler();

    // ── Decode only the NEW part of the prompt in chunks ──────────────────────
    int n_batch = 256;
    llama_batch batch = llama_batch_init(n_batch, 0, 1);
    
    // Only loop over new tokens
    for (int i = match_len; i < n_prompt; i += n_batch) {
        int n_eval = std::min(n_batch, n_prompt - i);
        batch.n_tokens = n_eval;
        for (int j = 0; j < n_eval; j++) {
            batch.token[j] = tokens[i + j];
            batch.pos[j] = i + j;
            batch.n_seq_id[j] = 1;
            batch.seq_id[j][0] = 0;
            // Only need logits for the absolute final token
            batch.logits[j] = (i + j == n_prompt - 1) ? 1 : 0;
        }
        
        if (llama_decode(g_ctx, batch) != 0) {
            llama_batch_free(batch);
            LOGE("llama_decode (prompt) failed at chunk %d", i);
            return -1;
        }
    }
    
    llama_batch_free(batch);
    g_n_past = n_prompt;

    for (int i = match_len; i < n_prompt; i++) {
        g_session_tokens.push_back(tokens[i]);
    }

    // ── Set up sampler ────────────────────────────────────────────────────────
    llama_sampler_chain_params scp = llama_sampler_chain_default_params();
    g_sampler = llama_sampler_chain_init(scp);

    if (temperature < 0.05f) {
        // Greedy — deterministic, used for one-shot fills (Identity.jsx)
        llama_sampler_chain_add(g_sampler, llama_sampler_init_greedy());
    } else {
        // Temperature sampling — used for chat (Coach.jsx)
        llama_sampler_chain_add(g_sampler, llama_sampler_init_top_k(40));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_top_p(0.9f, 1));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_temp(temperature));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_dist(42));
    }

    // Clamp max new tokens to whatever space is left after the prompt
    int available = g_n_ctx - (int)n_prompt - 8; // 8 token safety margin
    if (available <= 0) {
        LOGE("Prompt too long for context window (%d tokens, ctx=%d)", (int)n_prompt, g_n_ctx);
        return -1;
    }
    g_n_remaining = std::min((int)maxTokens, available);
    LOGI("Generating up to %d tokens (%d requested, %d available)", g_n_remaining, (int)maxTokens, available);
    
    g_complete    = false;
    return 0;
}

// ---------------------------------------------------------------------------
// nextToken() → decoded token string
//
// Returns the next generated token as a UTF-8 string.
// Returns an empty string when generation is complete.
// Call isComplete() to distinguish "empty token" from "done".
// ---------------------------------------------------------------------------
JNIEXPORT jstring JNICALL
Java_com_harmony_app_plugins_LlamaJNI_nextToken(JNIEnv* env, jclass) {
    if (g_complete || !g_ctx || !g_sampler || g_n_remaining <= 0) {
        g_complete = true;
        return env->NewStringUTF("");
    }

    // ── Sample next token ─────────────────────────────────────────────────────
    // llama_sampler_sample reads logits from the last decoded position (-1)
    // and applies the configured sampler chain.
    llama_token next = llama_sampler_sample(g_sampler, g_ctx, -1);

    // ── End-of-generation check ───────────────────────────────────────────────
    // llama_token_is_eog handles EOS, EOT, and any model-specific stop tokens.
    if (llama_vocab_is_eog(llama_model_get_vocab(g_model), next)) {
        g_complete = true;
        return env->NewStringUTF("");
    }

    g_session_tokens.push_back(next);

    // ── Decode token ID → text piece ──────────────────────────────────────────
    char piece[512];
    int n = llama_token_to_piece(llama_model_get_vocab(g_model), next, piece, sizeof(piece) - 1, 0, true);
    if (n < 0) {
        g_complete = true;
        return env->NewStringUTF("");
    }
    piece[n] = '\0';

    // ── Schedule decode for the next step ────────────────────────────────────
    llama_batch batch = llama_batch_init(1, 0, 1);
    batch.token   [0]    = next;
    batch.pos     [0]    = g_n_past;
    batch.n_seq_id[0]    = 1;
    batch.seq_id  [0][0] = 0;
    batch.logits  [0]    = 1; // need logits for the next sample call
    batch.n_tokens       = 1;

    if (llama_decode(g_ctx, batch) != 0) {
        llama_batch_free(batch);
        LOGE("llama_decode (token step) failed");
        g_complete = true;
        return env->NewStringUTF("");
    }
    llama_batch_free(batch);

    g_n_past++;
    g_n_remaining--;
    if (g_n_remaining <= 0) g_complete = true;

    return env->NewStringUTF(piece);
}

// ---------------------------------------------------------------------------
// isComplete() → true when generation has finished
// ---------------------------------------------------------------------------
JNIEXPORT jboolean JNICALL
Java_com_harmony_app_plugins_LlamaJNI_isComplete(JNIEnv*, jclass) {
    return (jboolean)g_complete;
}

// ---------------------------------------------------------------------------
// unloadModel() — free all resources
// ---------------------------------------------------------------------------
JNIEXPORT void JNICALL
Java_com_harmony_app_plugins_LlamaJNI_unloadModel(JNIEnv*, jclass) {
    g_complete = true;
    g_session_tokens.clear();
    free_sampler();
    if (g_ctx)   { llama_free(g_ctx);          g_ctx   = nullptr; }
    if (g_model) { llama_model_free(g_model);   g_model = nullptr; }
    llama_backend_free();
    LOGI("Model unloaded");
}

} // extern "C"
