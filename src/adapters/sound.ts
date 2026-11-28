/**
 * Sounds synthesised with Web Audio (no audio files). Ported from the prototype
 * (branch prototype/pomodoro-v1). Firefox keeps the AudioContext suspended until
 * the user interacts with the page; `locked` reports that so the UI can ask for a click.
 */
import type { SoundId } from '../domain/settings';

type Voice = (ctx: AudioContext, out: AudioNode, t: number) => void;

function partial(ctx: AudioContext, out: AudioNode, t0: number, freq: number, gain: number, attack: number, decay: number, detune = 0) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.frequency.value = freq;
  osc.detune.value = detune;
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  osc.connect(env).connect(out);
  osc.start(t0);
  osc.stop(t0 + attack + decay + 0.05);
}

const VOICES: Record<SoundId, Voice> = {
  bell: (c, o, t) =>
    ([[1, 0.5, 2.5], [2.76, 0.22, 1.6], [5.4, 0.12, 1], [8.93, 0.06, 0.6]] as const).forEach(([r, g, d]) => partial(c, o, t, 880 * r, g, 0.005, d)),
  bowl: (c, o, t) =>
    ([[1, 0.35, 6], [2.71, 0.18, 4.5], [5.15, 0.08, 3]] as const).forEach(([r, g, d]) => {
      partial(c, o, t, 196 * r, g, 0.04, d, -5);
      partial(c, o, t, 196 * r, g * 0.8, 0.04, d, 5);
    }),
  marimba: (c, o, t) =>
    [523.25, 783.99, 1046.5].forEach((f, i) => {
      partial(c, o, t + i * 0.16, f, 0.45, 0.003, 0.7);
      partial(c, o, t + i * 0.16, f * 4, 0.08, 0.002, 0.12);
    }),
  crystal: (c, o, t) => [1318.5, 1661.2, 1975.5, 2637].forEach((f, i) => partial(c, o, t + i * 0.09, f, 0.22, 0.004, 1.6)),
  kalimba: (c, o, t) =>
    ([[587.33, 0], [739.99, 0.18], [880, 0.36], [1174.66, 0.62]] as const).forEach(([f, off]) => {
      partial(c, o, t + off, f, 0.4, 0.002, 1.1);
      partial(c, o, t + off, f * 3, 0.07, 0.002, 0.25);
    }),
  gong: (c, o, t) =>
    ([[1, 0.3, 5], [1.48, 0.15, 4], [2.03, 0.14, 3.5], [2.97, 0.08, 2.5], [4.1, 0.05, 2]] as const).forEach(([r, g, d]) => partial(c, o, t, 110 * r, g, 0.15, d)),
};

export interface SoundPlayer {
  /** Plays a sound at 0..1 of the system/browser volume. */
  play(id: SoundId, volume: number): void;
  /** Call from a user gesture to let the browser start audio. */
  unlock(): void;
  readonly locked: boolean;
  onLockChange(listener: () => void): void;
}

export function createSoundPlayer(): SoundPlayer {
  let ctx: AudioContext | null = null;
  const listeners: Array<() => void> = [];
  const notify = () => listeners.forEach(l => l());

  const context = (): AudioContext | null => {
    if (ctx) return ctx;
    try {
      ctx = new AudioContext();
      ctx.addEventListener('statechange', notify);
    } catch {
      ctx = null;
    }
    return ctx;
  };
  context();

  return {
    play(id, volume) {
      const c = context();
      if (!c) return;
      const master = c.createGain();
      master.gain.value = Math.min(1, Math.max(0, volume));
      master.connect(c.destination);
      VOICES[id](c, master, c.currentTime + 0.03);
    },
    unlock() {
      const c = context();
      if (c && c.state === 'suspended') void c.resume();
    },
    get locked() {
      return !ctx || ctx.state !== 'running';
    },
    onLockChange(listener) {
      listeners.push(listener);
    },
  };
}
