// Every sound EMBERLINE makes is synthesized with WebAudio: no audio files, no network.
// Short blips for shots and pickups, filtered noise for explosions, and a quiet
// pentatonic arpeggio that loops under play. The engine stays silent until the player
// first interacts (browsers require a gesture), and `muted` silences it all.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /** Create the context on a user gesture; safe to call repeatedly. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.12;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  /** A short oscillator blip that slides from `fromHz` to `toHz`. */
  blip(fromHz, toHz, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  /** Filtered noise burst, the body of every explosion. */
  noise(seconds, volume, cutoffHz) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t);
  }

  shoot() {
    this.blip(880, 320, 0.07, 'square', 0.05);
  }

  explosion(big) {
    this.noise(big ? 0.5 : 0.25, big ? 0.35 : 0.2, big ? 900 : 1400);
    this.blip(big ? 160 : 220, 40, big ? 0.4 : 0.2, 'sine', 0.25);
  }

  pickup(comboLevel) {
    const base = 520 * Math.pow(1.059, Math.min(comboLevel, 12));
    this.blip(base, base * 1.5, 0.09, 'sine', 0.12);
  }

  graze() {
    this.blip(1400, 1900, 0.05, 'sine', 0.06);
  }

  surge() {
    this.noise(0.8, 0.3, 2400);
    this.blip(120, 900, 0.6, 'sawtooth', 0.12);
  }

  hurt() {
    this.blip(300, 60, 0.35, 'sawtooth', 0.25);
    this.noise(0.3, 0.25, 700);
  }

  waveClear() {
    [523, 659, 784].forEach((hz, i) => {
      window.setTimeout(() => this.blip(hz, hz, 0.16, 'triangle', 0.14), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) => {
      window.setTimeout(() => this.blip(hz, hz * 0.94, 0.3, 'triangle', 0.16), i * 160);
    });
  }

  /** A slow minor-pentatonic arpeggio; one step every 140 ms while playing. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const scale = [220, 261.6, 293.7, 329.6, 392, 440];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = scale[this.musicStep % scale.length];
      this.musicStep += 1;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = this.musicStep % 8 === 0 ? note / 2 : note;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.55);
    }, 140);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
