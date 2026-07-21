// LlamaWrapper.mm — Objective-C++ (note the .mm extension, not .m)
// This file compiles as C++ so it can call the llama.cpp C API directly.
// Swift cannot import C++ headers; Obj-C++ is the bridge layer.
 
#import "LlamaWrapper.h"
#import <os/log.h>
#include "llama.h"   // path resolved by Xcode header search paths
 
#define LOG_TAG "LlamaWrapper"
#define LOGI(fmt, ...) os_log(OS_LOG_DEFAULT, "[" LOG_TAG "] " fmt, ##__VA_ARGS__)
#define LOGE(fmt, ...) os_log_error(OS_LOG_DEFAULT, "[" LOG_TAG "] " fmt, ##__VA_ARGS__)
 
// ── Globals (one model loaded per app lifetime) ───────────────────────────────
static llama_model*   g_model   = nullptr;
static llama_context* g_ctx     = nullptr;
static llama_sampler* g_sampler = nullptr;
static int            g_n_vocab = 0;
static int            g_n_ctx   = 0;
 
// ── Generation state ──────────────────────────────────────────────────────────
static llama_pos g_n_past      = 0;
static int       g_n_remaining = 0;
static bool      g_complete    = true;
 
static void free_sampler() {
    if (g_sampler) { llama_sampler_free(g_sampler); g_sampler = nullptr; }
}
 
@implementation LlamaWrapper
 
// ── loadModel ─────────────────────────────────────────────────────────────────
 
- (int)loadModel:(NSString *)modelPath {
    llama_backend_init();
 
    llama_model_params mp = llama_model_default_params();
    // Metal GPU offload — all layers to the Apple GPU / Neural Engine.
    // On iOS, llama.cpp auto-detects Metal when GGML_METAL is ON in CMake.
    // This is the iOS equivalent of GGML_VULKAN on Android.
    mp.n_gpu_layers = 99;
 
    const char* path = [modelPath UTF8String];
    LOGI("Loading model: %{public}s", path);
    g_model = llama_load_model_from_file(path, mp);
 
    if (!g_model) {
        LOGE("llama_load_model_from_file failed");
        return -1;
    }
 
    llama_context_params cp = llama_context_default_params();
    cp.n_ctx        = 2048;
    // On iOS, Apple Silicon has high-bandwidth unified memory so 4 threads
    // works well. Adjust down to 2 if the device runs hot (older iPhones).
    cp.n_threads    = 4;
    cp.n_threads_batch = 4;
    cp.n_batch      = 512;
    cp.flash_attn   = true;
 
    g_ctx = llama_new_context_with_model(g_model, cp);
    if (!g_ctx) {
        LOGE("llama_new_context_with_model failed");
        llama_free_model(g_model);
        g_model = nullptr;
        return -1;
    }
 
    g_n_vocab = llama_n_vocab(g_model);
    g_n_ctx   = (int)llama_n_ctx(g_ctx);
    LOGI("Model loaded. vocab=%d ctx=%d", g_n_vocab, g_n_ctx);
    return 0;
}
 
// ── initGeneration ────────────────────────────────────────────────────────────
 
- (int)initGeneration:(NSString *)prompt
           maxTokens:(int)maxTokens
          temperature:(float)temperature {
    if (!g_model || !g_ctx) return -1;
 
    const char* text = [prompt UTF8String];
 
    // Tokenise
    int n_prompt = -llama_tokenize(
        g_model, text, (int)strlen(text),
        nullptr, 0, true, true);
    if (n_prompt <= 0) { LOGE("Tokenisation failed"); return -1; }
 
    std::vector<llama_token> tokens(n_prompt);
    llama_tokenize(g_model, text, (int)strlen(text),
        tokens.data(), n_prompt, true, true);
 
    // Clear KV cache
    llama_kv_cache_clear(g_ctx);
    g_n_past = 0;
    free_sampler();
 
    // Decode prompt — only request logits for last token
    llama_batch batch = llama_batch_init(n_prompt, 0, 1);
    for (int i = 0; i < n_prompt; i++) {
        batch.token   [i]    = tokens[i];
        batch.pos     [i]    = i;
        batch.n_seq_id[i]    = 1;
        batch.seq_id  [i][0] = 0;
        batch.logits  [i]    = (i == n_prompt - 1) ? 1 : 0;
    }
    batch.n_tokens = n_prompt;
 
    if (llama_decode(g_ctx, batch) != 0) {
        llama_batch_free(batch);
        LOGE("llama_decode (prompt) failed");
        return -1;
    }
    llama_batch_free(batch);
    g_n_past = n_prompt;
 
    // Build sampler chain — identical to llama_jni.cpp on Android
    llama_sampler_chain_params scp = llama_sampler_chain_default_params();
    g_sampler = llama_sampler_chain_init(scp);
 
    if (temperature < 0.05f) {
        llama_sampler_chain_add(g_sampler, llama_sampler_init_greedy());
    } else {
        llama_sampler_chain_add(g_sampler, llama_sampler_init_penalties(64, 1.1f, 0.0f, 0.0f));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_top_k(40));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_top_p(0.90f, 1));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_temp(temperature));
        llama_sampler_chain_add(g_sampler, llama_sampler_init_dist(42));
    }
 
    int available   = g_n_ctx - n_prompt - 8;
    g_n_remaining   = std::min(maxTokens, available);
    g_complete      = false;
    return 0;
}
 
// ── nextToken ─────────────────────────────────────────────────────────────────
 
- (nullable NSString *)nextToken {
    if (g_complete || !g_ctx || !g_sampler || g_n_remaining <= 0) {
        g_complete = true;
        return @"";
    }
 
    llama_token next = llama_sampler_sample(g_sampler, g_ctx, -1);
 
    if (llama_token_is_eog(g_model, next)) {
        g_complete = true;
        return @"";
    }
 
    char piece[512];
    int n = llama_token_to_piece(g_model, next, piece, sizeof(piece) - 1, 0, true);
    if (n < 0) { g_complete = true; return @""; }
    piece[n] = '\0';
 
    llama_batch batch = llama_batch_init(1, 0, 1);
    batch.token   [0]    = next;
    batch.pos     [0]    = g_n_past;
    batch.n_seq_id[0]    = 1;
    batch.seq_id  [0][0] = 0;
    batch.logits  [0]    = 1;
    batch.n_tokens       = 1;
 
    if (llama_decode(g_ctx, batch) != 0) {
        llama_batch_free(batch);
        g_complete = true;
        return @"";
    }
    llama_batch_free(batch);
 
    g_n_past++;
    g_n_remaining--;
    if (g_n_remaining <= 0) g_complete = true;
 
    return [NSString stringWithUTF8String:piece] ?: @"";
}
 
// ── isComplete ────────────────────────────────────────────────────────────────
 
- (BOOL)isComplete {
    return (BOOL)g_complete;
}
 
// ── unloadModel ───────────────────────────────────────────────────────────────
 
- (void)unloadModel {
    g_complete = true;
    free_sampler();
    if (g_ctx)   { llama_free(g_ctx);          g_ctx   = nullptr; }
    if (g_model) { llama_free_model(g_model);   g_model = nullptr; }
    llama_backend_free();
}
 
@end
