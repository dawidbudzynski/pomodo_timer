export type SoundId = 'bell' | 'bowl' | 'marimba' | 'crystal' | 'kalimba' | 'gong';

export interface Settings {
  pomodoroMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  /** A Long Break follows every N-th completed Pomodoro. */
  longBreakEvery: number;
  /** How often an unanswered Break Prompt repeats its Signal. */
  signalIntervalMin: number;
  snoozeOptionsMin: number[];
  signalSound: SoundId;
  returnSound: SoundId;
  notifications: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  pomodoroMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakEvery: 4,
  signalIntervalMin: 2,
  snoozeOptionsMin: [1, 2, 5, 10],
  signalSound: 'bell',
  returnSound: 'marimba',
  notifications: false,
};
