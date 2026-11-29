/** Pure mapping from timer state to what the screen and the tab show. */
import type { Settings } from '../domain/settings';
import { type BreakKind, type TimerState, allowedActions, breakDebt, isWaitingToStart, pauseToggle, progress, remaining, todayCount } from '../domain/timer';
import { t } from '../i18n/pl';
import { formatClock, formatCountdown, formatElapsed } from './format';
import type { Insight, MainViewModel } from './mainView';
import type { PromptModel } from './promptOverlay';

export interface ScreenModel {
  main: MainViewModel;
  prompt: PromptModel;
  title: string;
}

const MIN = 60_000;
const DATE_FORMAT = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The side card: when the current phase ends on the wall clock, or what to do next. */
function buildInsight(s: TimerState, st: Settings, now: number, debt: string, nextBreak: BreakKind): Insight {
  const i = t.insight;
  switch (s.phase) {
    case 'idle':
      return { label: i.idleLabel, value: i.minutes(st.pomodoroMin), note: i.idleNote };
    case 'returnPrompt':
      return { label: i.returnLabel, value: i.minutes(st.pomodoroMin), note: i.returnNote };
    case 'breakPrompt':
      return { label: i.promptLabel, value: debt, note: i.promptNote };
    case 'snoozed':
      return { label: i.snoozedLabel, value: formatClock(s.snoozeEndsAt ?? now), note: i.snoozedNote(debt) };
    default:
      if (isWaitingToStart(s)) return { label: i.waitingLabel, value: i.minutes(Math.round((s.durationMs ?? 0) / MIN)), note: i.waitingNote };
      if (s.paused) return { label: i.pausedLabel, value: i.pausedValue, note: i.pausedNote };
      if (s.phase === 'pomodoro') return { label: i.pomodoroLabel, value: formatClock(s.endsAt ?? now), note: i.pomodoroNote(nextBreak) };
      return { label: i.breakLabel, value: formatClock(s.endsAt ?? now), note: i.breakNote };
  }
}

export function buildScreen(s: TimerState, st: Settings, now: number): ScreenModel {
  const debt = formatElapsed(breakDebt(s, now));
  const left = remaining(s, now);
  const nextBreak = s.seriesCount + 1 >= st.longBreakEvery ? 'longBreak' : 'shortBreak';

  let time: string;
  let sub: string;
  switch (s.phase) {
    case 'idle':
      time = formatCountdown(st.pomodoroMin * MIN);
      sub = t.sub.idle;
      break;
    case 'returnPrompt':
      time = formatCountdown(st.pomodoroMin * MIN);
      sub = t.sub.ready;
      break;
    case 'breakPrompt':
      time = debt;
      sub = t.sub.breakWaiting(debt);
      break;
    case 'snoozed':
      time = formatCountdown(left);
      sub = t.sub.breakWaiting(debt);
      break;
    case 'pomodoro':
      time = formatCountdown(left);
      sub = s.paused ? t.sub.paused : t.sub.next(nextBreak);
      break;
    default:
      time = formatCountdown(left);
      sub = isWaitingToStart(s) ? t.sub.idle : s.paused ? t.sub.paused : t.sub.rest;
  }

  const prompt: PromptModel =
    s.phase === 'breakPrompt'
      ? {
          kind: 'break',
          pendingBreak: s.pendingBreak ?? 'shortBreak',
          breakMin: s.pendingBreak === 'longBreak' ? st.longBreakMin : st.shortBreakMin,
          debt,
          missed: s.missed,
          snoozeCount: s.snoozeCount,
          snoozeOptionsMin: st.snoozeOptionsMin,
        }
      : s.phase === 'returnPrompt'
        ? { kind: 'return', pomodoroMin: st.pomodoroMin }
        : { kind: 'none' };

  // During a Break Prompt the title alternates every second so it catches the eye in the tab bar.
  const title =
    s.phase === 'idle'
      ? t.title.idle
      : s.phase === 'breakPrompt'
        ? Math.floor(now / 1000) % 2
          ? t.title.breakAlert
          : t.title.breakWaiting(debt)
        : s.paused
          ? t.title.paused(time, t.phase[s.phase])
          : t.title.running(time, t.phase[s.phase]);

  return {
    main: {
      phase: s.phase,
      date: capitalize(DATE_FORMAT.format(now)),
      insight: buildInsight(s, st, now, debt, nextBreak),
      time,
      sub,
      progress: progress(s, now),
      seriesCount: s.seriesCount,
      longBreakEvery: st.longBreakEvery,
      today: todayCount(s, now),
      actions: allowedActions(s).filter(a => a !== 'snooze'),
      showPauseHint: pauseToggle(s) !== null,
    },
    prompt,
    title,
  };
}
