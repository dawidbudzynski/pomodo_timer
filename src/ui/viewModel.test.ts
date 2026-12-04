import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../domain/settings';
import { dispatch, initialState, tick } from '../domain/timer';
import { buildScreen } from './viewModel';
import { formatClock } from './format';

const MIN = 60_000;
const st = DEFAULT_SETTINGS;
const started = dispatch(initialState(), { type: 'start' }, 0, st).state;

describe('buildScreen', () => {
  it('idle shows the full Pomodoro length and only Start', () => {
    const m = buildScreen(initialState(), st, 0);
    expect(m.main.time).toBe('25:00');
    expect(m.main.actions).toEqual(['start']);
    expect(m.main.sub).toBe('');
    expect(m.prompt.kind).toBe('none');
    expect(m.title).toBe('Pomodoro');
  });

  it('a running Pomodoro shows the countdown in the tab title and the next Break', () => {
    const m = buildScreen(started, st, 10 * MIN);
    expect(m.main.time).toBe('15:00');
    expect(m.main.sub).toBe('Następnie: krótka przerwa');
    expect(m.title).toBe('15:00 • Pomodoro');
  });

  it('the side card tells when the running phase ends on the wall clock', () => {
    expect(buildScreen(initialState(), st, 3 * MIN).main.insight).toMatchObject({ label: 'Start teraz → koniec o', value: formatClock(28 * MIN) });
    expect(buildScreen(started, st, MIN).main.insight).toMatchObject({ label: 'Przerwa o', value: formatClock(25 * MIN) });
    const paused = dispatch(started, { type: 'pause' }, MIN, st).state;
    expect(buildScreen(paused, st, 2 * MIN).main.insight.label).toBe('Wstrzymano');
  });

  it('a paused Pomodoro marks the tab title', () => {
    const paused = dispatch(started, { type: 'pause' }, 10 * MIN, st).state;
    const m = buildScreen(paused, st, 12 * MIN);
    expect(m.main.sub).toBe('Wstrzymano');
    expect(m.title).toBe('⏸ 15:00 • Pomodoro');
  });

  it('a Break stopped by Reset offers Start', () => {
    const prompt = tick(started, 25 * MIN, st).state;
    const brk = dispatch(prompt, { type: 'startBreak' }, 25 * MIN, st).state;
    const reset = dispatch(brk, { type: 'reset' }, 27 * MIN, st).state;
    const m = buildScreen(reset, st, 40 * MIN);
    expect(m.main.time).toBe('05:00');
    expect(m.main.sub).toBe('');
    expect(m.main.actions).toEqual(['start', 'endNow']);
  });

  it('a Break Prompt shows the Snooze options and an alternating tab title', () => {
    const s = tick(started, 25 * MIN + 72_000, st).state;
    const a = buildScreen(s, st, 25 * MIN + 72_000);
    expect(a.prompt).toMatchObject({ kind: 'break', pendingBreak: 'shortBreak', breakMin: 5, snoozeOptionsMin: [1, 2, 5, 10] });
    const b = buildScreen(s, st, 25 * MIN + 73_000);
    expect([a.title, b.title]).toEqual(['01:12 • Przerwa', '⏰ Przerwa!']);
  });

  it('a Snooze counts down the Snooze without the overlay or a status line', () => {
    const prompt = tick(started, 25 * MIN, st).state;
    const snoozed = dispatch(prompt, { type: 'snooze', minutes: 5 }, 26 * MIN, st).state;
    const m = buildScreen(snoozed, st, 27 * MIN);
    expect(m.prompt.kind).toBe('none');
    expect(m.main.time).toBe('04:00');
    expect(m.main.sub).toBe('');
    expect(m.main.actions).toEqual(['startBreak', 'skip']);
  });

  it('a Return Prompt offers the Snooze options; a Snoozed return counts down and offers Start', () => {
    const prompt = tick(started, 25 * MIN, st).state;
    const ret = dispatch(dispatch(prompt, { type: 'startBreak' }, 25 * MIN, st).state, { type: 'endNow' }, 26 * MIN, st).state;
    expect(buildScreen(ret, st, 26 * MIN).prompt).toEqual({ kind: 'return', pomodoroMin: 25, snoozeOptionsMin: [1, 2, 5, 10] });
    const snoozed = dispatch(ret, { type: 'snooze', minutes: 5 }, 26 * MIN, st).state;
    const m = buildScreen(snoozed, st, 28 * MIN);
    expect(m.prompt.kind).toBe('none');
    expect(m.main.time).toBe('03:00');
    expect(m.main.actions).toEqual(['start']);
  });
});
