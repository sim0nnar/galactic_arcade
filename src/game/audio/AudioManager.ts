import type { GameEvent } from "../model/types";

// Melodía de fondo: arpegio en La menor, una nota por paso.
const MELODY = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88, 349.23, 440, 523.25, 440, 329.63, 415.3, 493.88, 659.25];
const BASS = [110, 110, 98, 98, 87.31, 87.31, 82.41, 82.41];
const STEP_MS = 150;

/** Efectos y música generados con Web Audio, sin archivos de sonido (HU-11). */
export class AudioManager {
  sfxEnabled = true;
  musicEnabled = true;

  private ctx: AudioContext | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private lastShotAt = 0;

  /** Debe llamarse desde un toque o clic: los navegadores bloquean el audio antes. */
  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  play(event: GameEvent): void {
    if (!this.sfxEnabled || !this.ctx) return;
    switch (event) {
      case "shoot": {
        const now = this.ctx.currentTime;
        if (now - this.lastShotAt < 0.07) return;
        this.lastShotAt = now;
        this.tone(880, 0.08, "square", 0.035, 420);
        break;
      }
      case "hit":
        this.tone(300, 0.06, "square", 0.05, 180);
        break;
      case "explosion":
        this.noise(0.22, 0.12);
        this.tone(160, 0.2, "sawtooth", 0.06, 50);
        break;
      case "playerHit":
        this.noise(0.4, 0.2);
        this.tone(220, 0.4, "sawtooth", 0.1, 55);
        break;
      case "powerUp":
        this.tone(523.25, 0.09, "triangle", 0.09);
        this.tone(783.99, 0.09, "triangle", 0.09, undefined, 0.09);
        this.tone(1046.5, 0.14, "triangle", 0.09, undefined, 0.18);
        break;
      case "special":
        this.noise(0.6, 0.22);
        this.tone(90, 0.6, "sawtooth", 0.12, 600);
        break;
      case "bossWarning":
        for (let i = 0; i < 4; i++) this.tone(196, 0.22, "square", 0.08, 185, i * 0.5);
        break;
      case "bossDefeated":
        this.noise(0.9, 0.25);
        this.tone(120, 0.9, "sawtooth", 0.12, 40);
        break;
      case "levelUp":
        [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.12, "square", 0.06, undefined, i * 0.1));
        break;
      case "gameOver":
        [392, 329.63, 261.63, 196].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.1, undefined, i * 0.22));
        break;
      case "victory":
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, 0.18, "square", 0.07, undefined, i * 0.14),
        );
        break;
    }
  }

  startMusic(): void {
    if (!this.musicEnabled || !this.ctx || this.musicTimer !== null) return;
    this.musicTimer = setInterval(() => {
      const melody = MELODY[this.step % MELODY.length];
      const bass = BASS[Math.floor(this.step / 2) % BASS.length];
      if (melody !== undefined) this.tone(melody, 0.13, "square", 0.018);
      if (bass !== undefined && this.step % 2 === 0) this.tone(bass, 0.26, "triangle", 0.05);
      this.step += 1;
    }, STEP_MS);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  dispose(): void {
    this.stopMusic();
    void this.ctx?.close();
    this.ctx = null;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private noise(duration: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(gain).connect(ctx.destination);
    source.start();
  }
}