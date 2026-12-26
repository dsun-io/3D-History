import type { SfxType } from '../data/events88';

/**
 * 100% Procedural Web Audio API Historical Soundscape Synthesizer (zero external audio files).
 * Safely unlocks on first user gesture and respects mute toggle.
 */
class HistoricalSoundscape {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private noiseBuffer: AudioBuffer | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public playCue(type: SfxType): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'war':
        this.playWarCue(ctx, now);
        break;
      case 'geopolitics':
        this.playTelegraphChime(ctx, now);
        break;
      case 'science':
        this.playSpaceLaunch(ctx, now);
        break;
      case 'economy':
        this.playEconomyBell(ctx, now);
        break;
      case 'culture':
        this.playCultureChord(ctx, now);
        break;
      case 'crisis':
        this.playCrisisPulse(ctx, now);
        break;
      case 'christmas':
        this.playChristmasChime(ctx, now);
        break;
    }
  }

  /** Deep war drum impact + distant muted brass fifth */
  private playWarCue(ctx: AudioContext, now: number): void {
    const drumOsc = ctx.createOscillator();
    const drumGain = ctx.createGain();
    drumOsc.type = 'sine';
    drumOsc.frequency.setValueAtTime(118, now);
    drumOsc.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    drumGain.gain.setValueAtTime(0.001, now);
    drumGain.gain.linearRampToValueAtTime(0.22, now + 0.018);
    drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    drumOsc.connect(drumGain).connect(ctx.destination);
    drumOsc.start(now);
    drumOsc.stop(now + 0.58);

    // Muted brass fifth
    for (const freq of [146.83, 220]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.06);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now + 0.06);
      g.gain.setValueAtTime(0.001, now + 0.06);
      g.gain.linearRampToValueAtTime(0.045, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(filter).connect(g).connect(ctx.destination);
      osc.start(now + 0.06);
      osc.stop(now + 0.75);
    }
  }

  /** Morse telegraph clicks + diplomatic bronze bell */
  private playTelegraphChime(ctx: AudioContext, now: number): void {
    const pattern = [0, 0.075, 0.15, 0.28];
    pattern.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now + offset);
      const dur = idx === 3 ? 0.11 : 0.045;
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.065, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.01);
    });

    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(392, now + 0.12);
    bg.gain.setValueAtTime(0.001, now + 0.12);
    bg.gain.linearRampToValueAtTime(0.07, now + 0.15);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    bell.connect(bg).connect(ctx.destination);
    bell.start(now + 0.12);
    bell.stop(now + 0.88);
  }

  /** Filtered rocket ignition roar + Sputnik/orbital telemetry ping */
  private playSpaceLaunch(ctx: AudioContext, now: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.52);
    filter.Q.value = 1.6;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.11, now + 0.08);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    src.connect(filter).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.62);

    // Orbital telemetry dual ping
    for (const [offset, freq] of [
      [0.14, 1046.5],
      [0.32, 1318.5],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.06, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.26);
    }
  }

  /** Crisp exchange bell & harmonic trade triad */
  private playEconomyBell(ctx: AudioContext, now: number): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /** Warm celebratory harp arpeggio */
  private playCultureChord(ctx: AudioContext, now: number): void {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** Soft radar sonar alert pulse */
  private playCrisisPulse(ctx: AudioContext, now: number): void {
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.22;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(330, t + 0.18);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  }

  /** Warm luminous 2026 Christmas celesta chime */
  private playChristmasChime(ctx: AudioContext, now: number): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.18);
    });
  }
}

export const soundscape = new HistoricalSoundscape();
