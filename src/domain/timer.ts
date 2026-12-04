/**
 * Pomodoro timer state machine. Pure: no DOM, no timers, no Date.now().
 * Every function takes the current wall-clock time as `now` (ms since epoch),
 * so background-tab throttling and closed tabs only delay *when* we look,
 * never *what* we compute. Vocabulary: see GLOSSARY.md.
 */
import type { Settings } from './settings';

const MIN = 60_000;

/** Escalation curve: volume of each successive Signal; stays at the last step. */
export const SIGNAL_VOLUMES = [0.4, 0.55, 0.7, 0.85, 1] as const;

export type BreakKind = 'shortBreak' | 'longBreak';
export type Phase = 'idle' | 'pomodoro' | BreakKind | 'breakPrompt' | 'snoozed' | 'returnPrompt' | 'returnSnoozed';

export interface TimerState {
  phase: Phase;
  paused: boolean;
  /** Deadline of the running Pomodoro or Break. */
  endsAt: number | null;
  /** Time left in a paused Pomodoro or Break. */
  remainingMs: number | null;
  /** Full length of the current Pomodoro or Break. */
  durationMs: number | null;
  /** The Break offered by the Break Prompt. */
  pendingBreak: BreakKind | null;
  /** Completed Pomodoros in the current Series. */
  seriesCount: number;
  /** Completed Pomodoros on `todayKey`. */
  todayCount: number;
  todayKey: string | null;
  /** Origin of Break Debt. */
  pomodoroEndedAt: number | null;
  /** Index into SIGNAL_VOLUMES of the latest Signal. */
  signalLevel: number;
  /** Missed Prompts since the Break Prompt (re)appeared. */
  missed: number;
  nextSignalAt: number | null;
  snoozeEndsAt: number | null;
  snoozeMs: number | null;
  snoozeCount: number;
}

export type Action =
  | { type: 'start' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'endNow' }
  | { type: 'reset' }
  | { type: 'startBreak' }
  | { type: 'snooze'; minutes: number }
  | { type: 'skip' }
  | { type: 'resetSeries' };

export type ActionType = Action['type'];

export type Effect =
  | { type: 'signal'; volume: number; level: number; missed: number; scheduledAt: number }
  | { type: 'returnSound'; scheduledAt: number };

export interface Result {
  state: TimerState;
  effects: Effect[];
}

export const initialState = (): TimerState => ({
  phase: 'idle',
  paused: false,
  endsAt: null,
  remainingMs: null,
  durationMs: null,
  pendingBreak: null,
  seriesCount: 0,
  todayCount: 0,
  todayKey: null,
  pomodoroEndedAt: null,
  signalLevel: 0,
  missed: 0,
  nextSignalAt: null,
  snoozeEndsAt: null,
  snoozeMs: null,
  snoozeCount: 0,
});

const isBreak = (p: Phase): p is BreakKind => p === 'shortBreak' || p === 'longBreak';
const isTimed = (p: Phase) => p === 'pomodoro' || isBreak(p);
const isSnoozed = (p: Phase) => p === 'snoozed' || p === 'returnSnoozed';

/** Local calendar day, used to restart the today count. */
const dayKey = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const durationOf = (phase: 'pomodoro' | BreakKind, st: Settings) =>
  ({ pomodoro: st.pomodoroMin, shortBreak: st.shortBreakMin, longBreak: st.longBreakMin })[phase] * MIN;

function startPhase(s: TimerState, phase: 'pomodoro' | BreakKind, at: number, st: Settings): TimerState {
  const durationMs = durationOf(phase, st);
  return {
    ...s,
    phase,
    paused: false,
    endsAt: at + durationMs,
    remainingMs: null,
    durationMs,
    pomodoroEndedAt: null,
    nextSignalAt: null,
    snoozeEndsAt: null,
    snoozeMs: null,
  };
}

function enterBreakPrompt(s: TimerState, at: number, st: Settings, fx: Effect[]): TimerState {
  fx.push({ type: 'signal', volume: SIGNAL_VOLUMES[0], level: 0, missed: 0, scheduledAt: at });
  return {
    ...s,
    phase: 'breakPrompt',
    paused: false,
    endsAt: null,
    signalLevel: 0,
    missed: 0,
    nextSignalAt: at + st.signalIntervalMin * MIN,
    snoozeEndsAt: null,
    snoozeMs: null,
  };
}

function completePomodoro(s: TimerState, at: number, st: Settings, fx: Effect[]): TimerState {
  const seriesCount = s.seriesCount + 1;
  const key = dayKey(at);
  return enterBreakPrompt(
    {
      ...s,
      seriesCount,
      todayCount: (s.todayKey === key ? s.todayCount : 0) + 1,
      todayKey: key,
      pendingBreak: seriesCount >= st.longBreakEvery ? 'longBreak' : 'shortBreak',
      pomodoroEndedAt: at,
      snoozeCount: 0,
    },
    at,
    st,
    fx,
  );
}

/** The Return Prompt repeats its sound at the Signal interval until the next Pomodoro starts; it never escalates. */
function completeBreak(s: TimerState, at: number, st: Settings): TimerState {
  return {
    ...s,
    phase: 'returnPrompt',
    paused: false,
    endsAt: null,
    remainingMs: null,
    durationMs: null,
    nextSignalAt: at + st.signalIntervalMin * MIN,
    snoozeEndsAt: null,
    snoozeMs: null,
  };
}

/** Leaving a Break Prompt for good: a Long Break (taken or Skipped) closes the Series. */
const closeSeriesIfLong = (s: TimerState): TimerState =>
  s.pendingBreak === 'longBreak' ? { ...s, seriesCount: 0 } : s;

/** One automatic transition that is due at `now`, or null. */
function step(s: TimerState, now: number, st: Settings, fx: Effect[]): TimerState | null {
  if (isTimed(s.phase) && !s.paused && s.endsAt !== null && now >= s.endsAt) {
    if (s.phase === 'pomodoro') return completePomodoro(s, s.endsAt, st, fx);
    fx.push({ type: 'returnSound', scheduledAt: s.endsAt });
    return completeBreak(s, s.endsAt, st);
  }
  if (s.phase === 'snoozed' && s.snoozeEndsAt !== null && now >= s.snoozeEndsAt) {
    return enterBreakPrompt(s, s.snoozeEndsAt, st, fx);
  }
  if (s.phase === 'returnSnoozed' && s.snoozeEndsAt !== null && now >= s.snoozeEndsAt) {
    fx.push({ type: 'returnSound', scheduledAt: s.snoozeEndsAt });
    return completeBreak(s, s.snoozeEndsAt, st);
  }
  if (s.phase === 'returnPrompt' && s.nextSignalAt !== null && now >= s.nextSignalAt) {
    const interval = st.signalIntervalMin * MIN;
    let nextSignalAt = s.nextSignalAt;
    let scheduledAt = nextSignalAt;
    while (now >= nextSignalAt) {
      scheduledAt = nextSignalAt;
      nextSignalAt += interval;
    }
    fx.push({ type: 'returnSound', scheduledAt });
    return { ...s, nextSignalAt };
  }
  if (s.phase === 'breakPrompt' && s.nextSignalAt !== null && now >= s.nextSignalAt) {
    const interval = st.signalIntervalMin * MIN;
    let { signalLevel, missed, nextSignalAt } = s;
    let scheduledAt = nextSignalAt;
    while (now >= nextSignalAt) {
      missed++;
      signalLevel = Math.min(signalLevel + 1, SIGNAL_VOLUMES.length - 1);
      scheduledAt = nextSignalAt;
      nextSignalAt += interval;
    }
    fx.push({ type: 'signal', volume: SIGNAL_VOLUMES[signalLevel] ?? 1, level: signalLevel, missed, scheduledAt });
    return { ...s, signalLevel, missed, nextSignalAt };
  }
  return null;
}

/**
 * Advance the timer to `now`. After a long gap (throttled or closed tab) several
 * transitions may be due; only the latest sound is kept so the user hears one Signal.
 */
export function tick(state: TimerState, now: number, st: Settings): Result {
  const fx: Effect[] = [];
  let s = state;
  for (let i = 0, next: TimerState | null; i < 32 && (next = step(s, now, st, fx)); i++) s = next;
  return { state: s, effects: fx.slice(-1) };
}

export function dispatch(s: TimerState, action: Action, now: number, st: Settings): Result {
  const fx: Effect[] = [];
  if (action.type !== 'resetSeries' && !allowedActions(s).includes(action.type)) return { state: s, effects: fx };

  switch (action.type) {
    case 'start':
      // A Break stopped by Reset starts from where it waits; otherwise a new Pomodoro.
      if (isWaitingToStart(s)) return { state: { ...s, paused: false, endsAt: now + (s.remainingMs ?? 0), remainingMs: null }, effects: fx };
      return { state: startPhase(s, 'pomodoro', now, st), effects: fx };
    case 'pause':
      return { state: { ...s, paused: true, remainingMs: (s.endsAt ?? now) - now, endsAt: null }, effects: fx };
    case 'resume':
      return { state: { ...s, paused: false, endsAt: now + (s.remainingMs ?? 0), remainingMs: null }, effects: fx };
    case 'endNow':
      if (s.phase === 'pomodoro') return { state: completePomodoro(s, now, st, fx), effects: fx };
      return { state: completeBreak(s, now, st), effects: fx };
    case 'reset':
      // Reset never starts the clock: a Pomodoro goes back to idle, a Break waits at full length.
      if (s.phase === 'pomodoro')
        return { state: { ...s, phase: 'idle', paused: false, endsAt: null, remainingMs: null, durationMs: null }, effects: fx };
      return { state: { ...s, paused: true, endsAt: null, remainingMs: s.durationMs }, effects: fx };
    case 'startBreak':
      return { state: startPhase(closeSeriesIfLong(s), s.pendingBreak ?? 'shortBreak', now, st), effects: fx };
    case 'snooze': {
      const snoozeMs = action.minutes * MIN;
      // Snoozing the Return Prompt postpones the next Pomodoro; it has no Escalation or Break Debt to touch.
      if (s.phase === 'returnPrompt')
        return { state: { ...s, phase: 'returnSnoozed', snoozeEndsAt: now + snoozeMs, snoozeMs, nextSignalAt: null }, effects: fx };
      return {
        state: {
          ...s,
          phase: 'snoozed',
          snoozeEndsAt: now + snoozeMs,
          snoozeMs,
          snoozeCount: s.snoozeCount + 1,
          signalLevel: 0,
          missed: 0,
          nextSignalAt: null,
        },
        effects: fx,
      };
    }
    case 'skip':
      return { state: startPhase(closeSeriesIfLong(s), 'pomodoro', now, st), effects: fx };
    case 'resetSeries':
      return { state: { ...s, seriesCount: 0 }, effects: fx };
  }
}

/**
 * Timer controls that make sense in the current state, in the order the UI should offer them.
 * `resetSeries` (a setting, allowed in every state) is not listed.
 */
export function allowedActions(s: TimerState): ActionType[] {
  if (isWaitingToStart(s)) return ['start', 'endNow'];
  if (isTimed(s.phase)) return [s.paused ? 'resume' : 'pause', 'endNow', 'reset'];
  switch (s.phase) {
    case 'idle':
    case 'returnSnoozed':
      return ['start'];
    case 'returnPrompt':
      return ['start', 'snooze'];
    case 'breakPrompt':
      return ['startBreak', 'snooze', 'skip'];
    case 'snoozed':
      return ['startBreak', 'skip'];
    default:
      return [];
  }
}

/** A Break stopped by Reset: full length left, the clock not running until Start. */
export function isWaitingToStart(s: TimerState): boolean {
  return isTimed(s.phase) && s.paused && s.remainingMs !== null && s.remainingMs === s.durationMs;
}

/**
 * State for a freshly opened tab: the cycle starts over (idle, new Series),
 * only today's count of completed Pomodoros carries over.
 */
export function newSession(prev: TimerState): TimerState {
  return { ...initialState(), todayCount: prev.todayCount, todayKey: prev.todayKey };
}

/** The pause/resume action available now, or null when the current phase cannot be paused. */
/** What the Space shortcut does: start a waiting phase, or pause / resume a running one. */
export function spaceAction(s: TimerState): 'start' | 'pause' | 'resume' | null {
  return allowedActions(s).find((a): a is 'start' | 'pause' | 'resume' => a === 'start' || a === 'pause' || a === 'resume') ?? null;
}

// ---------- selectors ----------

/** Time left in the running Pomodoro, Break or Snooze. */
export function remaining(s: TimerState, now: number): number | null {
  if (isSnoozed(s.phase)) return s.snoozeEndsAt === null ? null : Math.max(0, s.snoozeEndsAt - now);
  if (!isTimed(s.phase)) return null;
  if (s.paused) return s.remainingMs;
  return s.endsAt === null ? null : Math.max(0, s.endsAt - now);
}

/** 0..1 of the running Pomodoro, Break or Snooze. */
export function progress(s: TimerState, now: number): number {
  const left = remaining(s, now);
  const total = isSnoozed(s.phase) ? s.snoozeMs : s.durationMs;
  if (left === null || !total) return 0;
  return Math.min(1, Math.max(0, 1 - left / total));
}

export function breakDebt(s: TimerState, now: number): number | null {
  if ((s.phase !== 'breakPrompt' && s.phase !== 'snoozed') || s.pomodoroEndedAt === null) return null;
  return now - s.pomodoroEndedAt;
}

export function todayCount(s: TimerState, now: number): number {
  return s.todayKey === dayKey(now) ? s.todayCount : 0;
}
