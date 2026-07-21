// SoundEngine.js - Web Audio API Synthesis for Ultra-Soothing Notification Sounds

class SoundEngine {
  constructor() {
    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.connect(this.audioCtx.destination);
    
    // Default volume
    const savedVolume = localStorage.getItem('harmony_volume');
    this.setVolume(savedVolume !== null ? parseFloat(savedVolume) : 0.5);
    
    // We define 20 distinct sounds grouped by categories, all ultra-soothing:
    // 0-4: Warm Sub Pads (Very low freq, triangle/sine mix, extremely slow attack)
    // 5-9: Singing Bowl Swells (Low/Mid freq, detuned sine waves for slow beating)
    // 10-14: Muffled Rhodes (Mid freq, soft attack, warm low-pass filter)
    // 15-19: Soft Bells (Mid freq, gentle attack, paired with sub-octaves)
  }

  setVolume(vol) {
    this.masterGain.gain.value = vol;
    localStorage.setItem('harmony_volume', vol.toString());
  }

  getVolume() {
    return this.masterGain.gain.value;
  }

  play(soundIndex = 0) {
    // Resume context if suspended (browser autoplay policy)
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const t = this.audioCtx.currentTime;
    const idx = Math.max(0, Math.min(19, Math.floor(soundIndex)));

    // Global lowpass filter for extra warmth and removal of any harsh high frequencies
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.connect(this.masterGain);

    // Helper to play a single smooth oscillator
    const playOsc = (type, freq, vol, attack, decay, release) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      
      osc.connect(gain);
      gain.connect(filter);
      
      gain.gain.setValueAtTime(0, t);
      // Soft attack
      gain.gain.linearRampToValueAtTime(vol, t + attack);
      // Decay to a sustain level
      gain.gain.exponentialRampToValueAtTime(vol * 0.5, t + attack + decay);
      // Slow release to silence
      gain.gain.exponentialRampToValueAtTime(0.001, t + attack + decay + release);
      
      osc.start(t);
      osc.stop(t + attack + decay + release);
    };

    if (idx >= 0 && idx <= 4) {
      // 0-4: Warm Sub Pads (Very Low & Slow)
      filter.frequency.value = 400; // Heavy low-pass
      const baseFreq = 120 + (idx * 20); // 120Hz to 200Hz
      playOsc('triangle', baseFreq, 0.4, 2.0, 1.0, 3.0); // Fundamental
      playOsc('sine', baseFreq * 1.5, 0.2, 2.5, 1.0, 3.0); // Perfect Fifth
      playOsc('sine', baseFreq * 2.0, 0.1, 3.0, 1.0, 3.0); // Octave
    }
    else if (idx >= 5 && idx <= 9) {
      // 5-9: Singing Bowl Swells (Slow Beating)
      filter.frequency.value = 600;
      const baseFreq = 220 + ((idx - 5) * 30); // 220Hz to 340Hz
      playOsc('sine', baseFreq, 0.5, 1.5, 2.0, 4.0);
      playOsc('sine', baseFreq + 1.5, 0.4, 1.5, 2.0, 4.0); // Slight detune for beating effect
    }
    else if (idx >= 10 && idx <= 14) {
      // 10-14: Muffled Rhodes/Piano
      filter.frequency.value = 800;
      const baseFreq = 260 + ((idx - 10) * 40); // 260Hz to 420Hz
      playOsc('sine', baseFreq, 0.6, 0.05, 1.0, 3.0);
      playOsc('triangle', baseFreq * 2, 0.2, 0.05, 0.5, 2.0); // subtle harmonic
    }
    else if (idx >= 15 && idx <= 19) {
      // 15-19: Soft Bells
      filter.frequency.value = 1000;
      const baseFreq = 350 + ((idx - 15) * 50); // 350Hz to 550Hz
      playOsc('sine', baseFreq, 0.4, 0.1, 1.5, 3.0);
      playOsc('sine', baseFreq * 0.5, 0.4, 0.2, 1.5, 3.0); // Deep sub octave for warmth
    }
  }
}

// Export a singleton instance
export const soundEngine = new SoundEngine();
