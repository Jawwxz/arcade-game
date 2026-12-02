// Tiny synthesized sound effects (WebAudio, no audio files).
// Every sound is a short oscillator blip so the game stays fully offline.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Small bright blip, pitch climbs with the combo.
  collect(combo) {
    const base = 520 + Math.min(combo, 8) * 55;
    this.tone(base, 0.09, 'sine', 0.16, base * 1.6);
  }

  golden() {
    this.tone(880, 0.12, 'triangle', 0.18, 1320);
    setTimeout(() => this.tone(1320, 0.16, 'triangle', 0.14, 1760), 70);
  }

  hit() {
    this.tone(160, 0.28, 'sawtooth', 0.2, 55);
  }

  wave() {
    this.tone(392, 0.1, 'triangle', 0.15);
    setTimeout(() => this.tone(523, 0.1, 'triangle', 0.15), 90);
    setTimeout(() => this.tone(659, 0.18, 'triangle', 0.15), 180);
  }

  gameover() {
    this.tone(330, 0.22, 'triangle', 0.16, 262);
    setTimeout(() => this.tone(262, 0.22, 'triangle', 0.16, 196), 200);
    setTimeout(() => this.tone(196, 0.45, 'triangle', 0.16, 131), 400);
  }
}
