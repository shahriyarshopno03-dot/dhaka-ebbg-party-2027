import type { DjMood } from './types';

// Pure Web Audio API 3-Mood Rooftop DJ Engine — zero external audio deps, 100% mute-safe

class RooftopAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sizzleGain: GainNode | null = null;
  private sizzleSource: AudioBufferSourceNode | null = null;
  private loopTimer: number | null = null;
  private stepIndex = 0;
  private playing = false;
  private mood: DjMood = 'lofi';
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
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.masterGain && this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.36;
        this.masterGain.connect(this.ctx.destination);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public getState() {
    return { playing: this.playing, mood: this.mood };
  }

  private clearLoops() {
    if (this.loopTimer) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    try {
      if (this.sizzleGain && this.ctx) {
        this.sizzleGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.sizzleGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.16);
      }
      if (this.sizzleSource) {
        this.sizzleSource.stop(this.ctx ? this.ctx.currentTime + 0.2 : 0);
        this.sizzleSource = null;
      }
    } catch {
      // ignore
    }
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
        filter.frequency.setValueAtTime(920, now);
        g.gain.setValueAtTime(0.0001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.085, now + i * 0.055 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        osc.connect(filter);
        filter.connect(g);
        g.connect(bus);
        osc.start(now + i * 0.055);
        osc.stop(now + 2.2);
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
      bg.gain.linearRampToValueAtTime(0.2, now + 0.05);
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
      bell.frequency.setValueAtTime(bellNotes[this.stepIndex % bellNotes.length], now + 0.6);
      blg.gain.setValueAtTime(0.0001, now + 0.6);
      blg.gain.linearRampToValueAtTime(0.045, now + 0.64);
      blg.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      bell.connect(blg);
      blg.connect(bus);
      bell.start(now + 0.6);
      bell.stop(now + 1.65);
    } catch {
      // ignore
    }

    this.stepIndex += 1;
  }

  private playPartyStep() {
    const ctx = this.ctx;
    const bus = this.masterGain;
    if (!ctx || !bus || !this.playing || this.mood !== 'party') return;

    const now = ctx.currentTime;
    const beat = this.stepIndex % 8;

    // Warm dhol-kick on beats 0, 2, 4, 6
    if (beat % 2 === 0) {
      try {
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.frequency.setValueAtTime(beat === 0 ? 155 : 138, now);
        kick.frequency.exponentialRampToValueAtTime(44, now + 0.16);
        kg.gain.setValueAtTime(0.32, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        kick.connect(kg);
        kg.connect(bus);
        kick.start(now);
        kick.stop(now + 0.24);
      } catch {
        // ignore
      }
    }

    // Crisp offbeat hi-hat tick
    if (beat % 2 === 1) {
      this.playNoiseBurst(7400, 1.5, 0.055, 0.06);
    }

    // Groovy rooftop synth bassline
    const bassSeq = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];
    try {
      const b = ctx.createOscillator();
      const bf = ctx.createBiquadFilter();
      const bg = ctx.createGain();
      b.type = 'sawtooth';
      b.frequency.setValueAtTime(bassSeq[beat], now);
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(420, now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.11, now + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      b.connect(bf);
      bf.connect(bg);
      bg.connect(bus);
      b.start(now);
      b.stop(now + 0.24);
    } catch {
      // ignore
    }

    // Festive chord stab on bar downbeat
    if (beat === 0 || beat === 4) {
      const stab = beat === 0 ? [329.63, 392.0, 493.88] : [293.66, 369.99, 440];
      stab.forEach((freq) => {
        try {
          const osc = ctx.createOscillator();
          const og = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          og.gain.setValueAtTime(0.001, now);
          og.gain.linearRampToValueAtTime(0.06, now + 0.02);
          og.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
          osc.connect(og);
          og.connect(bus);
          osc.start(now);
          osc.stop(now + 0.36);
        } catch {
          // ignore
        }
      });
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
        const spike = Math.random() > 0.994 ? (Math.random() * 2 - 1) * 1.65 : 0;
        data[i] = (Math.random() * 2 - 1) * 0.24 + spike;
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
      gain.gain.linearRampToValueAtTime(0.18 + this.heatRatio * 0.22, ctx.currentTime + 0.3);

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

  public setPlaying(nextPlaying: boolean, nextMood?: DjMood): { playing: boolean; mood: DjMood } {
    if (nextMood) this.mood = nextMood;
    if (!nextPlaying) {
      this.playing = false;
      this.clearLoops();
      return this.getState();
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.playing = false;
      return this.getState();
    }

    this.playing = true;
    this.clearLoops();
    this.stepIndex = 0;

    if (this.mood === 'lofi') {
      this.playLofiStep();
      this.loopTimer = window.setInterval(() => this.playLofiStep(), 2200);
    } else if (this.mood === 'sizzle') {
      this.startSizzleBed();
    } else {
      this.playPartyStep();
      this.loopTimer = window.setInterval(() => this.playPartyStep(), 255); // ~118 BPM 8th-notes
    }
    return this.getState();
  }

  public setMood(mood: DjMood): { playing: boolean; mood: DjMood } {
    this.mood = mood;
    if (this.playing) {
      return this.setPlaying(true, mood);
    }
    return this.setPlaying(true, mood);
  }

  public togglePlay(): { playing: boolean; mood: DjMood } {
    return this.setPlaying(!this.playing, this.mood);
  }

  public setHeatLevel(heatRatio: number) {
    this.heatRatio = Math.max(0.2, Math.min(1, heatRatio));
    if (this.playing && this.mood === 'sizzle' && this.sizzleGain && this.ctx) {
      this.sizzleGain.gain.linearRampToValueAtTime(
        0.16 + this.heatRatio * 0.24,
        this.ctx.currentTime + 0.2
      );
    }
  }

  public playNoiseBurst(freq: number, q: number, duration: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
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
      g.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start();
      src.stop(ctx.currentTime + duration + 0.02);
    } catch {
      // ignore
    }
  }

  public playFanWhoosh() {
    this.playNoiseBurst(520, 0.8, 0.34, 0.2);
    this.playNoiseBurst(1600, 1.4, 0.22, 0.08);
  }

  public playFlipSizzle() {
    this.playNoiseBurst(4200, 1.2, 0.42, 0.14);
  }

  public playGlazeBrush() {
    this.playNoiseBurst(2600, 2.0, 0.26, 0.11);
    setTimeout(() => this.playNoiseBurst(3800, 1.4, 0.22, 0.1), 90);
  }

  public playFireworkBurst() {
    this.playNoiseBurst(900, 0.6, 0.26, 0.09);
  }

  public playReactionPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(860, ctx.currentTime + 0.09);
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.015);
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
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((f, idx) => {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.07);
        g.gain.setValueAtTime(0.001, now + idx * 0.07);
        g.gain.linearRampToValueAtTime(0.11, now + idx * 0.07 + 0.02);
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
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (padIndex === 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.26);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (padIndex === 1) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(600, now);
      f.frequency.exponentialRampToValueAtTime(80, now + 0.7);
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.75);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.82);
    } else if (padIndex === 2) {
      [440, 554.37, 659.25].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      });
    } else {
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.085, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.45);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.48);
      });
    }
  }
}

export const audioEngine = new RooftopAudioEngine();
