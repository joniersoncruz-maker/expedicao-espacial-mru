(function () {
  window.MRUGame = window.MRUGame || {};

  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0, freqEnd = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    playImpulse() {
      this.playTone(220, 0.24, 'triangle', 0.14, 0, 560);
      this.playTone(440, 0.18, 'sine', 0.08, 0.04, 720);
    }

    playStopForce() {
      this.playTone(360, 0.28, 'sawtooth', 0.08, 0, 120);
      this.playTone(180, 0.25, 'sine', 0.12, 0.02, 95);
    }

    playSensor(stepIndex = 0) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = notes[Math.min(notes.length - 1, Math.max(0, stepIndex))];
      this.playTone(f, 0.2, 'sine', 0.11, 0);
      this.playTone(f * 1.5, 0.15, 'triangle', 0.05, 0.04);
    }

    playPlaque() {
      this.playTone(440, 0.16, 'sine', 0.09, 0);
      this.playTone(659.25, 0.22, 'sine', 0.09, 0.09);
    }

    playCorrect() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.25, 'triangle', 0.12, i * 0.09);
      });
    }

    playWrong() {
      this.playTone(310, 0.22, 'sine', 0.1, 0, 250);
      this.playTone(245, 0.28, 'sine', 0.09, 0.16, 210);
    }

    playSpecialComplete() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.3, 'triangle', 0.12, i * 0.08);
      });
    }
  }

  window.MRUGame.sound = new SoundEngine();
})();
