// audio.js — every sound in the game, synthesized with WebAudio.
// No audio files, no network: short oscillator tones shaped per effect.

export class SoundPlayer {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
  }

  /** Create/resume the context; must follow a user gesture at least once. */
  ensureAudioContext() {
    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.audioContext = null;
      }
    }
    if (this.audioContext && this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) this.ensureAudioContext();
  }

  playTone(frequency, durationSeconds, waveType, gain, delaySeconds) {
    if (!this.enabled || !this.audioContext) return;
    const startAt = this.audioContext.currentTime + (delaySeconds || 0);
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    oscillator.type = waveType || "sine";
    oscillator.frequency.value = frequency;
    gainNode.gain.setValueAtTime(gain || 0.06, startAt);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSeconds);
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + durationSeconds + 0.02);
  }

  playClick() {
    this.playTone(620, 0.06, "square", 0.03);
  }

  playUnlockChime() {
    this.playTone(523, 0.12, "sine", 0.07);
    this.playTone(659, 0.12, "sine", 0.07, 0.09);
    this.playTone(784, 0.2, "sine", 0.08, 0.18);
  }

  playErrorBuzz() {
    this.playTone(150, 0.22, "sawtooth", 0.05);
  }

  playPickupChime() {
    this.playTone(440, 0.08, "triangle", 0.06);
    this.playTone(660, 0.12, "triangle", 0.06, 0.06);
  }

  playClockTick() {
    this.playTone(1900, 0.03, "square", 0.012);
  }

  playWinArpeggio() {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      this.playTone(frequency, 0.22, "sine", 0.08, index * 0.13);
    });
  }
}

/** The shared player; main.js wires user gestures to ensureAudioContext. */
export const soundPlayer = new SoundPlayer();
