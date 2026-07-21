package com.harmony.app.plugins;

/**
 * LlamaJNI
 *
 * Thin Java class that declares the native methods implemented in llama_jni.cpp.
 * LlamaPlugin calls these methods; this class does nothing else.
 */
public class LlamaJNI {

    static {
        System.loadLibrary("llama_jni");
    }

    /** Load the GGUF model from an absolute filesystem path. Returns 0 on success. */
    public static native int loadModel(String modelPath);

    /**
     * Tokenize the prompt, fill the KV cache, and configure the sampler.
     * Must be called before nextToken().
     * @param temperature  Use < 0.05 for greedy (generateOnce), ~0.7 for chat.
     * Returns 0 on success.
     */
    public static native int initGeneration(String prompt, int maxTokens, float temperature);

    /**
     * Generate and return the next token as a UTF-8 string.
     * Returns an empty string when generation is complete.
     */
    public static native String nextToken();

    /** Returns true when generation has finished (EOS or maxTokens reached). */
    public static native boolean isComplete();

    /** Free the model and context. Safe to call even if loadModel was never called. */
    public static native void unloadModel();
}
