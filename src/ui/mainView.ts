/** Main view: prototype variant A (centred glass card with a progress ring). */
import type { ActionType, Phase } from '../domain/timer';
import { t } from '../i18n/pl';

export interface MainViewModel {
  phase: Phase;
  time: string;
  sub: string;
  progress: number;
  seriesCount: number;
  longBreakEvery: number;
  today: number;
  actions: ActionType[];
  showPauseHint: boolean;
}

const CONTROLS: ActionType[] = ['start', 'resume', 'pause', 'startBreak', 'endNow', 'reset', 'skip'];
const PRIMARY: ActionType[] = ['start', 'resume', 'startBreak'];
const RING_LENGTH = 2 * Math.PI * 90;

export function mountMainView(root: HTMLElement, handlers: { onAction(a: ActionType): void; onOpenSettings(): void }) {
  root.innerHTML = `
    <main class="main">
      <section class="card glass" aria-live="polite">
        <button class="icon-btn settings-btn" type="button" data-settings aria-label="${t.settingsButton}" title="${t.settingsButton}">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4-2-1.6ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/></svg>
        </button>
        <div class="phase" data-ref="phase"></div>
        <div class="ringbox">
          <svg viewBox="0 0 200 200" class="ring" aria-hidden="true">
            <circle class="track" cx="100" cy="100" r="90" fill="none" stroke-width="8" />
            <circle class="prog" data-ref="ring" cx="100" cy="100" r="90" fill="none" stroke-width="8"
                    stroke-dasharray="${RING_LENGTH}" stroke-dashoffset="${RING_LENGTH}" />
          </svg>
          <div class="center">
            <div class="time" data-ref="time" role="timer"></div>
            <div class="sub" data-ref="sub"></div>
          </div>
        </div>
        <div class="dots" data-ref="dots"></div>
        <div class="controls">
          ${CONTROLS.map(a => `<button type="button" class="btn ${PRIMARY.includes(a) ? 'primary' : ''}" data-action="${a}"${a === 'pause' || a === 'resume' ? ' aria-keyshortcuts="Space"' : ''} hidden>${t.action[a]}</button>`).join('')}
        </div>
        <div class="shortcut-hint" data-ref="pauseHint" aria-hidden="true" hidden>${t.pauseHint}</div>
        <div class="sub today">${t.today}: <b data-ref="today"></b> 🍅</div>
      </section>
    </main>`;

  const ref = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-ref="${name}"]`)!;
  const els = { phase: ref('phase'), time: ref('time'), sub: ref('sub'), today: ref('today'), dots: ref('dots'), ring: ref<SVGCircleElement>('ring'), pauseHint: ref('pauseHint') };
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-action]')];

  root.addEventListener('click', e => {
    const target = (e.target as Element).closest<HTMLElement>('[data-action], [data-settings]');
    if (!target) return;
    // After a mouse click, drop focus so Space reaches the pause shortcut instead of
    // re-activating this button. Keyboard activation (detail 0) keeps focus where it is.
    // Blurring before opening Settings also stops the dialog from restoring focus here.
    if (e.detail > 0) target.blur();
    if (target.dataset.settings !== undefined) handlers.onOpenSettings();
    else handlers.onAction(target.dataset.action as ActionType);
  });

  let lastDots = '';
  return {
    update(vm: MainViewModel) {
      els.phase.textContent = t.phase[vm.phase];
      els.time.textContent = vm.time;
      els.sub.textContent = vm.sub;
      els.pauseHint.hidden = !vm.showPauseHint;
      els.today.textContent = String(vm.today);
      els.ring.style.strokeDashoffset = String((1 - vm.progress) * RING_LENGTH);
      const dotsKey = `${vm.seriesCount}/${vm.longBreakEvery}`;
      if (dotsKey !== lastDots) {
        lastDots = dotsKey;
        els.dots.setAttribute('aria-label', t.seriesLabel(vm.seriesCount, vm.longBreakEvery));
        els.dots.innerHTML = Array.from({ length: vm.longBreakEvery }, (_, i) => `<span class="dot ${i < vm.seriesCount ? 'on' : ''}"></span>`).join('');
      }
      for (const b of buttons) b.hidden = !vm.actions.includes(b.dataset.action as ActionType);
    },
  };
}
