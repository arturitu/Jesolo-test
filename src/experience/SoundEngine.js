/**
 * Real-time procedural Web Audio SFX engine for Jesolo Hajime.
 * Zero external audio assets — synthesizes cute chibi voices, toy-like impacts,
 * footsteps, parkour hops, UI clicks, and Japanese Kumite stingers on the fly.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.muted = false;

    // Per-category anti-spam cooldown timestamps (AudioContext time in seconds)
    this.lastPlayed = {
      hit: -10,
      block: -10,
      hurt: -10,
      convert: -10,
      jump: -10,
      footstep: -10,
      magnet: -10,
      kiai: -10,
    };

    this.onVisibilityChange = () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.ctx.suspend?.().catch(() => {});
      } else if (!this.muted) {
        this.ctx.resume?.().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.62;

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.12;

    this.master.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    // Pre-generate a short reusable white-noise buffer for soft impacts & confetti rustle
    const len = Math.floor(this.ctx.sampleRate * 0.35);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' && !this.muted) {
      ctx.resume().catch(() => {});
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    try {
      window.localStorage.setItem('jesolo_hajime_muted', this.muted ? '1' : '0');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.62, now, 0.02);
    }
    if (!this.muted) {
      this.unlock();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playButtonClick();
    }
    return this.muted;
  }

  ready(category = null, minInterval = 0) {
    if (this.muted) return null;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    const now = ctx.currentTime;
    if (category && minInterval > 0) {
      if (now - this.lastPlayed[category] < minInterval) return null;
      this.lastPlayed[category] = now;
    }
    return { ctx, now };
  }

  /**
   * Cute formant-filtered chibi toy voice chirp (used for kiai, owies, and happy cheers!).
   */
  synthChibiVoice(ctx, startTime, { f0, f1, dur, formant = 1550, q = 2.6, vol = 0.14 }) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f0, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, f1), startTime + dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(formant, startTime);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + Math.min(0.014, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(startTime);
    osc.stop(startTime + dur + 0.01);
  }

  /**
   * Short filtered noise puff (soft toy impact / confetti sparkle).
   */
  synthNoiseBurst(ctx, startTime, { dur = 0.05, freq = 1400, q = 1.2, vol = 0.08, type = 'bandpass' }) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    src.start(startTime, Math.random() * 0.12, dur + 0.01);
  }

  // ==================== UI & MATCH FLOW SFX ====================

  playButtonClick() {
    this.unlock();
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playTeamPick(isAo) {
    this.unlock();
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    // 1. Crisp Japanese hyoshigi woodblock clack
    const baseClack = isAo ? 1180 : 1040;
    for (let k = 0; k < 2; k++) {
      const t = now + k * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseClack * (k === 1 ? 1.12 : 1), t);
      osc.frequency.exponentialRampToValueAtTime(baseClack * 0.72, t + 0.045);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.065);
    }

    // 2. Warm soft taiko thump + bright 3-note pentatonic HAJIME! chime
    const taiko = ctx.createOscillator();
    taiko.type = 'sine';
    taiko.frequency.setValueAtTime(155, now + 0.09);
    taiko.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, now + 0.09);
    tg.gain.linearRampToValueAtTime(0.26, now + 0.105);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    taiko.connect(tg);
    tg.connect(this.master);
    taiko.start(now + 0.09);
    taiko.stop(now + 0.31);

    const notes = isAo ? [587.3, 784.0, 1046.5] : [523.25, 659.25, 880.0];
    notes.forEach((freq, idx) => {
      const t = now + 0.11 + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  playCaptainSwitch() {
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    // Cute double marimba bubble boop-bloop
    const freqs = [587.3, 880.0];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.045);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  playMagnetStart() {
    const r = this.ready('magnet', 0.22);
    if (!r) return;
    const { ctx, now } = r;

    // Soft shimmering magnetic sparkle
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.12);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playWheelBoost() {
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(440 + i * 90, t + 0.032);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  }

  // ==================== CUTE CHIBI KARATEKA SFX ====================

  playHit(proximity = 1) {
    const r = this.ready('hit', 0.095);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.2, Math.min(1, proximity));

    // Soft vinyl toy bop/thwack
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const pitch = 290 + Math.random() * 85;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.065);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.15 * atten, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);

    this.synthNoiseBurst(ctx, now, {
      dur: 0.038,
      freq: 1900 + Math.random() * 500,
      vol: 0.055 * atten,
    });

    // Spirited chibi KIAI! is the signature sound of Kumite attacks — constantly present during combat!
    const rVoice = Math.random();
    if (rVoice < 0.68) {
      this.playKiai(atten);
    } else {
      const f0 = 660 + Math.random() * 190;
      this.synthChibiVoice(ctx, now + 0.008, {
        f0,
        f1: f0 * 1.32,
        dur: 0.1,
        formant: 1900 + Math.random() * 350,
        vol: 0.12 * atten,
      });
    }
  }

  /**
   * Pure fluty-cartoon chibi karate KIAI! ("YA-HAAA!", "HI-YAAA!")
   * Uses clean sine+triangle flute-like harmonics (zero harsh sawtooth buzz)
   * with an energetic upward scoop into a warm open "AAA!" sustain.
   */
  playKiai(proximity = 1) {
    const r = this.ready('kiai', 0.52);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.32, Math.min(1, proximity));

    const variant = Math.floor(Math.random() * 3);
    const pitchBase = (460 + Math.random() * 90) * (variant === 1 ? 0.94 : 1.0);
    const peakPitch = pitchBase * (1.42 + Math.random() * 0.14);
    const totalDur = 0.27 + Math.random() * 0.07;

    // 1. Soft airy cartoon onset ("h-" / "k-")
    this.synthNoiseBurst(ctx, now, {
      dur: variant === 0 ? 0.022 : 0.036,
      freq: variant === 0 ? 2200 : 1500,
      q: 1.2,
      vol: 0.045 * atten,
    });

    const tStart = now + 0.01;
    const tPeak = tStart + 0.055;
    const tHoldEnd = tStart + totalDur - 0.065;
    const tEnd = tStart + totalDur;

    // 2. Clean fluty voice stack: round sine fundamental + warm triangle body + gentle 2nd harmonic
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    const body = ctx.createOscillator();
    body.type = 'triangle';
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';

    // Subtle playful cartoon vibrato on the sustained "AAA!"
    const vib = ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 17 + Math.random() * 4;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, tStart);
    vibGain.gain.linearRampToValueAtTime(11, tPeak + 0.02);
    vibGain.gain.linearRampToValueAtTime(3, tEnd);
    vib.connect(vibGain);

    for (const [osc, mult] of [
      [fund, 1],
      [body, 1],
      [overtone, 2],
    ]) {
      osc.frequency.setValueAtTime(pitchBase * mult, tStart);
      osc.frequency.exponentialRampToValueAtTime(peakPitch * mult, tPeak);
      osc.frequency.setValueAtTime(peakPitch * 0.97 * mult, tHoldEnd);
      osc.frequency.exponentialRampToValueAtTime(pitchBase * 1.12 * mult, tEnd);
      vibGain.connect(osc.frequency);
    }

    const fundG = ctx.createGain();
    fundG.gain.value = 0.62;
    const bodyG = ctx.createGain();
    bodyG.gain.value = 0.42;
    const overG = ctx.createGain();
    // 2nd harmonic blooms right as the mouth opens into "AAA!"
    overG.gain.setValueAtTime(0.06, tStart);
    overG.gain.linearRampToValueAtTime(0.22, tPeak);
    overG.gain.exponentialRampToValueAtTime(0.05, tEnd);

    // Warm open-/a/ vocal tone shaping (keeps full fluty loudness, no harsh buzz)
    const openPeak = ctx.createBiquadFilter();
    openPeak.type = 'peaking';
    openPeak.frequency.value = 960;
    openPeak.Q.value = 1.3;
    openPeak.gain.value = 4.5;

    const smoothLP = ctx.createBiquadFilter();
    smoothLP.type = 'lowpass';
    smoothLP.frequency.value = 2500;
    smoothLP.Q.value = 0.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, tStart);
    env.gain.linearRampToValueAtTime(0.24 * atten, tStart + 0.022);
    env.gain.setValueAtTime(0.22 * atten, tHoldEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    fund.connect(fundG);
    body.connect(bodyG);
    overtone.connect(overG);
    fundG.connect(openPeak);
    bodyG.connect(openPeak);
    overG.connect(openPeak);
    openPeak.connect(smoothLP);
    smoothLP.connect(env);
    env.connect(this.master);

    fund.start(tStart);
    body.start(tStart);
    overtone.start(tStart);
    vib.start(tStart);
    fund.stop(tEnd + 0.015);
    body.stop(tEnd + 0.015);
    overtone.stop(tEnd + 0.015);
    vib.stop(tEnd + 0.015);
  }

  playBlock(proximity = 1) {
    const r = this.ready('block', 0.11);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.2, Math.min(1, proximity));

    // Crisp hollow wooden "tok!"
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const f = 820 + Math.random() * 180;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.042);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * atten, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.058);

    // Attackers also shout KIAI! on blocked strikes
    if (Math.random() < 0.4) {
      this.playKiai(atten);
    }
  }

  /**
   * Cute, crystal-clear fluty-cartoon "UPS!" / "OOPS!" when a karateka gets hit!
   * Slightly delayed (~70 ms) after the impact bop so it reads clearly above the punch.
   */
  playHurt(proximity = 1, isCaptain = false) {
    const minGap = isCaptain ? 0.12 : 0.22;
    const r = this.ready('hurt', minGap);
    if (!r) return;
    const { ctx, now } = r;
    const atten = isCaptain ? 1.0 : Math.max(0.32, Math.min(1, proximity));
    const scale = 0.94 + Math.random() * 0.14;

    // Beat after the punch impact so you clearly hear: bop -> "UPS!"
    const t0 = now + 0.068;
    const durU = 0.115;

    // 1. Pure fluty "UU-U!" vocal bounce (sine + soft triangle, rounded lowpass -> clear /u/ color)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';

    for (const osc of [osc1, osc2]) {
      osc.frequency.setValueAtTime(420 * scale, t0);
      osc.frequency.exponentialRampToValueAtTime(680 * scale, t0 + 0.048);
      osc.frequency.exponentialRampToValueAtTime(470 * scale, t0 + durU);
    }

    const g1 = ctx.createGain();
    g1.gain.value = 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = 0.34;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450 * scale, t0);
    lp.Q.value = 1.4;

    const env = ctx.createGain();
    const peakVol = (isCaptain ? 0.34 : 0.24) * atten;
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakVol, t0 + 0.015);
    env.gain.setValueAtTime(peakVol * 0.85, t0 + durU - 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + durU);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);
    lp.connect(env);
    env.connect(this.master);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + durU + 0.01);
    osc2.stop(t0 + durU + 0.01);

    // 2. Crisp cute "-ps!" consonant pop right after the "uu-"
    const tPs = t0 + durU - 0.012;
    this.synthNoiseBurst(ctx, tPs, {
      dur: 0.02,
      freq: 1300,
      q: 1.2,
      vol: (isCaptain ? 0.11 : 0.08) * atten,
    });
    this.synthNoiseBurst(ctx, tPs + 0.014, {
      dur: 0.055,
      freq: 4800,
      q: 1.0,
      vol: (isCaptain ? 0.095 : 0.07) * atten,
      type: 'highpass',
    });
  }

  playConvert(isAo, proximity = 1) {
    const r = this.ready('convert', 0.075);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.28, Math.min(1, proximity));

    // 1. Sparkly toy pop
    const pop = ctx.createOscillator();
    pop.type = 'sine';
    const popBase = isAo ? 520 : 450;
    pop.frequency.setValueAtTime(popBase, now);
    pop.frequency.exponentialRampToValueAtTime(popBase * 2.05, now + 0.075);

    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.14 * atten, now + 0.008);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    pop.connect(pg);
    pg.connect(this.master);
    pop.start(now);
    pop.stop(now + 0.1);

    // 2. Joyful rising chibi "yay!" cheer
    const cheerBase = isAo ? 760 : 660;
    const jitter = (Math.random() - 0.5) * 90;
    this.synthChibiVoice(ctx, now + 0.03, {
      f0: cheerBase + jitter,
      f1: (cheerBase + jitter) * 1.48,
      dur: 0.13,
      formant: 2050,
      q: 2.4,
      vol: 0.13 * atten,
    });

    // 3. Tiny confetti rustle
    this.synthNoiseBurst(ctx, now + 0.01, {
      dur: 0.09,
      freq: 3600,
      q: 0.9,
      vol: 0.035 * atten,
      type: 'highpass',
    });
  }

  playJump(isUp = true, proximity = 1) {
    const r = this.ready('jump', 0.1);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.22, Math.min(1, proximity));

    // Elastic rubbery chibi boing-pip
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startF = isUp ? 340 + Math.random() * 60 : 540 + Math.random() * 60;
    const endF = isUp ? startF * 2.15 : startF * 0.62;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.11);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.1 * atten, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playFootstep(proximity = 1) {
    const r = this.ready('footstep', 0.115);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.2, Math.min(1, proximity));

    // Ultra-cute tiny tip-toe "pit-pat" pop
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f = 540 + Math.random() * 290;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.022);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048 * atten, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // ==================== END-OF-MATCH STINGERS ====================

  playYameLose() {
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    // 1. Classic GTA "BUSTED" deep dramatic boom
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(125, now);
    boom.frequency.exponentialRampToValueAtTime(38, now + 0.72);

    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.38, now + 0.018);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    boom.connect(bg);
    bg.connect(this.master);
    boom.start(now);
    boom.stop(now + 0.88);

    // 2. Slow-motion downward dojo gong/minor swell
    const tones = [330, 293.66, 220];
    tones.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.95);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.03);
      g.gain.linearRampToValueAtTime(0.11, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now + 0.03);
      osc.stop(now + 1.1);
    });

    // 3. One sad little chibi "aaaw..." sigh
    this.synthChibiVoice(ctx, now + 0.06, {
      f0: 660,
      f1: 360,
      dur: 0.34,
      formant: 1200,
      q: 2.2,
      vol: 0.14,
    });
  }

  playVictoryFanfare(isEncore = false) {
    const r = this.ready();
    if (!r) return;
    const { ctx, now } = r;

    // 1. Bright joyful pentatonic fanfare (C5 - D5 - E5 - G5 - C6)
    const melody = isEncore
      ? [659.25, 783.99, 1046.5]
      : [523.25, 587.33, 659.25, 783.99, 1046.5];

    melody.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const isLast = idx === melody.length - 1;
      const dur = isLast ? 0.52 : 0.18;

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(isLast ? 0.2 : 0.14, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });

    // 2. Cute chorus of 4 chibi "yay!" cheers + confetti pops
    for (let k = 0; k < 4; k++) {
      const t = now + 0.14 + k * 0.11;
      const f0 = 660 + k * 75 + Math.random() * 60;
      this.synthChibiVoice(ctx, t, {
        f0,
        f1: f0 * 1.45,
        dur: 0.16,
        formant: 2050 + k * 120,
        q: 2.2,
        vol: 0.11,
      });
      this.synthNoiseBurst(ctx, t, {
        dur: 0.12,
        freq: 3400,
        vol: 0.04,
        type: 'highpass',
      });
    }
  }

  dispose() {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.ctx) {
      this.ctx.close?.().catch(() => {});
      this.ctx = null;
    }
  }
}
