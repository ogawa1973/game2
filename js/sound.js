/**
 * たまごっち風 ピコピコ＆ほっこり効果音エンジン
 */

class TamaSound {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  init() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur = 0.07, type = 'square', vol = 0.06, delay = 0) {
    if (!this.enabled || !freq) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  beep() { this.tone(880, 0.04, 'square', 0.05); }
  select() { this.tone(660, 0.05, 'square', 0.05); this.tone(990, 0.06, 'square', 0.05, 0.04); }
  eat() { [440, 523, 659].forEach((f, i) => this.tone(f, 0.07, 'triangle', 0.09, i * 0.08)); }
  clean() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.06, 'sine', 0.09, i * 0.05)); }
  pet() { this.tone(784, 0.07, 'sine', 0.08); this.tone(1046, 0.09, 'sine', 0.08, 0.06); }
  visit() { [523, 659, 784, 659, 1046].forEach((f, i) => this.tone(f, 0.09, 'triangle', 0.09, i * 0.07)); }
  catchGood() { this.tone(740, 0.05, 'triangle', 0.09); this.tone(1046, 0.07, 'sine', 0.09, 0.03); }
  catchBad() { this.tone(200, 0.14, 'sawtooth', 0.08); }
  levelUp() { [523, 587, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.11, 'square', 0.06, i * 0.08)); }
}

export const tamaSound = new TamaSound();
