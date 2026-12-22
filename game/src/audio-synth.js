// All sound is synthesized: engine hum, countdown, pickups and hits.
export class KartAudio {
  constructor() { this.ctx = null; this.muted = false; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.engine = this.ctx.createOscillator();
      this.engine.type = 'sawtooth';
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass'; this.filter.frequency.value = 520;
      this.gain = this.ctx.createGain(); this.gain.gain.value = 0;
      this.engine.connect(this.filter).connect(this.gain).connect(this.ctx.destination);
      this.engine.start();
    } catch { this.ctx = null; }
  }
  setEngine(speed, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(62 + Math.abs(speed) * 0.34, t, 0.06);
    this.filter.frequency.setTargetAtTime(420 + Math.abs(speed) * 1.5, t, 0.08);
    this.gain.gain.setTargetAtTime(this.muted || !racing ? 0 : 0.028, t, 0.09);
  }
  tone(freq, dur, type = 'square', vol = 0.07, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  count(final) { this.tone(final ? 880 : 440, final ? 0.42 : 0.16, 'square', 0.09); }
  pickup() { this.tone(660, 0.1); setTimeout(() => this.tone(990, 0.14), 80); }
  boost() { this.tone(240, 0.45, 'sawtooth', 0.06, 920); }
  rocket() { this.tone(900, 0.35, 'sawtooth', 0.05, 240); }
  hit() { this.tone(180, 0.35, 'triangle', 0.11, 55); }
  block() { this.tone(520, 0.18, 'sine', 0.09, 780); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'square', 0.08), i * 150)); }
}
