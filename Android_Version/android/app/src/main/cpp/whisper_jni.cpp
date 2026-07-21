#include <jni.h>
#include <string>
#include <vector>
#include <android/log.h>
#include "whisper.h"

#define LOG_TAG "WhisperJNI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO,  LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

static whisper_context * g_whisper_ctx = nullptr;

extern "C" {

JNIEXPORT jint JNICALL
Java_com_harmony_app_plugins_WhisperJNI_loadModel(JNIEnv* env, jclass, jstring jpath) {
    const char* path = env->GetStringUTFChars(jpath, nullptr);
    struct whisper_context_params cparams = whisper_context_default_params();
    cparams.use_gpu = false;
    
    g_whisper_ctx = whisper_init_from_file_with_params(path, cparams);
    env->ReleaseStringUTFChars(jpath, path);
    
    if (!g_whisper_ctx) {
        LOGE("Failed to load whisper model");
        return -1;
    }
    LOGI("Whisper model loaded");
    return 0;
}

JNIEXPORT jstring JNICALL
Java_com_harmony_app_plugins_WhisperJNI_transcribe(JNIEnv* env, jclass, jshortArray jpcm) {
    if (!g_whisper_ctx) return env->NewStringUTF("");
    
    jsize len = env->GetArrayLength(jpcm);
    jshort* pcm = env->GetShortArrayElements(jpcm, nullptr);
    
    std::vector<float> pcmf32(len);
    for (int i = 0; i < len; i++) {
        pcmf32[i] = (float)pcm[i] / 32768.0f;
    }
    env->ReleaseShortArrayElements(jpcm, pcm, JNI_ABORT);
    
    whisper_full_params wparams = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    wparams.print_progress   = false;
    wparams.print_special    = false;
    wparams.print_realtime   = false;
    wparams.print_timestamps = false;
    wparams.translate        = false;
    wparams.language         = "en";
    wparams.n_threads        = 2;
    wparams.single_segment   = true;
    wparams.no_context       = true;
    
    if (whisper_full(g_whisper_ctx, wparams, pcmf32.data(), pcmf32.size()) != 0) {
        LOGE("whisper_full failed");
        return env->NewStringUTF("");
    }
    
    int n_segments = whisper_full_n_segments(g_whisper_ctx);
    std::string result = "";
    for (int i = 0; i < n_segments; i++) {
        const char * text = whisper_full_get_segment_text(g_whisper_ctx, i);
        if (text) {
            result += text;
        }
    }
    
    return env->NewStringUTF(result.c_str());
}

JNIEXPORT void JNICALL
Java_com_harmony_app_plugins_WhisperJNI_unloadModel(JNIEnv*, jclass) {
    if (g_whisper_ctx) {
        whisper_free(g_whisper_ctx);
        g_whisper_ctx = nullptr;
    }
}

}
