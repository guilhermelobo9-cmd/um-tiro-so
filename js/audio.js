// Motor de Áudio Procedural ASMR (Web Audio API) + Haptics — Um Tiro Só
// Cada cristal quebrado toca uma nota ascendente de marimba/cristal pentatônica!
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  // Escala pentatônica maior estendida (C4 -> A6) para arpejos sempre harmônicos em reações em cadeia
  const PENTATONIC_HZ = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51, 1567.98, 1760.00,
    2093.00, 2349.32, 2637.02
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.hapticsEnabled = true;
      this.lastNoteAt = 0;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    vibrate(pattern) {
      if (!this.hapticsEnabled) return;
      try {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) {
          window.Capacitor.Plugins.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
          return;
        }
        if (navigator.vibrate) navigator.vibrate(pattern);
      } catch (_) {}
    }

    playLaunch() {
      const ctx = this.ensure();
      this.vibrate(14);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    playCrystalHit(comboIndex, destroyed) {
      const ctx = this.ensure();
      if (destroyed && comboIndex % 2 === 0) this.vibrate(8);
      if (!ctx) return;

      const now = ctx.currentTime;
      // Evita saturação quando 8 cristais explodem no mesmo milissegundo
      if (now - this.lastNoteAt < 0.014) return;
      this.lastNoteAt = now;

      const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, comboIndex));
      // Sobe o brilho harmônico em combos longos (10×, 25×, 50×)
      const shimmerBoost = comboIndex >= 25 ? 1.5 : comboIndex >= 10 ? 1.0 : 0;
      const freq = PENTATONIC_HZ[idx] * (destroyed ? 1 : 0.75);

      // Corpo de marimba + harmônico cristalino
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * (destroyed ? 2.0 : 1.5), now);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(destroyed ? (0.06 + shimmerBoost * 0.025) : 0.03, now);
      g2.gain.exponentialRampToValueAtTime(0.0008, now + (destroyed ? 0.14 : 0.11));

      gain.gain.setValueAtTime(destroyed ? 0.17 : 0.10, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (destroyed ? 0.25 : 0.12));

      osc1.connect(gain);
      osc2.connect(g2).connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.27);
      osc2.stop(now + 0.16);

      // Harmônico de sino cristalino extra em combos altos (>= 10)
      if (destroyed && comboIndex >= 10) {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(Math.min(4200, freq * (comboIndex >= 25 ? 3.0 : 2.0)), now);
        bg.gain.setValueAtTime(comboIndex >= 25 ? 0.055 : 0.035, now);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
        bell.connect(bg).connect(ctx.destination);
        bell.start(now);
        bell.stop(now + 0.30);
      }
    }

    playPrismSplit() {
      const ctx = this.ensure();
      this.vibrate([8, 14, 10]);
      if (!ctx) return;
      const now = ctx.currentTime;
      // Refração cristalina dupla em quinta justa
      [880, 1318.51, 1760].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + i * 0.02;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    }

    playTeleport() {
      const ctx = this.ensure();
      this.vibrate(12);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    playMagnetPull() {
      const ctx = this.ensure();
      this.vibrate([12, 18, 14]);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playShieldClang() {
      const ctx = this.ensure();
      this.vibrate(10);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(610, now + 0.07);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playPortal(mult) {
      const ctx = this.ensure();
      this.vibrate([10, 20, 12]);
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = mult === 3 ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + i * 0.026;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });
    }

    playBomb(chainDepth = 0) {
      const ctx = this.ensure();
      this.vibrate(28);
      if (!ctx) return;
      const now = ctx.currentTime;

      // Sub-bass punch
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const baseFreq = Math.min(220, 115 + chainDepth * 18);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.24);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);

      // Sopro crocante filtrado
      const bufSize = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680 + chainDepth * 120, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter).connect(ng).connect(ctx.destination);
      noise.start(now);
    }

    playWallBounce() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playBoost() {
      const ctx = this.ensure();
      this.vibrate(12);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playHazardZap() {
      const ctx = this.ensure();
      this.vibrate([18, 15, 18]);
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.13);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playLightning() {
      const ctx = this.ensure();
      this.vibrate([14, 16, 22]);
      if (!ctx) return;
      const now = ctx.currentTime;
      // Varredura elétrica aguda + estalo cristalino
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
      const filt = ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(520, now);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      osc.connect(filt).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);

      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(1760, now);
      cg.gain.setValueAtTime(0.09, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      chime.connect(cg).connect(ctx.destination);
      chime.start(now);
      chime.stop(now + 0.17);
    }

    playBossHit(hpLeft, maxHp) {
      const ctx = this.ensure();
      this.vibrate(14);
      if (!ctx) return;
      const now = ctx.currentTime;
      const progress = 1 - Math.max(0, hpLeft) / Math.max(1, maxHp);
      const base = 180 + progress * 240;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.12);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playBossBreak() {
      const ctx = this.ensure();
      this.vibrate([25, 25, 45]);
      if (!ctx) return;
      const now = ctx.currentTime;
      // Sub-drop cinematográfico + acorde triunfal
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      sg.gain.setValueAtTime(0.28, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      sub.connect(sg).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.45);

      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + i * 0.042;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playSlowMoCue() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.30);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    }

    playVictory(isPerfect100 = true) {
      const ctx = this.ensure();
      this.vibrate([18, 30, 26]);
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = isPerfect100
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + i * 0.044;
        osc.type = i >= 4 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(i >= 4 ? 0.09 : 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    }

    playNearMiss() {
      const ctx = this.ensure();
      this.vibrate([30, 45, 30]);
      if (!ctx) return;
      const now = ctx.currentTime;
      [330, 293.66, 246.94].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + i * 0.085;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
  }

  UTS.audio = new SoundEngine();
})();
