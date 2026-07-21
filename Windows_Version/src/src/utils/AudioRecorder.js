import { registerPlugin, Capacitor } from '@capacitor/core';

let WhisperPlugin;
if (Capacitor.isNativePlatform()) {
  WhisperPlugin = registerPlugin('WhisperPlugin');
}

class AudioRecorder {
  constructor() {
    this.textResult = null;
    this.stateListener = null;
    this.transcriptListener = null;
    
    if (WhisperPlugin) {
      WhisperPlugin.loadModel().catch(e => console.error("AudioRecorder Whisper load error:", e));
    }
  }

  async start() {
    this.textResult = null;
    if (!WhisperPlugin) {
      console.warn("WhisperPlugin not available on this platform.");
      return;
    }
    
    if (!this.stateListener) {
      this.stateListener = await WhisperPlugin.addListener('onStateChange', (data) => {
        // Listeners for UI state can be added by components directly if they want,
        // but here we just need to ensure the plugin operates correctly.
      });
    }
    
    if (!this.transcriptListener) {
      this.transcriptListener = await WhisperPlugin.addListener('onTranscription', (data) => {
        this.textResult = data.text;
      });
    }

    await WhisperPlugin.startListening();
  }

  async stop() {
    if (!WhisperPlugin) return "";
    
    await WhisperPlugin.stopListening();
    
    // Wait briefly for the native plugin to finish transcribing if it hasn't already.
    // The native plugin fires 'onTranscription' when done.
    let tries = 0;
    while (!this.textResult && tries < 25) { // up to 5 seconds
      await new Promise(resolve => setTimeout(resolve, 200));
      tries++;
    }
    
    const res = this.textResult || "";
    this.textResult = null;
    return res.trim();
  }
}

export const audioRecorder = new AudioRecorder();
