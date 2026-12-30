// Pure Web Audio API synthesizer — zero external audio dependencies, 100% mute-safe

class RooftopAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sizzleGain: GainNode | null = null;
  private sizzleSource: AudioBufferSourceNode | null = null;
  private musicTimer: number | null = null;
  private chordIndex = 0;
  private isMusicOn = false;
  private isSizzleOn = false;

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
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playMusicStep() {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus || !this.isMusicOn) return;

    // Warm nostalgic rooftop lo-fi chord progression (Am7 - Fmaj7 - Cmaj7 - G6)
    const chords = [
      [220, 261.63, 329.63, 392.0],
      [174.61, 220, 261.63, 329.63],
      [196, 246.94, 293.66, 392.0],
      [164.81, 220, 246.94, 329.63],
    ];
    const bassNotes = [110, 87.31, 98, 82.41];
    const idx = this.chordIndex % chords.length;
    const chord = chords[idx];
    const now = ctx.currentTime;

    chord.forEach((freq, i) => {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(980, now);

        g.gain.setValueAtTime(0.0001, now + i * 0.06);
        g.gain.linearRampToValueAtTime(0.09, now + i * 0.06 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

        osc.connect(filter);
        filter.connect(g);
        g.connect(bus);
        osc.start(now + i * 0.06);
        osc.stop(now + 2.25);
      } catch {
        // Ignore transient oscillator errors
      }
    });

    // Warm plucked bass
    try {
      const bass = ctx.createOscillator();
      const bg = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassNotes[idx], now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.18, now + 0.05);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      bass.connect(bg);
      bg.connect(bus);
      bass.start(now);
      bass.stop(now + 1.7);
    } catch {
      // ignore
    }

    // Soft rooftop bell shimmer melody note
    const bellNotes = [523.25, 659.25, 587.33, 493.88, 783.99, 659.25];
    const bellFreq = bellNotes[this.chordIndex % bellNotes.length];
    try {
      const bell = ctx.createOscillator();
      const blg = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(bellFreq, now + 0.55);
      blg.gain.setValueAtTime(0.0001, now + 0.55);
      blg.gain.linearRampToValueAtTime(0.05, now + 0.6);
      blg.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      bell.connect(blg);
      blg.connect(bus);
      bell.start(now + 0.55);
      bell.stop(now + 1.65);
    } catch {
      // ignore
    }

    this.chordIndex += 1;
  }

  public toggleMusic(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (!this.isMusicOn) {
      this.isMusicOn = true;
      if (!this.musicGain) {
        this.musicGain = ctx.createGain();
        this.musicGain.gain.value = 0.001;
        this.musicGain.connect(ctx.destination);
      }
      this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicGain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.35);
      this.playMusicStep();
      if (this.musicTimer) window.clearInterval(this.musicTimer);
      this.musicTimer = window.setInterval(() => this.playMusicStep(), 2200);
      return true;
    } else {
      this.isMusicOn = false;
      if (this.musicTimer) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.musicGain) {
        this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
        this.musicGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      }
      return false;
    }
  }

  public toggleSizzle(heatRatio = 0.5): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (!this.isSizzleOn) {
      this.isSizzleOn = true;
      try {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          // Noise + crisp charcoal crackle spikes
          const spike = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 1.4 : 0;
          data[i] = (Math.random() * 2 - 1) * 0.22 + spike;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 3400;
        bandpass.Q.value = 0.9;

        const gain = ctx.createGain();
        gain.gain.value = 0.001;
        gain.gain.linearRampToValueAtTime(0.08 + heatRatio * 0.14, ctx.currentTime + 0.35);

        source.connect(bandpass);
        bandpass.connect(gain);
        gain.connect(ctx.destination);
        source.start();

        this.sizzleSource = source;
        this.sizzleGain = gain;
      } catch {
        this.isSizzleOn = false;
      }
      return this.isSizzleOn;
    } else {
      this.isSizzleOn = false;
      try {
        if (this.sizzleGain) {
          this.sizzleGain.gain.cancelScheduledValues(ctx.currentTime);
          this.sizzleGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
        }
        if (this.sizzleSource) {
          this.sizzleSource.stop(ctx.currentTime + 0.24);
          this.sizzleSource = null;
        }
      } catch {
        // ignore
      }
      return false;
    }
  }

  public setHeatLevel(heatRatio: number) {
    if (!this.isSizzleOn || !this.sizzleGain || !this.ctx) return;
    const clamped = Math.max(0.2, Math.min(1, heatRatio));
    this.sizzleGain.gain.linearRampToValueAtTime(0.07 + clamped * 0.16, this.ctx.currentTime + 0.2);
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
      g.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.03);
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
    this.playNoiseBurst(520, 0.8, 0.34, 0.22);
    this.playNoiseBurst(1600, 1.4, 0.22, 0.08);
  }

  public playFlipSizzle() {
    this.playNoiseBurst(4200, 1.2, 0.45, 0.16);
  }

  public playGlazeBrush() {
    this.playNoiseBurst(2600, 2.0, 0.28, 0.12);
    setTimeout(() => this.playNoiseBurst(3800, 1.4, 0.24, 0.11), 90);
  }

  public playFireworkBurst() {
    this.playNoiseBurst(900, 0.6, 0.28, 0.11);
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
      // Dhol low tom hit
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.26);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (padIndex === 1) {
      // Bass drop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(600, now);
      f.frequency.exponentialRampToValueAtTime(80, now + 0.7);
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.75);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.82);
    } else if (padIndex === 2) {
      // Festive horn stab
      [440, 554.37, 659.25].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      });
    } else {
      // Shimmer chord arpeggio
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.09, now + i * 0.05);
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
