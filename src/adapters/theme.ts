/**
 * Light / dark theme. Until the user picks one, the theme follows the system and keeps
 * following it live; a pick is remembered. The inline script in index.html applies the
 * same choice before first paint (keep THEME_KEY and the colours in sync with it).
 */
import type { KeyValueStore } from './storage';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'pomodoro-theme';
/** Browser UI colour per theme: the page background on small screens. */
export const THEME_COLOR: Record<Theme, string> = { light: '#f2f2f4', dark: '#141417' };

export interface ThemeEnv {
  root: HTMLElement;
  store: KeyValueStore;
  /** `(prefers-color-scheme: dark)`; null where matchMedia is unavailable. */
  media: MediaQueryList | null;
  themeColor: HTMLMetaElement | null;
}

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';

export function createTheme(env: ThemeEnv, onChange: (theme: Theme) => void = () => {}) {
  const read = (): Theme | null => {
    try {
      const v = env.store.getItem(THEME_KEY);
      return isTheme(v) ? v : null;
    } catch {
      return null;
    }
  };
  const system = (): Theme => (env.media?.matches ? 'dark' : 'light');
  let picked = read();

  const current = (): Theme => picked ?? system();
  const apply = () => {
    const theme = current();
    env.root.dataset.theme = theme;
    env.themeColor?.setAttribute('content', THEME_COLOR[theme]);
    onChange(theme);
  };

  env.media?.addEventListener('change', () => {
    if (!picked) apply();
  });
  apply();

  return {
    current,
    toggle() {
      picked = current() === 'dark' ? 'light' : 'dark';
      try {
        env.store.setItem(THEME_KEY, picked);
      } catch {
        // Blocked storage: the pick lasts for this tab only.
      }
      apply();
    },
  };
}
