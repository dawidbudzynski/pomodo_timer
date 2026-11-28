import { describe, expect, it } from 'vitest';
import { type KeyValueStore, STORAGE_KEY, load, save } from './storage';
import { DEFAULT_SETTINGS } from '../domain/settings';
import { dispatch, initialState, tick } from '../domain/timer';

const MIN = 60_000;

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
}

const throwingStore: KeyValueStore = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceeded'); },
};

describe('storage', () => {
  it('falls back to defaults when nothing is stored', () => {
    expect(load(memoryStore())).toEqual({ settings: DEFAULT_SETTINGS, timer: initialState() });
  });

  it('round-trips settings and timer state', () => {
    const store = memoryStore();
    const settings = { ...DEFAULT_SETTINGS, pomodoroMin: 50, signalSound: 'bowl' as const };
    const { state: timer } = dispatch(initialState(), { type: 'start' }, 1_000, settings);
    save(store, settings, timer);
    expect(load(store)).toEqual({ settings, timer });
  });

  it('restores a timer whose Pomodoro ended while the tab was closed into a Break Prompt with Break Debt', () => {
    const store = memoryStore();
    const { state } = dispatch(initialState(), { type: 'start' }, 0, DEFAULT_SETTINGS);
    save(store, DEFAULT_SETTINGS, state);

    const restored = load(store);
    const reopenedAt = 25 * MIN + 7 * MIN;
    const { state: after, effects } = tick(restored.timer, reopenedAt, restored.settings);
    expect(after.phase).toBe('breakPrompt');
    expect(after.pomodoroEndedAt).toBe(25 * MIN);
    expect(effects).toHaveLength(1);
  });

  it('ignores corrupt or foreign data', () => {
    for (const raw of ['not json', '{"version":99}', '{"version":1,"timer":{"phase":"party"}}', 'null']) {
      expect(load(memoryStore({ [STORAGE_KEY]: raw }))).toEqual({ settings: DEFAULT_SETTINGS, timer: initialState() });
    }
  });

  it('repairs invalid settings field by field', () => {
    const raw = JSON.stringify({
      version: 1,
      settings: { pomodoroMin: -5, shortBreakMin: 'x', longBreakEvery: 3, snoozeOptionsMin: [0, 3, 'a'], signalSound: 'airhorn' },
      timer: initialState(),
    });
    const { settings } = load(memoryStore({ [STORAGE_KEY]: raw }));
    expect(settings).toEqual({ ...DEFAULT_SETTINGS, longBreakEvery: 3, snoozeOptionsMin: [3] });
  });

  it('survives storage that throws (private mode, blocked site data)', () => {
    expect(load(throwingStore).timer).toEqual(initialState());
    expect(() => save(throwingStore, DEFAULT_SETTINGS, initialState())).not.toThrow();
  });
});
