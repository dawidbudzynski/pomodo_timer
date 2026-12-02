/** Wires the pure timer to the browser: clock loop, storage, sound, notifications and the UI. */
import { type Action, type Effect, type Result, type TimerState, dispatch, newSession, spaceAction, tick } from './domain/timer';
import type { Settings } from './domain/settings';
import { type KeyValueStore, load, save } from './adapters/storage';
import { createSoundPlayer } from './adapters/sound';
import { showNotification } from './adapters/notifier';
import { createTabIndicator } from './adapters/tab';
import { createTheme } from './adapters/theme';
import { mountMainView } from './ui/mainView';
import { mountPromptOverlay } from './ui/promptOverlay';
import { mountSettingsPanel } from './ui/settingsPanel';
import { buildScreen } from './ui/viewModel';
import { t } from './i18n/pl';

const RETURN_VOLUME = 0.55;
const PREVIEW_VOLUME = 0.7;
const TICK_MS = 250;
const INTERACTIVE = 'button, a[href], input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';

function browserStore(): KeyValueStore {
  try {
    return window.localStorage;
  } catch {
    const mem = new Map<string, string>();
    return { getItem: k => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) };
  }
}

export function startApp(root: HTMLElement) {
  const store = browserStore();
  const saved = load(store);
  let settings = saved.settings;
  // Opening the tab starts the cycle over; only settings and today's count are kept.
  let timer = newSession(saved.timer);
  const sound = createSoundPlayer();
  const tab = createTabIndicator(document.querySelector<HTMLLinkElement>('#favicon'));

  const main = mountMainView(root, {
    onAction: type => act({ type } as Action),
    onOpenSettings: () => settingsPanel.open(),
    onToggleTheme: () => theme.toggle(),
  });
  const theme = createTheme(
    {
      root: document.documentElement,
      store,
      media: window.matchMedia?.('(prefers-color-scheme: dark)') ?? null,
      themeColor: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'),
    },
    next => main.setTheme(next),
  );
  const prompt = mountPromptOverlay(document.body, { onAction: act }, root);
  const settingsPanel = mountSettingsPanel(document.body, {
    getSettings: () => settings,
    onChange: next => {
      settings = next;
      persist();
      render();
    },
    onResetSeries: () => act({ type: 'resetSeries' }),
    onPreview: (id, kind) => sound.play(id, kind === 'signal' ? PREVIEW_VOLUME : RETURN_VOLUME),
  });

  function persist() {
    save(store, settings, timer);
  }

  function runEffects(effects: Effect[]) {
    for (const e of effects) {
      if (e.type === 'signal') {
        sound.play(settings.signalSound, e.volume);
        if (settings.notifications) showNotification(t.notification.title, t.notification.body);
      } else {
        sound.play(settings.returnSound, RETURN_VOLUME);
        if (settings.notifications) showNotification(t.notification.returnTitle, t.notification.body);
      }
    }
  }

  function apply(r: Result) {
    const changed = r.state !== timer;
    timer = r.state;
    runEffects(r.effects);
    if (changed) persist();
    render();
  }

  function act(action: Action) {
    sound.unlock();
    apply(dispatch(timer, action, Date.now(), settings));
  }

  let accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#94a3b8';
  function render() {
    const now = Date.now();
    const screen = buildScreen(timer, settings, now);
    if (document.body.dataset.phase !== timer.phase) {
      document.body.dataset.phase = timer.phase;
      accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || accent;
    }
    tab.update(screen.title, accent, screen.main.progress);
    // Always update the DOM, even in a hidden tab: a pinned tab restored in the
    // background must be ready when shown, and text updates without paint are cheap.
    main.update(screen.main);
    prompt.update(screen.prompt);
  }

  // Any interaction unlocks audio (Firefox autoplay policy); there is no on-screen reminder.
  document.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
  document.addEventListener('keydown', () => sound.unlock(), { capture: true });
  // Space starts, pauses and resumes. Modified presses belong to the system (layout switch, window menu),
  // and a focused control keeps its native Space behaviour for keyboard users.
  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest(INTERACTIVE))) return;
    const action = spaceAction(timer);
    if (!action) return;
    event.preventDefault();
    act({ type: action });
  });
  document.addEventListener('visibilitychange', () => apply(tick(timer, Date.now(), settings)));

  // Deadlines are wall-clock based, so a throttled interval only delays when we notice them.
  apply(tick(timer, Date.now(), settings));
  setInterval(() => apply(tick(timer, Date.now(), settings)), TICK_MS);

  return {
    get state(): { timer: TimerState; settings: Settings } {
      return { timer, settings };
    },
  };
}
