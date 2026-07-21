package com.harmony.app.plugins;

import android.Manifest;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.util.Log;

import androidx.core.app.ActivityCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

class WhisperJNI {
    static {
        System.loadLibrary("whisper_jni");
    }
    public static native int loadModel(String path);
    public static native String transcribe(short[] audio);
    public static native void unloadModel();
}

@CapacitorPlugin(
    name = "WhisperPlugin",
    permissions = {
        @Permission(strings = {Manifest.permission.RECORD_AUDIO}, alias = "microphone")
    }
)
public class WhisperPlugin extends Plugin {
    private static final String TAG = "WhisperPlugin";
    private boolean isModelLoaded = false;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isListening = new AtomicBoolean(false);
    private AudioRecord audioRecord;

    @PluginMethod
    public void loadModel(PluginCall call) {
        if (isModelLoaded) {
            call.resolve();
            return;
        }
        executor.execute(() -> {
            try {
                File modelFile = new File(getContext().getFilesDir(), "ggml-tiny.en.bin");
                if (!modelFile.exists()) {
                    try (InputStream input = getContext().getAssets().open("models/ggml-tiny.en.bin");
                         FileOutputStream output = new FileOutputStream(modelFile)) {
                        byte[] buffer = new byte[8192];
                        int bytesRead;
                        while ((bytesRead = input.read(buffer)) != -1) {
                            output.write(buffer, 0, bytesRead);
                        }
                    }
                }
                int res = WhisperJNI.loadModel(modelFile.getAbsolutePath());
                if (res != 0) throw new Exception("Failed to load Whisper model");
                isModelLoaded = true;
                call.resolve();
            } catch (Exception e) {
                Log.e(TAG, "Error loading model", e);
                call.reject("Error loading model", e);
            }
        });
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        if (ActivityCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissionForAlias("microphone", call, "microphonePermsCallback");
            return;
        }

        if (isListening.get()) {
            call.resolve();
            return;
        }

        isListening.set(true);
        call.resolve();

        executor.execute(() -> {
            int sampleRate = 16000;
            int channelConfig = AudioFormat.CHANNEL_IN_MONO;
            int audioFormat = AudioFormat.ENCODING_PCM_16BIT;
            int minBufferSize = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat);

            // 30ms frame = 480 samples
            int frameSize = 480;
            int bufferSize = Math.max(minBufferSize, frameSize * 2);

            audioRecord = new AudioRecord(
                    MediaRecorder.AudioSource.VOICE_RECOGNITION,
                    sampleRate,
                    channelConfig,
                    audioFormat,
                    bufferSize
            );

            audioRecord.startRecording();

            short[] frameBuffer = new short[frameSize];
            List<Short> sessionBuffer = new ArrayList<>();

            String state = "LISTENING";
            int silenceFrames = 0;
            int speechFrames = 0;

            notifyState("LISTENING");

            while (isListening.get()) {
                int read = audioRecord.read(frameBuffer, 0, frameSize);
                if (read > 0) {
                    double rms = calculateRMS(frameBuffer);
                    boolean isSpeech = rms > 500.0;

                    if ("LISTENING".equals(state)) {
                        if (isSpeech) {
                            speechFrames++;
                            if (speechFrames > 6) { // ~180ms
                                state = "RECORDING";
                                notifyState("RECORDING");
                                for (short s : frameBuffer) sessionBuffer.add(s);
                            }
                        } else {
                            speechFrames = 0;
                        }
                    } else if ("RECORDING".equals(state)) {
                        for (short s : frameBuffer) sessionBuffer.add(s);
                        if (!isSpeech) {
                            silenceFrames++;
                            if (silenceFrames >= 33) { // ~1000ms pause
                                state = "TRANSCRIBING";
                                notifyState("TRANSCRIBING");
                                break;
                            }
                        } else {
                            silenceFrames = 0;
                        }
                    }
                }
            }

            if (audioRecord != null) {
                audioRecord.stop();
                audioRecord.release();
                audioRecord = null;
            }
            isListening.set(false);

            if ("TRANSCRIBING".equals(state) && !sessionBuffer.isEmpty()) {
                short[] pcm = new short[sessionBuffer.size()];
                for (int i = 0; i < sessionBuffer.size(); i++) {
                    pcm[i] = sessionBuffer.get(i);
                }
                String text = WhisperJNI.transcribe(pcm).trim();
                JSObject res = new JSObject();
                res.put("text", text);
                notifyListeners("onTranscription", res);
            }
            notifyState("IDLE");
        });
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        isListening.set(false);
        call.resolve();
    }

    private double calculateRMS(short[] buffer) {
        double sum = 0.0;
        for (short sample : buffer) {
            sum += sample * sample;
        }
        return Math.sqrt(sum / buffer.length);
    }

    private void notifyState(String state) {
        JSObject res = new JSObject();
        res.put("state", state);
        notifyListeners("onStateChange", res);
    }

    @com.getcapacitor.annotation.PermissionCallback
    private void microphonePermsCallback(PluginCall call) {
        if (ActivityCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            startListening(call);
        } else {
            call.reject("Microphone permission denied");
        }
    }
}
