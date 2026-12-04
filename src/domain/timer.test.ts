import { describe, expect, it } from 'vitest';
import {
  type Action,
  type Effect,
  type TimerState,
  allowedActions,
  breakDebt,
  dispatch,
  initialState,
  isWaitingToStart,
  newSession,
  progress,
  remaining,
  spaceAction,
  tick,
  todayCount,
} from './timer';
import { type Settings, DEFAULT_SETTINGS } from './settings';

const MIN = 60_000;
const T0 = new Date(2026, 10, 28, 9, 0, 0).getTime();

/** Small driver: keeps state and a clock, records effects of the last step. */
function timer(overrides: Partial<Settings> = {}) {
  const settings: Settings = { ...DEFAULT_SETTINGS, ...overrides };
  let state: TimerState = initialState();
  let now = T0;
  let effects: Effect[] = [];
  const api = {
    settings,
    get state() { return state; },
    get now() { return now; },
    get effects() { return effects; },
    do(action: Action) {
      ({ state, effects } = dispatch(state, action, now, settings));
      return api;
    },
    wait(ms: number) {
      now += ms;
      ({ state, effects } = tick(state, now, settings));
      return api;
    },
    signalVolumes() {
      return effects.filter(e => e.type === 'signal').map(e => (e.type === 'signal' ? e.volume : 0));
    },
  };
  return api;
}

const finishPomodoro = (t: ReturnType<typeof timer>) => t.wait(t.settings.pomodoroMin * MIN);
const runPomodoro = (t: ReturnType<typeof timer>) => t.do({ type: 'start' }).do({ type: 'endNow' });

describe('Pomodoro', () => {
  it('starts from idle and counts down from wall-clock time', () => {
    const t = timer().do({ type: 'start' });
    expect(t.state.phase).toBe('pomodoro');
    t.wait(10 * MIN);
    expect(remaining(t.state, t.now)).toBe(15 * MIN);
    expect(progress(t.state, t.now)).toBeCloseTo(0.4);
  });

  it('shows a Break Prompt with a base-volume Signal when it ends', () => {
    const t = finishPomodoro(timer().do({ type: 'start' }));
    expect(t.state.phase).toBe('breakPrompt');
    expect(t.state.pendingBreak).toBe('shortBreak');
    expect(t.signalVolumes()).toEqual([0.4]);
    expect(todayCount(t.state, t.now)).toBe(1);
  });

  it('counts a Pomodoro ended early with End now as completed', () => {
    const t = timer().do({ type: 'start' }).wait(3 * MIN).do({ type: 'endNow' });
    expect(t.state.phase).toBe('breakPrompt');
    expect(t.state.seriesCount).toBe(1);
    expect(todayCount(t.state, t.now)).toBe(1);
    expect(t.signalVolumes()).toEqual([0.4]);
  });
});

describe('Escalation', () => {
  it('repeats the Signal every Signal interval, louder after each Missed Prompt, capped at 100%', () => {
    const t = finishPomodoro(timer().do({ type: 'start' }));
    const volumes: number[] = [];
    for (let i = 0; i < 6; i++) volumes.push(...t.wait(2 * MIN).signalVolumes());
    expect(volumes).toEqual([0.55, 0.7, 0.85, 1, 1, 1]);
    expect(t.state.missed).toBe(6);
  });

  it('plays nothing between Signals', () => {
    const t = finishPomodoro(timer().do({ type: 'start' }));
    expect(t.wait(MIN).signalVolumes()).toEqual([]);
  });

  it('is reset by a Snooze: the Break Prompt returns at base volume', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).wait(2 * MIN).wait(2 * MIN);
    expect(t.signalVolumes()).toEqual([0.7]);
    t.do({ type: 'snooze', minutes: 5 });
    expect(t.state.phase).toBe('snoozed');
    expect(t.wait(4 * MIN).signalVolumes()).toEqual([]);
    t.wait(MIN);
    expect(t.state.phase).toBe('breakPrompt');
    expect(t.signalVolumes()).toEqual([0.4]);
    expect(t.wait(2 * MIN).signalVolumes()).toEqual([0.55]);
  });

  it('after a long absence emits a single Signal at the level the Missed Prompts reached', () => {
    const t = timer().do({ type: 'start' }).wait(25 * MIN + 30 * MIN);
    expect(t.state.phase).toBe('breakPrompt');
    expect(t.signalVolumes()).toEqual([1]);
    expect(t.state.missed).toBe(15);
    expect(breakDebt(t.state, t.now)).toBe(30 * MIN);
  });
});

describe('Break Debt', () => {
  it('accumulates since the Pomodoro ended, across Missed Prompts and Snoozes', () => {
    const t = finishPomodoro(timer().do({ type: 'start' }));
    t.wait(3 * MIN).do({ type: 'snooze', minutes: 2 }).wait(MIN);
    expect(breakDebt(t.state, t.now)).toBe(4 * MIN);
    expect(remaining(t.state, t.now)).toBe(MIN);
  });

  it('is gone once the Break starts', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).wait(MIN).do({ type: 'startBreak' });
    expect(breakDebt(t.state, t.now)).toBeNull();
  });
});

describe('Breaks', () => {
  it('starts the offered Break from the Break Prompt or during a Snooze', () => {
    const a = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' });
    expect(a.state.phase).toBe('shortBreak');
    expect(remaining(a.state, a.now)).toBe(5 * MIN);

    const b = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'snooze', minutes: 10 }).wait(MIN).do({ type: 'startBreak' });
    expect(b.state.phase).toBe('shortBreak');
  });

  it('shows a Return Prompt with the Return sound when the Break ends', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(5 * MIN);
    expect(t.state.phase).toBe('returnPrompt');
    expect(t.effects).toEqual([expect.objectContaining({ type: 'returnSound' })]);
    t.do({ type: 'start' });
    expect(t.state.phase).toBe('pomodoro');
  });

  it('repeats the Return sound at the Signal interval until the next Pomodoro starts', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(5 * MIN);
    expect(t.wait(MIN).effects).toEqual([]);
    expect(t.wait(MIN).effects).toEqual([{ type: 'returnSound', scheduledAt: t.now }]);
    // After a long gap only one sound plays, and the schedule stays on the interval grid.
    const due = t.now + 6 * MIN;
    expect(t.wait(7 * MIN).effects).toEqual([{ type: 'returnSound', scheduledAt: due }]);
    t.do({ type: 'start' });
    expect(t.wait(2 * MIN).effects).toEqual([]);
  });

  it('the Return Prompt can be Snoozed: it comes back with the Return sound when the Snooze ends', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(5 * MIN);
    expect(allowedActions(t.state)).toEqual(['start', 'snooze']);
    t.do({ type: 'snooze', minutes: 5 });
    expect(t.state.phase).toBe('returnSnoozed');
    expect(allowedActions(t.state)).toEqual(['start']);
    expect(spaceAction(t.state)).toBe('start');
    t.wait(2 * MIN);
    expect(t.effects).toEqual([]);
    expect(remaining(t.state, t.now)).toBe(3 * MIN);
    expect(progress(t.state, t.now)).toBeCloseTo(0.4);
    t.wait(3 * MIN);
    expect(t.state.phase).toBe('returnPrompt');
    expect(t.effects).toEqual([{ type: 'returnSound', scheduledAt: t.now }]);
    expect(t.wait(2 * MIN).effects).toEqual([{ type: 'returnSound', scheduledAt: t.now }]);
  });

  it('starts the next Pomodoro during a Snoozed return', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).do({ type: 'endNow' });
    t.do({ type: 'snooze', minutes: 10 }).wait(MIN).do({ type: 'start' });
    expect(t.state.phase).toBe('pomodoro');
    expect(remaining(t.state, t.now)).toBe(25 * MIN);
    expect(t.wait(10 * MIN).effects).toEqual([]);
  });

  it('a Break ended early still reminds about the next Pomodoro', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(MIN).do({ type: 'endNow' });
    expect(t.wait(2 * MIN).effects).toEqual([expect.objectContaining({ type: 'returnSound' })]);
  });

  it('ends a Break early without sound and counts it as a normal Break', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(MIN).do({ type: 'endNow' });
    expect(t.state.phase).toBe('returnPrompt');
    expect(t.effects).toEqual([]);
    expect(t.state.seriesCount).toBe(1);
  });

  it('Skip gives up the Break and starts the next Pomodoro', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'skip' });
    expect(t.state.phase).toBe('pomodoro');
    expect(remaining(t.state, t.now)).toBe(25 * MIN);
  });
});

describe('Series', () => {

  it('offers a Long Break after the configured number of Pomodoros', () => {
    const t = timer({ longBreakEvery: 2 });
    runPomodoro(t).do({ type: 'startBreak' }).do({ type: 'endNow' });
    runPomodoro(t);
    expect(t.state.pendingBreak).toBe('longBreak');
    t.do({ type: 'startBreak' });
    expect(t.state.phase).toBe('longBreak');
    expect(remaining(t.state, t.now)).toBe(15 * MIN);
    expect(t.state.seriesCount).toBe(0);
  });

  it('does not carry a Skipped Short Break over: the count keeps going', () => {
    const t = timer({ longBreakEvery: 3 });
    runPomodoro(t).do({ type: 'skip' });
    expect(t.state.seriesCount).toBe(1);
    t.do({ type: 'endNow' });
    expect(t.state.seriesCount).toBe(2);
    expect(t.state.pendingBreak).toBe('shortBreak');
  });

  it('does not carry a Skipped Long Break over: a new Series starts', () => {
    const t = timer({ longBreakEvery: 2 });
    runPomodoro(t).do({ type: 'skip' }).do({ type: 'endNow' });
    expect(t.state.pendingBreak).toBe('longBreak');
    t.do({ type: 'skip' });
    expect(t.state.seriesCount).toBe(0);
    t.do({ type: 'endNow' });
    expect(t.state.pendingBreak).toBe('shortBreak');
  });

  it('can be reset by hand', () => {
    const t = runPomodoro(timer()).do({ type: 'startBreak' }).do({ type: 'resetSeries' });
    expect(t.state.seriesCount).toBe(0);
  });
});

describe('Pause, Reset and allowed actions', () => {
  it('Space starts a waiting phase and pauses / resumes a running one, but never answers a Break Prompt', () => {
    const t = timer();
    expect(spaceAction(t.state)).toBe('start');
    t.do({ type: 'start' });
    expect(spaceAction(t.state)).toBe('pause');
    t.wait(MIN).do({ type: 'pause' });
    expect(spaceAction(t.state)).toBe('resume');
    t.do({ type: 'endNow' });
    expect(spaceAction(t.state)).toBeNull();
  });

  it('freezes a Pomodoro while paused and resumes from where it stopped', () => {
    const t = timer().do({ type: 'start' }).wait(5 * MIN).do({ type: 'pause' }).wait(60 * MIN);
    expect(t.state.phase).toBe('pomodoro');
    expect(remaining(t.state, t.now)).toBe(20 * MIN);
    t.do({ type: 'resume' }).wait(20 * MIN);
    expect(t.state.phase).toBe('breakPrompt');
  });

  it('can pause a Break too', () => {
    const t = finishPomodoro(timer().do({ type: 'start' })).do({ type: 'startBreak' }).wait(MIN).do({ type: 'pause' }).wait(30 * MIN);
    expect(t.state.phase).toBe('shortBreak');
    expect(remaining(t.state, t.now)).toBe(4 * MIN);
  });

  it('Reset in a Pomodoro goes back to idle and waits for Start, keeping the Series', () => {
    const t = runPomodoro(timer()).do({ type: 'skip' }).wait(10 * MIN).do({ type: 'reset' }).wait(60 * MIN);
    expect(t.state.phase).toBe('idle');
    expect(t.state.seriesCount).toBe(1);
    expect(allowedActions(t.state)).toEqual(['start']);
    const paused = timer().do({ type: 'start' }).wait(10 * MIN).do({ type: 'pause' }).do({ type: 'reset' });
    expect(paused.state.phase).toBe('idle');
  });

  it('Reset in a Break stops it at full length until Start', () => {
    const t = runPomodoro(timer()).do({ type: 'startBreak' }).wait(2 * MIN).do({ type: 'reset' }).wait(30 * MIN);
    expect(t.state.phase).toBe('shortBreak');
    expect(remaining(t.state, t.now)).toBe(5 * MIN);
    expect(isWaitingToStart(t.state)).toBe(true);
    expect(allowedActions(t.state)).toEqual(['start', 'endNow']);
    t.do({ type: 'start' }).wait(5 * MIN);
    expect(t.state.phase).toBe('returnPrompt');
  });

  it('a new session starts from scratch but keeps today count', () => {
    const t = runPomodoro(timer()).do({ type: 'startBreak' }).wait(MIN);
    const s = newSession(t.state);
    expect(s).toEqual({ ...initialState(), todayCount: 1, todayKey: t.state.todayKey });
  });

  it('ignores actions that are not allowed in the current state', () => {
    const t = timer().do({ type: 'start' });
    const before = t.state;
    t.do({ type: 'snooze', minutes: 5 }).do({ type: 'startBreak' }).do({ type: 'skip' });
    expect(t.state).toBe(before);
  });

  it('lists the actions the UI should offer', () => {
    const t = timer();
    expect(allowedActions(t.state)).toEqual(['start']);
    t.do({ type: 'start' });
    expect(allowedActions(t.state)).toEqual(['pause', 'endNow', 'reset']);
    t.wait(MIN).do({ type: 'pause' });
    expect(allowedActions(t.state)).toEqual(['resume', 'endNow', 'reset']);
    t.do({ type: 'resume' }).do({ type: 'endNow' });
    expect(allowedActions(t.state)).toEqual(['startBreak', 'snooze', 'skip']);
    t.do({ type: 'snooze', minutes: 1 });
    expect(allowedActions(t.state)).toEqual(['startBreak', 'skip']);
  });
});

describe('Today count', () => {
  it('starts again on a new day', () => {
    const t = finishPomodoro(timer().do({ type: 'start' }));
    expect(todayCount(t.state, t.now)).toBe(1);
    t.do({ type: 'startBreak' }).wait(24 * 60 * MIN);
    expect(todayCount(t.state, t.now)).toBe(0);
    t.do({ type: 'start' }).do({ type: 'endNow' });
    expect(todayCount(t.state, t.now)).toBe(1);
  });
});
