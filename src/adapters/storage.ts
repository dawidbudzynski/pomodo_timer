/**
 * Persists settings and timer state in localStorage. Never throws: storage can be
 * blocked (private window, cleared site data) and the app must still work.
 */
import { DEFAULT_SETTINGS, type Settings, type SoundId } from '../domain/settings';
import { type Phase, type TimerState, initialState } from '../domain/timer';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEY = 'pomodoro-timer';
const VERSION = 1;

interface Persisted {
  version: typeof VERSION;
  settings: Settings;
  timer: TimerState;
}

const SOUNDS: SoundId[] = ['bell', 'bowl', 'marimba', 'crystal', 'kalimba', 'gong'];
const PHASES: Phase[] = ['idle', 'pomodoro', 'shortBreak', 'longBreak', 'breakPrompt', 'snoozed', 'returnPrompt', 'returnSnoozed'];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

function readSettings(raw: unknown): Settings {
  const r = isRecord(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  const num = (v: unknown, fallback: number) => (positive(v) ? v : fallback);
  const sound = (v: unknown, fallback: SoundId) => (SOUNDS.includes(v as SoundId) ? (v as SoundId) : fallback);
  const snoozes = Array.isArray(r.snoozeOptionsMin) ? r.snoozeOptionsMin.filter(positive) : [];
  return {
    pomodoroMin: num(r.pomodoroMin, d.pomodoroMin),
    shortBreakMin: num(r.shortBreakMin, d.shortBreakMin),
    longBreakMin: num(r.longBreakMin, d.longBreakMin),
    longBreakEvery: positive(r.longBreakEvery) ? Math.round(r.longBreakEvery) : d.longBreakEvery,
    signalIntervalMin: num(r.signalIntervalMin, d.signalIntervalMin),
    snoozeOptionsMin: snoozes.length ? snoozes : [...d.snoozeOptionsMin],
    signalSound: sound(r.signalSound, d.signalSound),
    returnSound: sound(r.returnSound, d.returnSound),
    notifications: typeof r.notifications === 'boolean' ? r.notifications : d.notifications,
  };
}

/** Accepts a stored timer only if it has every field of the current shape and a known phase. */
function readTimer(raw: unknown): TimerState {
  const fresh = initialState();
  if (!isRecord(raw) || !PHASES.includes(raw.phase as Phase)) return fresh;
  const complete = Object.keys(fresh).every(k => k in raw);
  return complete ? (raw as unknown as TimerState) : fresh;
}

export function load(store: KeyValueStore): { settings: Settings; timer: TimerState } {
  try {
    const parsed: unknown = JSON.parse(store.getItem(STORAGE_KEY) ?? 'null');
    if (!isRecord(parsed) || parsed.version !== VERSION) throw new Error('no usable data');
    return { settings: readSettings(parsed.settings), timer: readTimer(parsed.timer) };
  } catch {
    return { settings: DEFAULT_SETTINGS, timer: initialState() };
  }
}

export function save(store: KeyValueStore, settings: Settings, timer: TimerState): void {
  const data: Persisted = { version: VERSION, settings, timer };
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable: the app keeps working for this session.
  }
}
