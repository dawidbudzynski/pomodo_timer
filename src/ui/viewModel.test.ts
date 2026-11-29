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
    expect(buildScreen(initialState(), st, 0).main.insight).toMatchObject({ label: 'Gotowy', value: '25 min' });
    expect(buildScreen(started, st, MIN).main.insight).toMatchObject({ label: 'Przerwa o', value: formatClock(25 * MIN) });
    const paused = dispatch(started, { type: 'pause' }, MIN, st).state;
    expect(buildScreen(paused, st, 2 * MIN).main.insight.label).toBe('Wstrzymano');
  });

  it('a paused Pomodoro marks the tab title and keeps the pause hint', () => {
    const paused = dispatch(started, { type: 'pause' }, 10 * MIN, st).state;
    const m = buildScreen(paused, st, 12 * MIN);
    expect(m.main.sub).toBe('Wstrzymano');
    expect(m.title).toBe('⏸ 15:00 • Pomodoro');
    expect(m.main.showPauseHint).toBe(true);
  });

  it('shows the pause hint only when the phase can be paused', () => {
    expect(buildScreen(started, st, MIN).main.showPauseHint).toBe(true);
    expect(buildScreen(initialState(), st, 0).main.showPauseHint).toBe(false);
    const prompt = tick(started, 25 * MIN, st).state;
    expect(buildScreen(prompt, st, 25 * MIN).main.showPauseHint).toBe(false);
    const snoozed = dispatch(prompt, { type: 'snooze', minutes: 5 }, 25 * MIN, st).state;
    expect(buildScreen(snoozed, st, 26 * MIN).main.showPauseHint).toBe(false);
  });

  it('a Break stopped by Reset offers Start and no pause hint', () => {
    const prompt = tick(started, 25 * MIN, st).state;
    const brk = dispatch(prompt, { type: 'startBreak' }, 25 * MIN, st).state;
    const reset = dispatch(brk, { type: 'reset' }, 27 * MIN, st).state;
    const m = buildScreen(reset, st, 40 * MIN);
    expect(m.main.time).toBe('05:00');
    expect(m.main.sub).toBe('Kliknij Start, aby zacząć');
    expect(m.main.actions).toEqual(['start', 'endNow']);
    expect(m.main.showPauseHint).toBe(false);
  });

  it('a Break Prompt shows Break Debt, the Snooze options, and an alternating tab title', () => {
    const s = tick(started, 25 * MIN + 72_000, st).state;
    const a = buildScreen(s, st, 25 * MIN + 72_000);
    expect(a.prompt).toMatchObject({ kind: 'break', pendingBreak: 'shortBreak', breakMin: 5, debt: '01:12', snoozeOptionsMin: [1, 2, 5, 10] });
    const b = buildScreen(s, st, 25 * MIN + 73_000);
    expect([a.title, b.title]).toEqual(['01:12 • przerwa czeka', '⏰ Przerwa!']);
  });

  it('a Snooze counts down the Snooze and keeps Break Debt visible, without the overlay', () => {
    const prompt = tick(started, 25 * MIN, st).state;
    const snoozed = dispatch(prompt, { type: 'snooze', minutes: 5 }, 26 * MIN, st).state;
    const m = buildScreen(snoozed, st, 27 * MIN);
    expect(m.prompt.kind).toBe('none');
    expect(m.main.time).toBe('04:00');
    expect(m.main.sub).toBe('Przerwa czeka od 02:00');
    expect(m.main.actions).toEqual(['startBreak', 'skip']);
  });
});
