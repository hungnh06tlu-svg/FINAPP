import type {HintTier, TileLogicStatus} from '../game/engine';
import {loadMuted, saveMuted} from '../game/storage';

export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted: boolean = loadMuted();
  private timers: number[] = [];

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    saveMuted(muted);
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playKeyClick(0);
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private scheduleTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFreq),
        now + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playKeyClick(colIndex = 0): void {
    const baseFreq = 330 + colIndex * 28;
    this.scheduleTone(baseFreq, 0.055, 'triangle', 0.075, 0, baseFreq * 1.15);
  }

  playBackspace(): void {
    this.scheduleTone(240, 0.06, 'sine', 0.06, 0, 175);
  }

  playInvalid(): void {
    this.scheduleTone(165, 0.09, 'sawtooth', 0.065, 0, 130);
    this.scheduleTone(138, 0.12, 'sawtooth', 0.055, 0.08, 105);
  }

  playTileFlip(colIndex: number, status: TileLogicStatus): void {
    const delay = colIndex * 0.085;
    if (status === 'exact' || status === 'hint-solved') {
      const notes = [523.25, 587.33, 659.25, 783.99];
      this.scheduleTone(notes[colIndex % 4], 0.14, 'triangle', 0.085, delay);
    } else if (status === 'present' || status === 'hint-letter') {
      const notes = [440, 493.88, 523.25, 587.33];
      this.scheduleTone(notes[colIndex % 4], 0.12, 'sine', 0.07, delay);
    } else {
      this.scheduleTone(280 + colIndex * 18, 0.08, 'sine', 0.045, delay);
    }
  }

  playHint(tier: HintTier): void {
    if (tier === 1) {
      this.scheduleTone(523.25, 0.11, 'sine', 0.07, 0);
      this.scheduleTone(659.25, 0.14, 'sine', 0.07, 0.07);
    } else if (tier === 2) {
      this.scheduleTone(493.88, 0.1, 'triangle', 0.08, 0);
      this.scheduleTone(659.25, 0.12, 'triangle', 0.08, 0.07);
      this.scheduleTone(783.99, 0.16, 'triangle', 0.08, 0.14);
    } else {
      this.scheduleTone(523.25, 0.1, 'triangle', 0.08, 0);
      this.scheduleTone(659.25, 0.11, 'triangle', 0.08, 0.07);
      this.scheduleTone(783.99, 0.13, 'triangle', 0.08, 0.14);
      this.scheduleTone(1046.5, 0.22, 'triangle', 0.09, 0.21);
    }
  }

  playWinFanfare(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, idx) => {
      this.scheduleTone(freq, 0.28, 'triangle', 0.095, idx * 0.075);
    });
  }

  playLoseTone(): void {
    this.scheduleTone(311.13, 0.2, 'sine', 0.07, 0, 277.18);
    this.scheduleTone(261.63, 0.28, 'sine', 0.065, 0.16, 207.65);
  }

  dispose(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
