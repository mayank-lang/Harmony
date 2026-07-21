package com.harmony.app.plugins;

import android.content.res.AssetManager;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * LlamaPlugin
 *
 * Capacitor plugin that loads Llama 3.2 1B (GGUF format) via llama.cpp JNI
 * and exposes text generation and status methods to the JS layer.
 *
 * Why GGUF instead of ONNX:
 *   The ONNX external-data format requires ONNX Runtime to allocate the full
 *   model graph + KV cache contiguously at session creation (~2.5 GB peak),
 *   which exceeds the Android process memory ceiling and causes an OOM kill.
 *   llama.cpp mmaps the GGUF file on demand; peak RAM during inference is
 *   ~900 MB–1.2 GB for Llama 3.2 1B q4_0, which fits comfortably.
 */
@CapacitorPlugin(name = "LlamaPlugin")
public class LlamaPlugin extends Plugin {

    private static final String TAG = "LlamaPlugin";

    // GGUF asset path (bypasses Capacitor sync: assets/models/...)
    private static final String GGUF_ASSET = "models/gemma-3-1b-it-Q4_K_M.gguf";
    // Filename inside internal storage
    private static final String GGUF_FILE  = "gemma-3-1b-it-Q4_K_M.gguf";

    // Internal storage directory for the model
    private File modelFile;

    // State flags
    private boolean isModelReady   = false;
    private boolean isModelLoading = false;
    private volatile boolean cancelGeneration = false;

    // Single-thread executor — inference must never block the main thread
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    // =========================================================================
    // loadModel
    // =========================================================================

    @PluginMethod
    public void loadModel(PluginCall call) {
        if (isModelReady) {
            JSObject r = new JSObject();
            r.put("status", "ready");
            call.resolve(r);
            return;
        }
        if (isModelLoading) {
            JSObject r = new JSObject();
            r.put("status", "loading");
            call.resolve(r);
            return;
        }

        isModelLoading = true;
        notifyProgress("loading", 0, "Starting…");

        executor.execute(() -> {
            try {
                modelFile = new File(
                    new File(getContext().getFilesDir(), "llama_model"),
                    GGUF_FILE
                );
                if (!modelFile.getParentFile().exists()) {
                    modelFile.getParentFile().mkdirs();
                }

                // ── Step 1: copy GGUF from APK assets to internal storage ──
                // This happens once on first install. llama.cpp cannot mmap
                // a file that is still inside the APK zip stream — it needs a
                // real filesystem path. The GGUF file is a single ~770 MB file,
                // so the copy is straightforward and uses only an 8 MB buffer.
                // Wipe old model files from previous model versions
                File oldLlama = new File(getContext().getFilesDir(), "llama_model/llama-3.2-1b-q4_0.gguf");
                if (oldLlama.exists()) oldLlama.delete();
                
                File oldIq3 = new File(getContext().getFilesDir(), "llama_model/gemma-3-1b-it-UD-IQ3_XXS.gguf");
                if (oldIq3.exists()) oldIq3.delete();

                if (!modelFile.exists()) {
                    notifyProgress("copying", 5, "Copying model to device storage (first launch only)…");
                    copyGgufAsset(modelFile);
                }

                notifyProgress("initializing", 70, "Loading model into memory…");

                // ── Step 2: llama.cpp loads and mmaps the GGUF ────────────
                int result = LlamaJNI.loadModel(modelFile.getAbsolutePath());
                if (result != 0) {
                    throw new Exception("LlamaJNI.loadModel returned " + result);
                }

                notifyProgress("warming_up", 90, "Warming up AI engine…");

                // ── Step 3: Warm-up generation ────────────────────────────
                // Run a single token generation to initialize the graph and KV cache
                try {
                    String prompt = "<start_of_turn>user\nHello<end_of_turn>\n<start_of_turn>model\n";
                    LlamaJNI.initGeneration(prompt, 1, 0.05f);
                    while (!LlamaJNI.isComplete()) {
                        LlamaJNI.nextToken();
                    }
                } catch (Exception e) {
                    Log.w(TAG, "Warmup failed, but continuing", e);
                }

                isModelReady   = true;
                isModelLoading = false;
                notifyProgress("ready", 100, "Model ready");

                JSObject r = new JSObject();
                r.put("status", "ready");
                call.resolve(r);

            } catch (Throwable e) {
                isModelLoading = false;
                Log.e(TAG, "loadModel failed", e);
                notifyError("loadModel failed: " + e.getMessage());
                call.reject("loadModel failed: " + e.getMessage());
            }
        });
    }

    // =========================================================================
    // generate — streaming chat (Coach.jsx)
    // =========================================================================

    @PluginMethod
    public void generate(PluginCall call) {
        if (!isModelReady) { call.reject("Model not ready"); return; }

        JSONArray messages;
        try { messages = call.getArray("messages"); }
        catch (Exception e) { call.reject("Invalid messages"); return; }

        int maxNewTokens = call.getInt("max_new_tokens", 256);
        float temperature = call.getFloat("temperature", 0.7f);

        call.setKeepAlive(true);

        executor.execute(() -> {
            cancelGeneration = false;
            try {
                String prompt = buildChatPrompt(messages);

                int init = LlamaJNI.initGeneration(prompt, maxNewTokens, temperature);
                if (init != 0) throw new Exception("initGeneration failed (" + init + ")");

                StringBuilder full = new StringBuilder();

                while (!LlamaJNI.isComplete() && !cancelGeneration) {
                    String token = LlamaJNI.nextToken();
                    if (token == null || token.isEmpty()) continue;
                    full.append(token);

                    JSObject update = new JSObject();
                    update.put("status", "update");
                    update.put("text",   full.toString());
                    notifyListeners("llmUpdate", update);
                }

                JSObject result = new JSObject();
                result.put("status", "complete");
                result.put("text",   full.toString().trim());
                call.resolve(result);

            } catch (Exception e) {
                Log.e(TAG, "generate failed", e);
                call.reject("generate failed: " + e.getMessage(), e);
            }
        });
    }

    // =========================================================================
    // generateOnce — one-shot fill (Identity.jsx magic wand)
    // =========================================================================

    @PluginMethod
    public void generateOnce(PluginCall call) {
        if (!isModelReady) { call.reject("Model not ready"); return; }

        JSONArray messages;
        String id = call.getString("id", "0");
        int maxNewTokens = call.getInt("max_new_tokens", 128);
        float temperature = call.getFloat("temperature", 0.05f);
        try { messages = call.getArray("messages"); }
        catch (Exception e) { call.reject("Invalid messages"); return; }

        executor.execute(() -> {
            cancelGeneration = false;
            try {
                String prompt = buildChatPrompt(messages);

                // temperature < 0.05 → greedy path in llama_jni.cpp
                int init = LlamaJNI.initGeneration(prompt, maxNewTokens, temperature);
                if (init != 0) throw new Exception("initGeneration failed (" + init + ")");

                StringBuilder sb = new StringBuilder();
                while (!LlamaJNI.isComplete() && !cancelGeneration) {
                    String token = LlamaJNI.nextToken();
                    if (token != null && !token.isEmpty()) sb.append(token);
                }

                JSObject result = new JSObject();
                result.put("status", "generateOnce_complete");
                result.put("text",   sb.toString().trim());
                result.put("id",     id);
                call.resolve(result);

            } catch (Exception e) {
                Log.e(TAG, "generateOnce failed", e);
                JSObject err = new JSObject();
                err.put("status", "generateOnce_error");
                err.put("error",  e.getMessage());
                err.put("id",     id);
                call.reject(e.getMessage(), e);
            }
        });
    }

    // =========================================================================
    // getStatus
    // =========================================================================

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject r = new JSObject();
        r.put("isModelReady",   isModelReady);
        r.put("isModelLoading", isModelLoading);
        call.resolve(r);
    }

    // =========================================================================
    // stopGeneration
    // =========================================================================

    @PluginMethod
    public void stopGeneration(PluginCall call) {
        cancelGeneration = true;
        call.resolve();
    }

    // =========================================================================
    // Chat prompt builder — Gemma 3 format
    // =========================================================================

    private String buildChatPrompt(JSONArray messages) throws Exception {
        StringBuilder sb = new StringBuilder();
        
        String pendingSystemPrompt = null;

        for (int i = 0; i < messages.length(); i++) {
            JSONObject msg = messages.getJSONObject(i);
            String role    = msg.getString("role");
            String content = msg.getString("content");

            if ("system".equals(role)) {
                pendingSystemPrompt = content;
                continue;
            }

            if ("assistant".equals(role)) role = "model";

            if ("user".equals(role) && pendingSystemPrompt != null) {
                content = pendingSystemPrompt + "\n\n" + content;
                pendingSystemPrompt = null;
            }

            sb.append("<start_of_turn>").append(role).append("\n")
              .append(content).append("<end_of_turn>\n");
        }

        sb.append("<start_of_turn>model\n");
        return sb.toString();
    }

    // =========================================================================
    // GGUF copy helper
    // =========================================================================

    private void copyGgufAsset(File dest) throws IOException {
        AssetManager am = getContext().getAssets();
        long totalBytes = 0;
        try {
            android.content.res.AssetFileDescriptor afd = am.openFd(GGUF_ASSET);
            totalBytes = afd.getLength();
            afd.close();
        } catch (IOException ignored) { /* length unknown — progress will use bytes copied */ }

        final long total = totalBytes;

        try (InputStream in  = am.open(GGUF_ASSET);
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buf    = new byte[128 * 1024]; // 128 KB buffer — minimal RAM use
            long   copied = 0;
            int    read;
            while ((read = in.read(buf)) != -1) {
                out.write(buf, 0, read);
                copied += read;
                if (total > 0) {
                    int pct = (int)(5 + (copied * 65 / total)); // 5–70% range
                    notifyProgress("copying", pct,
                        "Copying model… " + (copied / (1024 * 1024)) + " MB / "
                        + (total  / (1024 * 1024)) + " MB");
                }
            }
        } catch (IOException e) {
            // Clean up partial file so next launch retries
            if (dest.exists()) dest.delete();
            throw e;
        }
    }

    // =========================================================================
    // Notification helpers
    // =========================================================================

    private void notifyProgress(String stage, int percent, String message) {
        JSObject evt = new JSObject();
        evt.put("status",  stage);
        evt.put("percent", percent);
        evt.put("message", message);
        notifyListeners("llmProgress", evt);
    }

    private void notifyError(String message) {
        JSObject evt = new JSObject();
        evt.put("status", "error");
        evt.put("error",  message);
        notifyListeners("llmError", evt);
    }

    // =========================================================================
    // Cleanup
    // =========================================================================

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        LlamaJNI.unloadModel();
        super.handleOnDestroy();
    }
}
