// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { KeyValueStore } from './storage';
import { THEME_COLOR, THEME_KEY, createTheme } from './theme';

function fakeMedia(matches: boolean) {
  let listener: (() => void) | null = null;
  const media = {
    matches,
    addEventListener: (_: string, l: () => void) => void (listener = l),
  } as unknown as MediaQueryList;
  return {
    media,
    set(next: boolean) {
      (media as { matches: boolean }).matches = next;
      listener?.();
    },
  };
}

function setup({ stored = null as string | null, systemDark = false } = {}) {
  const data = new Map<string, string>(stored ? [[THEME_KEY, stored]] : []);
  const store: KeyValueStore = { getItem: k => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  const root = document.createElement('html');
  const themeColor = document.createElement('meta');
  const system = fakeMedia(systemDark);
  const onChange = vi.fn();
  const theme = createTheme({ root, store, media: system.media, themeColor }, onChange);
  return { theme, root, themeColor, data, system, onChange };
}

describe('createTheme', () => {
  it('follows the system until the user picks, and keeps following it live', () => {
    const s = setup({ systemDark: true });
    expect(s.root.dataset.theme).toBe('dark');
    expect(s.themeColor.getAttribute('content')).toBe(THEME_COLOR.dark);
    s.system.set(false);
    expect(s.root.dataset.theme).toBe('light');
    expect(s.onChange).toHaveBeenLastCalledWith('light');
  });

  it('a toggle is remembered and wins over the system', () => {
    const s = setup({ systemDark: false });
    s.theme.toggle();
    expect(s.root.dataset.theme).toBe('dark');
    expect(s.data.get(THEME_KEY)).toBe('dark');
    s.system.set(false);
    expect(s.root.dataset.theme).toBe('dark');
  });

  it('starts from a stored pick and ignores garbage', () => {
    expect(setup({ stored: 'dark' }).root.dataset.theme).toBe('dark');
    expect(setup({ stored: 'purple', systemDark: false }).root.dataset.theme).toBe('light');
  });

  it('still works when storage throws', () => {
    const root = document.createElement('html');
    const broken: KeyValueStore = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    const theme = createTheme({ root, store: broken, media: null, themeColor: null });
    expect(theme.current()).toBe('light');
    theme.toggle();
    expect(root.dataset.theme).toBe('dark');
  });
});
