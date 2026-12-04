/** Pure mapping from timer state to what the screen and the tab show. */
import type { Settings } from '../domain/settings';
import { type TimerState, allowedActions, breakDebt, isWaitingToStart, progress, remaining, todayCount } from '../domain/timer';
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

/**
 * The side card: when the current phase ends on the wall clock. Before a phase starts it
 * tells when it would end if started now, instead of repeating the length the timer already shows.
 */
function buildInsight(s: TimerState, st: Settings, now: number, debt: string): Insight {
  const i = t.insight;
  const endIfStartedNow = formatClock(now + st.pomodoroMin * MIN);
  switch (s.phase) {
    case 'idle':
      return { label: i.startNowLabel, value: endIfStartedNow, note: '' };
    case 'returnPrompt':
      return { label: i.startNowLabel, value: endIfStartedNow, note: i.returnNote };
    case 'breakPrompt':
      return { label: i.promptLabel, value: debt, note: '' };
    case 'snoozed':
    case 'returnSnoozed':
      return { label: i.snoozedLabel, value: formatClock(s.snoozeEndsAt ?? now), note: '' };
    default:
      if (isWaitingToStart(s)) return { label: i.breakNowLabel, value: formatClock(now + (s.durationMs ?? 0)), note: '' };
      if (s.paused) return { label: i.pausedLabel, value: i.pausedValue, note: i.pausedNote };
      if (s.phase === 'pomodoro') return { label: i.pomodoroLabel, value: formatClock(s.endsAt ?? now), note: i.pomodoroNote };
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
      sub = '';
      break;
    case 'returnPrompt':
      time = formatCountdown(st.pomodoroMin * MIN);
      sub = t.sub.ready;
      break;
    case 'breakPrompt':
      time = debt;
      sub = '';
      break;
    case 'snoozed':
    case 'returnSnoozed':
      time = formatCountdown(left);
      sub = '';
      break;
    case 'pomodoro':
      time = formatCountdown(left);
      sub = s.paused ? t.sub.paused : t.sub.next(nextBreak);
      break;
    default:
      time = formatCountdown(left);
      sub = isWaitingToStart(s) ? '' : s.paused ? t.sub.paused : t.sub.rest;
  }

  const prompt: PromptModel =
    s.phase === 'breakPrompt'
      ? {
          kind: 'break',
          pendingBreak: s.pendingBreak ?? 'shortBreak',
          breakMin: s.pendingBreak === 'longBreak' ? st.longBreakMin : st.shortBreakMin,
          snoozeOptionsMin: st.snoozeOptionsMin,
        }
      : s.phase === 'returnPrompt'
        ? { kind: 'return', pomodoroMin: st.pomodoroMin, snoozeOptionsMin: st.snoozeOptionsMin }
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
      insight: buildInsight(s, st, now, debt),
      time,
      sub,
      progress: progress(s, now),
      seriesCount: s.seriesCount,
      longBreakEvery: st.longBreakEvery,
      today: todayCount(s, now),
      actions: allowedActions(s).filter(a => a !== 'snooze'),
    },
    prompt,
    title,
  };
}
