const pad = (n: number) => String(n).padStart(2, '0');

function clock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Time left, rounded up so the display reaches 00:00 exactly when the phase ends. */
export const formatCountdown = (ms: number | null): string => (ms === null ? '--:--' : clock(Math.max(0, Math.ceil(ms / 1000))));

/** Time elapsed (e.g. Break Debt), rounded down. */
export const formatElapsed = (ms: number | null): string => (ms === null ? '--:--' : clock(Math.max(0, Math.floor(ms / 1000))));

/** "10, 1 2;5" -> [1, 2, 5, 10]; null when any entry is not a positive number. */
export function parseMinutesList(text: string): number[] | null {
  const parts = text.split(/[;,\s]+/).filter(Boolean).map(Number);
  if (!parts.length || parts.some(n => !Number.isFinite(n) || n <= 0)) return null;
  return [...new Set(parts)].sort((a, b) => a - b);
}

/** Local wall-clock time of day, e.g. 14:05 (when a phase ends). */
export function formatClock(at: number): string {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
