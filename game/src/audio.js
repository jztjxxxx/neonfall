// Original synthesized sound: short oscillator blips, no audio files. The
// context is created lazily on the first user gesture, as browsers require.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) this.ctx = new Ctor();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freqFrom, freqTo, seconds, type, volume) {
    if (this.ctx === null || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  shoot() { this.blip(880, 320, 0.08, 'square', 0.05); }
  hit() { this.blip(220, 60, 0.16, 'sawtooth', 0.12); }
  boom() { this.blip(160, 34, 0.30, 'triangle', 0.16); }
  pickup() { this.blip(520, 1180, 0.12, 'sine', 0.10); }
  hurt() { this.blip(300, 40, 0.38, 'sawtooth', 0.18); }
  wave() { this.blip(392, 784, 0.18, 'sine', 0.10); }
  over() { this.blip(440, 55, 0.80, 'triangle', 0.14); }
}
