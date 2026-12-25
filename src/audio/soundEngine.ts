/**
 * Self-contained Web Audio API sound engine:
 * - Original, gentle festive music-box & warm pad loop (no copyrighted melodies).
 * - Tactile foley for wax seal break, paper slide, and card fold.
 * - Autoplay-safe: starts only after explicit user interaction.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private foleyGain: GainNode | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.35;
  private loopTimer: number | null = null;
  private noteIndex = 0;

  // Traditional 16th-century public-domain English carol ("We Wish You a Merry Christmas")
  // in G major, gently arranged for music-box chimes & warm bass pad.
  private readonly melodyNotes: Array<{ freq: number; beats: number; bass?: number }> = [
    // Phrase 1: We wish you a Merry Christmas
    { freq: 293.66, beats: 1, bass: 196.0 },  // D4 (G3)
    { freq: 392.0, beats: 1 },                // G4
    { freq: 392.0, beats: 0.5 },              // G4
    { freq: 440.0, beats: 0.5 },              // A4
    { freq: 392.0, beats: 0.5 },              // G4
    { freq: 369.99, beats: 0.5 },             // F#4
    { freq: 329.63, beats: 1, bass: 130.81 }, // E4 (C3)
    { freq: 329.63, beats: 1 },               // E4
    { freq: 329.63, beats: 1 },               // E4
    // Phrase 2: We wish you a Merry Christmas
    { freq: 440.0, beats: 1, bass: 146.83 },  // A4 (D3)
    { freq: 440.0, beats: 0.5 },              // A4
    { freq: 493.88, beats: 0.5 },             // B4
    { freq: 440.0, beats: 0.5 },              // A4
    { freq: 392.0, beats: 0.5 },              // G4
    { freq: 369.99, beats: 1, bass: 196.0 },  // F#4 (G3)
    { freq: 293.66, beats: 1 },               // D4
    { freq: 293.66, beats: 1 },               // D4
    // Phrase 3: We wish you a Merry Christmas
    { freq: 493.88, beats: 1, bass: 164.81 }, // B4 (E3)
    { freq: 493.88, beats: 0.5 },             // B4
    { freq: 523.25, beats: 0.5 },             // C5
    { freq: 493.88, beats: 0.5 },             // B4
    { freq: 440.0, beats: 0.5 },              // A4
    { freq: 392.0, beats: 1, bass: 130.81 },  // G4 (C3)
    { freq: 329.63, beats: 1 },               // E4
    { freq: 293.66, beats: 0.5 },             // D4
    { freq: 293.66, beats: 0.5 },             // D4
    // Phrase 4: And a Happy New Year
    { freq: 329.63, beats: 1, bass: 146.83 }, // E4 (D3)
    { freq: 440.0, beats: 1 },                // A4
    { freq: 369.99, beats: 1 },               // F#4
    { freq: 392.0, beats: 2, bass: 196.0 },   // G4 (G3)
    // Gentle pause before loop
    { freq: 0, beats: 1.5 },
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.foleyGain = this.ctx.createGain();

        this.musicGain.gain.value = 0.45;
        this.foleyGain.gain.value = 0.55;
        this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

        this.musicGain.connect(this.masterGain);
        this.foleyGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public startMusic(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this.noteIndex = 0;

    const scheduleNext = () => {
      if (!this.isPlaying || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const step = this.melodyNotes[this.noteIndex % this.melodyNotes.length];
      const beatMs = 460;

      if (step.freq > 0) {
        const dur = Math.max(0.45, step.beats * 0.65);
        this.playChime(step.freq, now, dur + 0.55, 0.24);
      }
      if (step.bass) {
        this.playPad(step.bass, now, 2.2, 0.13);
      }

      this.noteIndex++;
      this.loopTimer = window.setTimeout(scheduleNext, Math.round(step.beats * beatMs));
    };

    scheduleNext();
    return true;
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    }
    return this.startMusic();
  }

  private playChime(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const oscHarmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(freq * 2, startTime);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    oscHarmonic.start(startTime);
    osc.stop(startTime + duration + 0.05);
    oscHarmonic.stop(startTime + duration + 0.05);
  }

  private playPad(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public playWaxBreak(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.foleyGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPaperSlide(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;

    const duration = 0.55;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(2200, ctx.currentTime + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.foleyGain);
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration);
  }

  public playCardFold(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;

    const duration = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.foleyGain);
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration);
  }
}

export const soundEngine = new SoundEngine();
