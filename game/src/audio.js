// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network, nothing to license. A short noise burst for a hit, a metallic
// ping for a block, a low boom for a K.O., and a rising charge for a super.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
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
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  _noise(dur, gain, filterFreq) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  playHit(heavy) {
    this._noise(heavy ? 0.14 : 0.08, heavy ? 0.5 : 0.35, heavy ? 900 : 1600);
    this._tone(heavy ? 160 : 220, 0.1, 'square', 0.16, 70);
  }

  playBlock() {
    this._tone(1240, 0.09, 'triangle', 0.2, 880);
    this._noise(0.05, 0.14, 3200);
  }

  playJump() {
    this._tone(280, 0.12, 'sine', 0.1, 520);
  }

  playDash() {
    this._noise(0.09, 0.12, 2400);
  }

  playThrow() {
    this._noise(0.16, 0.4, 700);
    this._tone(320, 0.16, 'square', 0.18, 90);
  }

  playSuper() {
    this._tone(180, 0.5, 'sawtooth', 0.28, 1400);
    this._noise(0.5, 0.45, 2400);
    this._tone(880, 0.3, 'triangle', 0.2, 1760);
  }

  playKO() {
    this._tone(90, 0.7, 'sawtooth', 0.3, 38);
    this._noise(0.5, 0.4, 500);
  }

  playSelect() {
    this._tone(660, 0.08, 'triangle', 0.16, 990);
  }
}
