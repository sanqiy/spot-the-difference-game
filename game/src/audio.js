// Synthesized sound for Twin Lanterns — no audio files, no network.
// A soft pentatonic chime climbs with your streak; wrong clicks thud low.

export class Chimes {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a gesture; call this from any input.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  tone(freq, at, dur, type = 'sine', gain = 0.22) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Pentatonic ladder: each consecutive find rings one step higher.
  found(streak) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const base = scale[Math.min(streak, scale.length - 1)];
    this.tone(base, 0, 0.55, 'sine', 0.26);
    this.tone(base * 2, 0.02, 0.34, 'triangle', 0.1);
    this.tone(base * 1.5, 0.09, 0.4, 'sine', 0.12);
  }

  wrong() {
    this.tone(196, 0, 0.22, 'triangle', 0.2);
    this.tone(185, 0.07, 0.26, 'triangle', 0.16);
  }

  hint() {
    this.tone(1318.51, 0, 0.3, 'sine', 0.12);
    this.tone(1760, 0.1, 0.36, 'sine', 0.1);
  }

  click() {
    this.tone(880, 0, 0.08, 'triangle', 0.08);
  }

  tick() {
    this.tone(1174.66, 0, 0.07, 'square', 0.045);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.tone(f, i * 0.13, 0.7, 'sine', 0.22);
      this.tone(f * 2, i * 0.13, 0.4, 'triangle', 0.07);
    });
  }

  lose() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => this.tone(f, i * 0.17, 0.5, 'triangle', 0.16));
  }
}
