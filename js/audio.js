// Tactile ASMR Studio Web Audio Engine: Brittle Wax Snap & Crack, Gold-Leaf Foil Peel Crinkle, Soft Warm Squish, Heavy Brass Stamp Thud, Pearl Clatter & 2027 Relic Chime!

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export class AtelierAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.haptics = true;
    this.lastSweepTime = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 3.5;

      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  vibrate(pattern) {
    if (!this.haptics) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  toggleHaptics() {
    this.haptics = !this.haptics;
    if (this.haptics) this.vibrate(12);
    return this.haptics;
  }

  // 1. ASMR Brittle Sealing-Wax Crack & Snap! (Crisp resinous click + micro crystal fracture!)
  playWaxCrack(intensity = 0.8) {
    this.ensureContext();
    this.vibrate(intensity > 0.7 ? [14, 18, 10] : 10);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Resinous dry wood-wax body knock
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseF = 340 + Math.random() * 190;
    osc.frequency.setValueAtTime(baseF, t);
    osc.frequency.exponentialRampToValueAtTime(88, t + 0.045);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28 * intensity, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.07);

    // Crisp brittle high-frequency snap bursts (2 staggered micro-fractures!)
    if (this.noiseBuf) {
      for (let i = 0; i < 2; i++) {
        const st = t + i * (0.012 + Math.random() * 0.018);
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2600 + Math.random() * 2400;
        bp.Q.value = 2.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, st);
        ng.gain.linearRampToValueAtTime(0.32 * intensity, st + 0.002);
        ng.gain.exponentialRampToValueAtTime(0.001, st + 0.036);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.master);
        src.start(st);
        src.stop(st + 0.045);
      }
    }
  }

  // 2. ASMR Gold-Leaf Foil Peel! (Delicate shimmering metallic crinkle + airy lift!)
  playFoilPeel() {
    this.ensureContext();
    this.vibrate(8);
    if (!this.noiseBuf) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3600, t);
    hp.frequency.exponentialRampToValueAtTime(7600, t + 0.14);
    hp.Q.value = 1.9;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.18);

    // Subtle delicate metallic gold shimmer overtone
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(2480 + Math.random() * 520, t);
    og.gain.setValueAtTime(0.001, t);
    og.gain.linearRampToValueAtTime(0.045, t + 0.015);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
    o.connect(og);
    og.connect(this.master);
    o.start(t);
    o.stop(t + 0.20);
  }

  // 3. Crisp Brass Letter-Opener Clean Slice!
  playCleanSlice() {
    this.ensureContext();
    this.vibrate(12);
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.playWaxCrack(0.85);

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1650, t);
    o.frequency.exponentialRampToValueAtTime(3100, t + 0.09);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.12);
  }

  // 4. Warm Soft Molten Wax Squish (On Hold!)
  playWaxSquish() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(165, t);
    o.frequency.exponentialRampToValueAtTime(112, t + 0.14);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.18);
  }

  // 5. Heavy Sculpted Brass "2027" Stamp Impact Thud + Resonant Gold Ring!
  playBrassStamp() {
    this.ensureContext();
    this.vibrate([22, 20, 16]);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Deep walnut desk thump
    const th = ctx.createOscillator();
    const tg = ctx.createGain();
    th.type = 'sine';
    th.frequency.setValueAtTime(135, t);
    th.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    tg.gain.setValueAtTime(0.001, t);
    tg.gain.linearRampToValueAtTime(0.45, t + 0.006);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    th.connect(tg);
    tg.connect(this.master);
    th.start(t);
    th.stop(t + 0.28);

    // Resonant brass bell ring
    [72, 79, 84].forEach((m, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(midiToFreq(m), t + i * 0.015);
      g.gain.setValueAtTime(0.001, t + i * 0.015);
      g.gain.linearRampToValueAtTime(0.10, t + i * 0.015 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      o.connect(g);
      g.connect(this.master);
      o.start(t + i * 0.015);
      o.stop(t + 0.60);
    });
  }

  // 6. Soft Cotton-Paper Velvet Brush / Pearl Scatter
  playBrushClatter() {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    if (t - this.lastSweepTime < 0.08) return;
    this.lastSweepTime = t;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 1400;
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.10);
  }

  // 7. Delicate Pearl / Gold Dust Shower
  playGoldShower() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [84, 88, 91, 93, 96, 98];
    for (let i = 0; i < 8; i++) {
      const st = t + i * 0.042 + Math.random() * 0.02;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToFreq(notes[i % notes.length]), st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.075, st + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, st + 0.24);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.26);
    }
  }

  // 8. Magical 2027 Relic Unsealed Harmonic Chord!
  playRelicUnsealed() {
    this.ensureContext();
    this.vibrate([18, 25, 22]);
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => {
      const st = t + i * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(midiToFreq(m), st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.14, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.95);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 1.0);
    });
  }
}
