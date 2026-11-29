import { describe, expect, it } from 'vitest';
import { formatClock, formatCountdown, formatElapsed, parseMinutesList } from './format';

describe('formatCountdown', () => {
  it('rounds up and pads', () => {
    expect(formatCountdown(25 * 60_000)).toBe('25:00');
    expect(formatCountdown(59_001)).toBe('01:00');
    expect(formatCountdown(1)).toBe('00:01');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(-500)).toBe('00:00');
  });
  it('shows hours when needed', () => expect(formatCountdown(90 * 60_000)).toBe('1:30:00'));
  it('shows a placeholder for no value', () => expect(formatCountdown(null)).toBe('--:--'));
});

describe('formatElapsed', () => {
  it('rounds down', () => {
    expect(formatElapsed(7 * 60_000 + 12_900)).toBe('07:12');
    expect(formatElapsed(999)).toBe('00:00');
  });
});

describe('parseMinutesList', () => {
  it('accepts commas, spaces and decimal commas, sorted and unique', () => {
    expect(parseMinutesList('10, 1 2;5 1')).toEqual([1, 2, 5, 10]);
  });
  it('rejects empty or non-positive entries', () => {
    expect(parseMinutesList('')).toBeNull();
    expect(parseMinutesList('1, 0')).toBeNull();
    expect(parseMinutesList('1, abc')).toBeNull();
  });
});

describe('formatClock', () => {
  it('shows local hours and minutes with leading zeros', () => {
    expect(formatClock(new Date(2026, 10, 29, 9, 5, 59).getTime())).toBe('09:05');
    expect(formatClock(new Date(2026, 10, 29, 14, 40).getTime())).toBe('14:40');
  });
});
