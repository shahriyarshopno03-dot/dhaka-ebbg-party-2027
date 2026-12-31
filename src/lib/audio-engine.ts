import type { DjMood } from './types';

export type SoundboardSfxKey = 'dhol' | 'airhorn' | 'boom' | 'sizzle' | 'cheers' | 'bell';

// Pure Web Audio API 4-Mood Rooftop DJ Engine with rich melodic synthesis & autoplay recovery
class RooftopAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sizzleGain: GainNode | null = null;
  private sizzleSource: AudioBufferSourceNode | null = null;
  private loopTimer: number | null = null;
  private stepIndex = 0;
  private playing = false;
  private mood: DjMood = 'festive';
  private volume = 0.62;
  private heatRatio = 0.55;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this.masterGain && this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public getState() {
    return { playing: this.playing, mood: this.mood, volume: this.volume };
  }

  public getVolume() {
    return this.volume;
  }

  public setVolume(nextVol: number) {
    this.volume = Math.max(0.05, Math.min(1, nextVol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    return this.volume;
  }

  public async tryAutoStart(): Promise<'playing' | 'needs-gesture'> {
    const ctx = this.ensureContext();
    if (!ctx) return 'needs-gesture';
    try {
      if (ctx.state === 'suspended') {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => setTimeout(resolve, 250)),
        ]);
      }
    } catch {
      return 'needs-gesture';
    }
    if (ctx.state === 'running') {
      this.setPlaying(true, this.mood);
      return 'playing';
    }
    return 'needs-gesture';
  }

  private clearLoops() {
    if (this.loopTimer) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    try {
      if (this.sizzleGain && this.ctx) {
        this.sizzleGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.sizzleGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.14);
      }
      if (this.sizzleSource) {
        this.sizzleSource.stop(this.ctx ? this.ctx.currentTime + 0.18 : 0);
        this.sizzleSource = null;
      }
    } catch {
      // ignore
    }
  }

  // Catchy upbeat Dhaka Festive Rooftop Beat (116 BPM) with chord pads, octave bass & marimba lead
  private playFestiveStep() {
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus || !this.playing || this.mood !== 'festive') return;

    const now = ctx.currentTime;
    const step = this.stepIndex % 16;
    const bar = Math.floor(step / 4);

    // Punchy warm 4-on-the-floor kick on beats 0, 4, 8, 12
    if (step % 4 === 0) {
      this.playToneDrop(158, 44, 0.22, 0.42, 'sine', bus);
    }

    // Crisp party clap/snare on 4 & 12
    if (step === 4 || step === 12) {
      this.playNoiseBurstToBus(2100, 1.1, 0.12, 0.19, bus);
      this.playToneDrop(240, 110, 0.08, 0.12, 'triangle', bus);
    }

    // Sparkly offbeat shaker/hi-hat
    if (step % 2 === 1) {
      this.playNoiseBurstToBus(7600, 1.6, 0.05, 0.075, bus);
    }

    // Bouncy upbeat synth bass (Am - F - C - G festive progression)
    const bassRoots = [110, 87.31, 130.81, 98];
    if (step % 2 === 0) {
      const root = bassRoots[bar];
      const freq = step % 4 === 2 ? root * 2 : root;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now);
        filter.frequency.exponentialRampToValueAtTime(190, now + 0.18);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        osc.connect(filter);
        filter.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 0.24);
      } catch {
        // ignore
      }
    }

    // Lush warm chord shimmer on start of each bar
    const chords: number[][] = [
      [220, 261.63, 329.63, 392.0],
      [174.61, 220, 261.63, 329.63],
      [261.63, 329.63, 392.0, 493.88],
      [196, 246.94, 293.66, 392.0],
    ];
    if (step % 4 === 0) {
      chords[bar].forEach((freq, i) => {
        try {
          const osc = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = i % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);
          f.type = 'lowpass';
          f.frequency.setValueAtTime(1400, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.085, now + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.92);
          osc.connect(f);
          f.connect(g);
          g.connect(bus);
          osc.start(now);
          osc.stop(now + 0.96);
        } catch {
          // ignore
        }
      });
    }

    // Catchy bright festive marimba melody hook
    const melody: (number | null)[] = [
      523.25, null, 659.25, 587.33,
      523.25, null, 440.0, null,
      523.25, 659.25, 783.99, null,
      659.25, 587.33, 523.25, null,
    ];
    const note = melody[step];
    if (note) {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 0.3);
      } catch {
        // ignore
      }
    }

    this.stepIndex += 1;
  }

  // Energetic Desi Dhol Groove (124 BPM) with low-head/high-head pitched dhol & brassy celebratory hits
  private playDholStep() {
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus || !this.playing || this.mood !== 'dhol') return;

    const now = ctx.currentTime;
    const step = this.stepIndex % 8;

    // Deep dhol bass ("dha") on 0, 3, 6
    if (step === 0 || step === 3 || step === 6) {
      this.playToneDrop(step === 0 ? 148 : 132, 54, 0.21, 0.44, 'sine', bus);
      this.playNoiseBurstToBus(1200, 0.9, 0.08, 0.14, bus);
    }
    // High dhol rim/tasha ("na"/"ta") on 2, 4, 5, 7
    if (step === 2 || step === 4 || step === 5 || step === 7) {
      this.playToneDrop(370, 260, 0.09, 0.2, 'triangle', bus);
      this.playNoiseBurstToBus(4600, 1.5, 0.055, 0.13, bus);
    }
    // Ghungroo / festive ankle-bell pulse
    if (step % 2 === 1) {
      this.playNoiseBurstToBus(8800, 2.2, 0.045, 0.06, bus);
    }

    // Celebratory Desi pentatonic flute/brass stab every bar
    if (step === 0 || step === 4) {
      const bar = Math.floor(this.stepIndex / 8) % 4;
      const phrase = [
        [293.66, 369.99, 440],
        [329.63, 440, 493.88],
        [369.99, 440, 587.33],
        [329.63, 392.0, 493.88],
      ][bar];
      phrase.forEach((freq) => {
        try {
          const osc = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          f.type = 'lowpass';
          f.frequency.setValueAtTime(1600, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.075, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
          osc.connect(f);
          f.connect(g);
          g.connect(bus);
          osc.start(now);
          osc.stop(now + 0.36);
        } catch {
          // ignore
        }
      });
    }

    this.stepIndex += 1;
  }

  private playLofiStep() {
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus || !this.playing || this.mood !== 'lofi') return;

    const chords = [
      [220, 261.63, 329.63, 392.0],
      [174.61, 220, 261.63, 329.63],
      [196, 246.94, 293.66, 392.0],
      [164.81, 220, 246.94, 329.63],
    ];
    const bassNotes = [110, 87.31, 98, 82.41];
    const idx = this.stepIndex % chords.length;
    const now = ctx.currentTime;

    chords[idx].forEach((freq, i) => {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1020, now);
        g.gain.setValueAtTime(0.0001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.055 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
        osc.connect(filter);
        filter.connect(g);
        g.connect(bus);
        osc.start(now + i * 0.055);
        osc.stop(now + 2.1);
      } catch {
        // ignore
      }
    });

    try {
      const bass = ctx.createOscillator();
      const bg = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassNotes[idx], now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.24, now + 0.05);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      bass.connect(bg);
      bg.connect(bus);
      bass.start(now);
      bass.stop(now + 1.75);
    } catch {
      // ignore
    }

    const bellNotes = [523.25, 659.25, 587.33, 493.88, 783.99, 659.25];
    try {
      const bell = ctx.createOscillator();
      const blg = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(bellNotes[this.stepIndex % bellNotes.length], now + 0.55);
      blg.gain.setValueAtTime(0.0001, now + 0.55);
      blg.gain.linearRampToValueAtTime(0.085, now + 0.6);
      blg.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
      bell.connect(blg);
      blg.connect(bus);
      bell.start(now + 0.55);
      bell.stop(now + 1.6);
    } catch {
      // ignore
    }

    this.stepIndex += 1;
  }

  private startSizzleBed() {
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus) return;
    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const spike = Math.random() > 0.992 ? (Math.random() * 2 - 1) * 1.8 : 0;
        data[i] = (Math.random() * 2 - 1) * 0.28 + spike;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 3200;
      bandpass.Q.value = 0.85;

      const gain = ctx.createGain();
      gain.gain.value = 0.001;
      gain.gain.linearRampToValueAtTime(0.24 + this.heatRatio * 0.26, ctx.currentTime + 0.25);

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(bus);
      source.start();

      this.sizzleSource = source;
      this.sizzleGain = gain;
    } catch {
      // ignore
    }
  }

  private playToneDrop(
    startFreq: number,
    endFreq: number,
    duration: number,
    vol: number,
    type: OscillatorType,
    destination: AudioNode
  ) {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.8);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(g);
      g.connect(destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore
    }
  }

  private playNoiseBurstToBus(
    freq: number,
    q: number,
    duration: number,
    volume: number,
    destination: AudioNode
  ) {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, ctx.currentTime);
      filter.Q.value = q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(g);
      g.connect(destination);
      src.start();
      src.stop(ctx.currentTime + duration + 0.02);
    } catch {
      // ignore
    }
  }

  public setPlaying(nextPlaying: boolean, nextMood?: DjMood): { playing: boolean; mood: DjMood } {
    if (nextMood) this.mood = nextMood;
    if (!nextPlaying) {
      this.playing = false;
      this.clearLoops();
      return { playing: this.playing, mood: this.mood };
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.playing = false;
      return { playing: this.playing, mood: this.mood };
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.playing = true;
    this.clearLoops();
    this.stepIndex = 0;

    if (this.mood === 'festive') {
      this.playFestiveStep();
      this.loopTimer = window.setInterval(() => this.playFestiveStep(), 258); // ~116 BPM 16th-pair groove
    } else if (this.mood === 'dhol') {
      this.playDholStep();
      this.loopTimer = window.setInterval(() => this.playDholStep(), 240); // ~125 BPM Desi dhol
    } else if (this.mood === 'lofi') {
      this.playLofiStep();
      this.loopTimer = window.setInterval(() => this.playLofiStep(), 2050);
    } else {
      this.startSizzleBed();
    }
    return { playing: this.playing, mood: this.mood };
  }

  public setMood(mood: DjMood): { playing: boolean; mood: DjMood } {
    return this.setPlaying(true, mood);
  }

  public togglePlay(): { playing: boolean; mood: DjMood } {
    return this.setPlaying(!this.playing, this.mood);
  }

  public setHeatLevel(heatRatio: number) {
    this.heatRatio = Math.max(0.2, Math.min(1, heatRatio));
    if (this.playing && this.mood === 'sizzle' && this.sizzleGain && this.ctx) {
      this.sizzleGain.gain.linearRampToValueAtTime(
        0.2 + this.heatRatio * 0.28,
        this.ctx.currentTime + 0.2
      );
    }
  }

  public playNoiseBurst(freq: number, q: number, duration: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.playNoiseBurstToBus(freq, q, duration, volume, ctx.destination);
  }

  public playFanWhoosh() {
    this.playNoiseBurst(520, 0.8, 0.34, 0.24);
    this.playNoiseBurst(1600, 1.4, 0.22, 0.1);
  }

  public playFlipSizzle() {
    this.playNoiseBurst(4200, 1.2, 0.42, 0.18);
  }

  public playGlazeBrush() {
    this.playNoiseBurst(2600, 2.0, 0.26, 0.14);
    setTimeout(() => this.playNoiseBurst(3800, 1.4, 0.22, 0.12), 90);
  }

  public playRocketWhistle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + Math.random() * 120, now);
      osc.frequency.exponentialRampToValueAtTime(1480 + Math.random() * 260, now + 0.36);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
      this.playNoiseBurstToBus(2800, 1.8, 0.34, 0.035, ctx.destination);
    } catch {
      // ignore
    }
  }

  public playFireworkBurst(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    // Sub-bass shell thump
    this.playToneDrop(heavy ? 150 : 128, heavy ? 28 : 34, heavy ? 0.56 : 0.38, heavy ? 0.34 : 0.24, 'sine', ctx.destination);
    // Mid-band sky crack
    this.playNoiseBurstToBus(heavy ? 1150 : 1380, 0.72, heavy ? 0.44 : 0.3, heavy ? 0.24 : 0.16, ctx.destination);
    // Staggered crackle shimmer
    const crackles = heavy ? 5 : 3;
    for (let i = 0; i < crackles; i++) {
      window.setTimeout(() => {
        this.playNoiseBurstToBus(4100 + Math.random() * 2800, 2.2, 0.08 + Math.random() * 0.07, 0.09, ctx.destination);
      }, 95 + i * (55 + Math.random() * 45));
    }
  }

  public playChocolateBombBoom() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    // 1) Fuse sizzle hiss before detonation
    this.playNoiseBurstToBus(5800, 1.6, 0.32, 0.16, ctx.destination);
    // 2) Massive chest-thumping shockwave BOOM after 300ms fuse
    window.setTimeout(() => {
      // Sub-bass 38Hz chest punch
      this.playToneDrop(92, 38, 1.05, 0.68, 'sine', ctx.destination);
      this.playToneDrop(138, 22, 0.92, 0.58, 'sine', ctx.destination);
      this.playToneDrop(250, 44, 0.44, 0.36, 'triangle', ctx.destination);
      this.playNoiseBurstToBus(420, 0.42, 0.78, 0.42, ctx.destination);
      this.playNoiseBurstToBus(1950, 0.85, 0.4, 0.3, ctx.destination);
      // Dhaka rooftop rolling echo
      window.setTimeout(() => {
        this.playToneDrop(64, 28, 0.55, 0.24, 'sine', ctx.destination);
        this.playNoiseBurstToBus(320, 0.55, 0.68, 0.22, ctx.destination);
      }, 190);
      window.setTimeout(() => {
        this.playNoiseBurstToBus(280, 0.5, 0.55, 0.12, ctx.destination);
      }, 420);
      for (let i = 0; i < 7; i++) {
        window.setTimeout(() => {
          this.playNoiseBurstToBus(3000 + Math.random() * 3400, 1.8, 0.09, 0.09, ctx.destination);
        }, 180 + i * 90);
      }
    }, 300);
  }

  public playFireFallsSound(durationMs = 3200) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const dur = Math.max(1.8, Math.min(8, durationMs / 1000));
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const spark = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 1.9 : 0;
        data[i] = (Math.random() * 2 - 1) * 0.26 + spark;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400, ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(5200, ctx.currentTime + dur * 0.4);
      filter.frequency.linearRampToValueAtTime(2400, ctx.currentTime + dur);
      filter.Q.value = 0.75;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.18);
      g.gain.setValueAtTime(0.22, ctx.currentTime + Math.max(0.25, dur - 0.65));
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start();
      src.stop(ctx.currentTime + dur + 0.05);

      // Golden curtain sparkle chimes
      const chimes = [1046.5, 1318.5, 1568, 2093];
      chimes.forEach((f, idx) => {
        window.setTimeout(() => {
          this.playToneDrop(f, f * 0.98, 0.42, 0.06, 'sine', ctx.destination);
        }, idx * 240);
      });
    } catch {
      // ignore
    }
  }

  public playChainCrackerBurst(count = 10) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    for (let i = 0; i < count; i++) {
      const delay = i * 98 + Math.random() * 32;
      window.setTimeout(() => {
        const isLast = i === count - 1;
        this.playToneDrop(isLast ? 160 : 280 + Math.random() * 90, isLast ? 34 : 78, isLast ? 0.36 : 0.09, isLast ? 0.42 : 0.24, 'triangle', ctx.destination);
        this.playNoiseBurstToBus(isLast ? 980 : 2800 + Math.random() * 1400, isLast ? 0.6 : 1.4, isLast ? 0.28 : 0.075, isLast ? 0.3 : 0.22, ctx.destination);
      }, delay);
    }
  }

  public playBiteCrunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.playNoiseBurstToBus(2100, 1.1, 0.11, 0.18, ctx.destination);
    window.setTimeout(() => {
      this.playNoiseBurstToBus(3400, 1.5, 0.09, 0.14, ctx.destination);
    }, 75);
  }

  public playDrinkSip() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      this.playNoiseBurstToBus(5200, 2.0, 0.18, 0.06, ctx.destination);
    } catch {
      // ignore
    }
  }

  public playChatPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.075);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // ignore
    }
  }

  public playReactionPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.085);
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // ignore
    }
  }

  public playPassStamp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((f, idx) => {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.07);
        g.gain.setValueAtTime(0.001, now + idx * 0.07);
        g.gain.linearRampToValueAtTime(0.15, now + idx * 0.07 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.45);
      } catch {
        // ignore
      }
    });
  }

  public playDjPad(padIndex: number) {
    const map: SoundboardSfxKey[] = ['dhol', 'boom', 'airhorn', 'bell'];
    this.playSoundboardSfx(map[padIndex] || 'dhol');
  }

  public playSoundboardSfx(sfx: SoundboardSfxKey) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;

    if (sfx === 'dhol') {
      this.playToneDrop(165, 52, 0.28, 0.44, 'sine', ctx.destination);
      setTimeout(() => this.playToneDrop(380, 220, 0.14, 0.22, 'triangle', ctx.destination), 110);
      setTimeout(() => this.playToneDrop(158, 48, 0.26, 0.36, 'sine', ctx.destination), 210);
    } else if (sfx === 'airhorn') {
      [440, 554.37, 659.25].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    } else if (sfx === 'boom') {
      this.playToneDrop(130, 34, 0.65, 0.38, 'sine', ctx.destination);
      this.playNoiseBurstToBus(920, 0.6, 0.52, 0.22, ctx.destination);
    } else if (sfx === 'sizzle') {
      this.playNoiseBurstToBus(4100, 1.1, 0.58, 0.24, ctx.destination);
    } else if (sfx === 'cheers') {
      [1480, 2217, 2960].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.001, now + i * 0.045);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.045 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.52);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.55);
      });
    } else {
      // Midnight 2027 Bell shimmer
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.12, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.62);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.65);
      });
    }
  }

  public playWheelTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.035);
      g.gain.setValueAtTime(0.09, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // ignore
    }
  }

  public playCallJoinChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 523.25, t: 0, dur: 0.24, vol: 0.14 },
        { freq: 783.99, t: 0.1, dur: 0.34, vol: 0.16 },
      ];
      notes.forEach(({ freq, t, dur, vol }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.linearRampToValueAtTime(vol, now + t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + dur + 0.02);
      });
    } catch {
      // ignore
    }
  }

  public playCallLeaveChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 659.25, t: 0, dur: 0.2, vol: 0.12 },
        { freq: 440, t: 0.11, dur: 0.32, vol: 0.12 },
      ];
      notes.forEach(({ freq, t, dur, vol }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.linearRampToValueAtTime(vol, now + t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + dur + 0.02);
      });
    } catch {
      // ignore
    }
  }

  public playCallRingTone() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      [0, 0.26].forEach((offset) => {
        [480, 620].forEach((freq) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);
          g.gain.setValueAtTime(0.001, now + offset);
          g.gain.linearRampToValueAtTime(0.065, now + offset + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.19);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.21);
        });
      });
    } catch {
      // ignore
    }
  }
  public playBurnRitual() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    try {
      const now = ctx.currentTime;
      const dur = 1.15;
      const sampleRate = ctx.sampleRate;
      const len = Math.floor(sampleRate * dur);
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Sweeping fire whoosh through bandpass filter (340Hz -> 1650Hz)
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, now);
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.72);
      filter.frequency.exponentialRampToValueAtTime(520, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.04);

      // 4 subtle high-pass ember crackle pops
      [0.18, 0.39, 0.62, 0.85].forEach((offset, idx) => {
        const popLen = Math.floor(sampleRate * 0.045);
        const popBuf = ctx.createBuffer(1, popLen, sampleRate);
        const pd = popBuf.getChannelData(0);
        for (let i = 0; i < popLen; i++) {
          pd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / popLen, 2.2);
        }
        const popSrc = ctx.createBufferSource();
        popSrc.buffer = popBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2200 + idx * 450, now + offset);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.14, now + offset);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.045);
        popSrc.connect(hp);
        hp.connect(pg);
        pg.connect(ctx.destination);
        popSrc.start(now + offset);
      });

      // Soft warm ascending relief chime (C5 -> E5) as the smoke clears
      [
        { freq: 523.25, t: 0.96, d: 0.48, v: 0.09 },
        { freq: 659.25, t: 1.12, d: 0.62, v: 0.1 },
      ].forEach(({ freq, t, d, v }) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + t);
        og.gain.setValueAtTime(0.001, now + t);
        og.gain.linearRampToValueAtTime(v, now + t + 0.04);
        og.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
        osc.connect(og);
        og.connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + d + 0.04);
      });
    } catch {
      // ignore audio error
    }
  }
}

export const audioEngine = new RooftopAudioEngine();
