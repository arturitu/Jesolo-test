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
        this.mediaEl?.pause?.();
      } else if (!this.muted) {
        this.ctx.resume?.().catch(() => {});
        if (this.usingMediaEl && this.mediaEl?.paused) {
          this.mediaEl.play()?.catch?.(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    // 'playback' latency keeps Chrome Android off the exclusive low-latency (MMAP) output path,
    // which bypasses the system mixer and therefore is invisible to the native screen recorder.
    const params = new URLSearchParams(window.location.search);
    this.audioMode = params.get('audio') || 'shared';
    const latencyHint = this.audioMode === 'fast' ? 'interactive' : 'playback';
    try {
      this.ctx = new AudioCtx({ latencyHint });
    } catch {
      this.ctx = new AudioCtx();
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.62;

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.12;

    this.master.connect(this.compressor);
    this.routeOutput();

    // Lightweight acoustic plaza ambience bus for chibi voices (removes dry "synth oscillator" feel)
    this.voiceBus = this.ctx.createGain();
    this.voiceBus.gain.value = 1.0;

    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.86;
    this.voiceBus.connect(dryGain);
    dryGain.connect(this.master);

    const roomLP = this.ctx.createBiquadFilter();
    roomLP.type = 'lowpass';
    roomLP.frequency.value = 1650;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.2;

    const tap1 = this.ctx.createDelay(0.1);
    tap1.delayTime.value = 0.029;
    const tap2 = this.ctx.createDelay(0.1);
    tap2.delayTime.value = 0.057;

    this.voiceBus.connect(tap1);
    this.voiceBus.connect(tap2);
    tap1.connect(roomLP);
    tap2.connect(roomLP);
    roomLP.connect(wetGain);
    wetGain.connect(this.master);

    // Pre-generate a short reusable white-noise buffer for soft impacts & confetti rustle
    const len = Math.floor(this.ctx.sampleRate * 0.35);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    return this.ctx;
  }

  /**
   * Android's native screen recorder (AudioPlaybackCapture) skips Chrome's raw low-latency
   * Web Audio output, but DOES capture regular media playback. So we pipe the final mix into a
   * MediaStream played by a hidden <audio> element. Falls back to direct output if unsupported.
   */
  routeOutput() {
    const ctx = this.ctx;
    this.mediaEl = null;
    this.usingMediaEl = false;

    if (
      this.audioMode === 'stream' &&
      typeof ctx.createMediaStreamDestination === 'function' &&
      typeof Audio !== 'undefined'
    ) {
      try {
        this.streamDest = ctx.createMediaStreamDestination();
        const el = new Audio();
        el.autoplay = true;
        el.setAttribute('playsinline', '');
        el.srcObject = this.streamDest.stream;
        this.mediaEl = el;
        this.compressor.connect(this.streamDest);
        this.usingMediaEl = true;
        return;
      } catch {
        this.mediaEl = null;
        this.usingMediaEl = false;
      }
    }
    this.compressor.connect(ctx.destination);
  }

  fallbackToDirectOutput() {
    if (!this.usingMediaEl || !this.ctx) return;
    this.usingMediaEl = false;
    try {
      this.compressor.disconnect(this.streamDest);
    } catch {
      // already disconnected
    }
    this.compressor.connect(this.ctx.destination);
    if (this.mediaEl) {
      this.mediaEl.srcObject = null;
      this.mediaEl = null;
    }
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' && !this.muted) {
      ctx.resume().catch(() => {});
    }
    if (this.usingMediaEl && this.mediaEl && this.mediaEl.paused && !this.muted) {
      const p = this.mediaEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => this.fallbackToDirectOutput());
      }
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
   * Organic chibi voice syllable: warm triangle+sine core, very subtle FM warmth,
   * gentle low-Q mouth filter (no harsh synth whine), soft breath layer, and stereo placement.
   */
  synthCartoonSyllable(
    ctx,
    t0,
    {
      fStart,
      fPeak,
      fEnd,
      dur,
      fmRatio = 2.0,
      fmIndex = 22,
      mouthStart = 900,
      mouthPeak = 2000,
      vol = 0.16,
      pan = 0,
    },
  ) {
    const tMid = t0 + dur * 0.38;
    const tEnd = t0 + dur;

    // Micro organic pitch drift so no two syllables sound mathematically identical
    const drift = 1 + (Math.random() - 0.5) * 0.03;

    const carrier = ctx.createOscillator();
    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(fStart * drift, t0);
    carrier.frequency.exponentialRampToValueAtTime(fPeak * drift, tMid);
    carrier.frequency.exponentialRampToValueAtTime(fEnd * drift, tEnd);

    // Gentle pure-sine sub-layer keeps the voice warm & acoustic
    const warm = ctx.createOscillator();
    warm.type = 'sine';
    warm.frequency.setValueAtTime(fStart * drift, t0);
    warm.frequency.exponentialRampToValueAtTime(fPeak * drift, tMid);
    warm.frequency.exponentialRampToValueAtTime(fEnd * drift, tEnd);

    // Very light FM warmth (subtle vocal edge without sounding like a synth/laser)
    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(fStart * fmRatio, t0);
    mod.frequency.exponentialRampToValueAtTime(fPeak * fmRatio, tMid);
    mod.frequency.exponentialRampToValueAtTime(fEnd * fmRatio, tEnd);

    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(fmIndex, t0);
    modGain.gain.exponentialRampToValueAtTime(Math.max(2, fmIndex * 0.2), tEnd);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const carG = ctx.createGain();
    carG.gain.value = 0.56;
    const warmG = ctx.createGain();
    warmG.gain.value = 0.52;

    // Gentle, natural low-Q mouth filter (no high-Q resonant synth screech)
    const mouth = ctx.createBiquadFilter();
    mouth.type = 'lowpass';
    mouth.Q.value = 1.75;
    mouth.frequency.setValueAtTime(mouthStart, t0);
    mouth.frequency.exponentialRampToValueAtTime(mouthPeak, tMid);
    mouth.frequency.exponentialRampToValueAtTime(Math.max(650, mouthStart * 0.92), tEnd);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.016, dur * 0.22));
    env.gain.setValueAtTime(vol * 0.82, tEnd - Math.min(0.032, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    carrier.connect(carG);
    warm.connect(warmG);
    carG.connect(mouth);
    warmG.connect(mouth);

    // Tiny natural breath/air texture blended inside the syllable
    let breathSrc = null;
    if (this.noiseBuffer) {
      breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this.noiseBuffer;
      const bFilt = ctx.createBiquadFilter();
      bFilt.type = 'bandpass';
      bFilt.frequency.value = 1950;
      bFilt.Q.value = 1.1;
      const bGain = ctx.createGain();
      bGain.gain.value = 0.14;
      breathSrc.connect(bFilt);
      bFilt.connect(bGain);
      bGain.connect(mouth);
    }

    mouth.connect(env);

    const dest = this.voiceBus || this.master;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.45, Math.min(0.45, pan));
      env.connect(panner);
      panner.connect(dest);
    } else {
      env.connect(dest);
    }

    carrier.start(t0);
    warm.start(t0);
    mod.start(t0);
    if (breathSrc) breathSrc.start(t0, Math.random() * 0.12, dur + 0.015);
    carrier.stop(tEnd + 0.015);
    warm.stop(tEnd + 0.015);
    mod.stop(tEnd + 0.015);
  }

  /**
   * Natural, charming chibi karate KIAI!
   * Uses musical, non-extreme pitch intervals + soft breath + plaza ambience
   * so it blends organically into the Kumite brawl instead of feeling like a synth SFX.
   */
  playKiai(proximity = 1) {
    const r = this.ready('kiai', 0.46);
    if (!r) return;
    const { ctx, now } = r;
    const atten = Math.max(0.3, Math.min(1, proximity));

    const pitchScale = 0.88 + Math.random() * 0.26;
    const variant = Math.floor(Math.random() * 4);
    const pan = (Math.random() - 0.5) * 0.7;
    const v = 0.155 * atten;

    // Soft natural breath/gi-snap onset
    this.synthNoiseBurst(ctx, now, {
      dur: 0.028,
      freq: 1850 * pitchScale,
      q: 1.1,
      vol: 0.032 * atten,
    });

    if (variant === 0) {
      // Short energetic "ha-YÁ!" (natural 4th leap, crisp & organic)
      this.synthCartoonSyllable(ctx, now + 0.005, {
        fStart: 430 * pitchScale,
        fPeak: 500 * pitchScale,
        fEnd: 465 * pitchScale,
        dur: 0.052,
        fmIndex: 16,
        mouthStart: 850,
        mouthPeak: 1650,
        vol: v * 0.75,
        pan,
      });
      this.synthCartoonSyllable(ctx, now + 0.062, {
        fStart: 540 * pitchScale,
        fPeak: 690 * pitchScale,
        fEnd: 575 * pitchScale,
        dur: 0.125,
        fmIndex: 28,
        mouthStart: 1050,
        mouthPeak: 2200,
        vol: v * 1.05,
        pan,
      });
    } else if (variant === 1) {
      // Bright quick "YÁ!" shout
      this.synthCartoonSyllable(ctx, now + 0.006, {
        fStart: 520 * pitchScale,
        fPeak: 710 * pitchScale,
        fEnd: 565 * pitchScale,
        dur: 0.145,
        fmIndex: 26,
        mouthStart: 1000,
        mouthPeak: 2300,
        vol: v * 1.0,
        pan,
      });
    } else if (variant === 2) {
      // Playful quick double-tap "ta-TÁ!"
      this.synthCartoonSyllable(ctx, now + 0.004, {
        fStart: 500 * pitchScale,
        fPeak: 610 * pitchScale,
        fEnd: 530 * pitchScale,
        dur: 0.064,
        fmIndex: 20,
        mouthStart: 950,
        mouthPeak: 1900,
        vol: v * 0.85,
        pan,
      });
      this.synthCartoonSyllable(ctx, now + 0.074, {
        fStart: 560 * pitchScale,
        fPeak: 735 * pitchScale,
        fEnd: 600 * pitchScale,
        dur: 0.105,
        fmIndex: 30,
        mouthStart: 1050,
        mouthPeak: 2350,
        vol: v * 1.05,
        pan,
      });
    } else {
      // Warm focused "HÓ-YA!"
      this.synthCartoonSyllable(ctx, now + 0.006, {
        fStart: 420 * pitchScale,
        fPeak: 620 * pitchScale,
        fEnd: 495 * pitchScale,
        dur: 0.155,
        fmRatio: 1.5,
        fmIndex: 20,
        mouthStart: 800,
        mouthPeak: 2050,
        vol: v * 0.96,
        pan,
      });
    }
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
   * Subtle, organic chibi vocal stumble when a karateka gets hit!
   * Avoids cheesy sci-fi spring sounds — uses warm, natural short "uh-oh!" / "ooh!" / "eh!"
   * vocal dips right after the impact thud, placed in the plaza acoustic bus.
   */
  playHurt(proximity = 1, isCaptain = false) {
    const minGap = isCaptain ? 0.16 : 0.26;
    const r = this.ready('hurt', minGap);
    if (!r) return;
    const { ctx, now } = r;
    const atten = isCaptain ? 1.0 : Math.max(0.32, Math.min(1, proximity));
    const scale = 0.92 + Math.random() * 0.18;
    const pan = isCaptain ? 0 : (Math.random() - 0.5) * 0.65;
    const t0 = now + 0.05;
    const v = (isCaptain ? 0.19 : 0.135) * atten;
    const variant = Math.floor(Math.random() * 3);

    // Subtle soft plush thud so you feel the knock organically
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(240 * scale, t0);
    thud.frequency.exponentialRampToValueAtTime(115 * scale, t0 + 0.045);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t0);
    tg.gain.linearRampToValueAtTime(v * 0.65, t0 + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.052);
    thud.connect(tg);
    tg.connect(this.master);
    thud.start(t0);
    thud.stop(t0 + 0.058);

    if (variant === 0) {
      // Cute subtle two-step "uh-oh!" stumble
      this.synthCartoonSyllable(ctx, t0 + 0.006, {
        fStart: 540 * scale,
        fPeak: 505 * scale,
        fEnd: 465 * scale,
        dur: 0.055,
        fmIndex: 14,
        mouthStart: 1100,
        mouthPeak: 1400,
        vol: v * 0.85,
        pan,
      });
      this.synthCartoonSyllable(ctx, t0 + 0.066, {
        fStart: 455 * scale,
        fPeak: 410 * scale,
        fEnd: 365 * scale,
        dur: 0.075,
        fmIndex: 12,
        mouthStart: 950,
        mouthPeak: 1150,
        vol: v * 0.92,
        pan,
      });
    } else if (variant === 1) {
      // Gentle surprised "ooh!" dip with soft rounded recovery
      this.synthCartoonSyllable(ctx, t0 + 0.008, {
        fStart: 500 * scale,
        fPeak: 390 * scale,
        fEnd: 440 * scale,
        dur: 0.11,
        fmIndex: 15,
        mouthStart: 1200,
        mouthPeak: 950,
        vol: v * 0.95,
        pan,
      });
    } else {
      // Quick cute "eh!" knockback chirp
      this.synthCartoonSyllable(ctx, t0 + 0.006, {
        fStart: 585 * scale,
        fPeak: 530 * scale,
        fEnd: 425 * scale,
        dur: 0.095,
        fmIndex: 18,
        mouthStart: 1400,
        mouthPeak: 1100,
        vol: v * 0.9,
        pan,
      });
    }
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
    if (this.mediaEl) {
      this.mediaEl.pause?.();
      this.mediaEl.srcObject = null;
      this.mediaEl = null;
    }
    if (this.ctx) {
      this.ctx.close?.().catch(() => {});
      this.ctx = null;
    }
  }
}
