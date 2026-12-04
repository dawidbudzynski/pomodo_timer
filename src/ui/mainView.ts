/** Main view: a light dashboard with the timer card, a phase "insight" card and Series / today stats. */
import type { ActionType, Phase } from '../domain/timer';
import type { Theme } from '../adapters/theme';
import { t } from '../i18n/pl';

export interface Insight {
  label: string;
  value: string;
  note: string;
}

export interface MainViewModel {
  phase: Phase;
  date: string;
  time: string;
  sub: string;
  progress: number;
  seriesCount: number;
  longBreakEvery: number;
  today: number;
  actions: ActionType[];
  insight: Insight;
}

const CONTROLS: ActionType[] = ['start', 'resume', 'pause', 'startBreak', 'endNow', 'reset', 'skip'];
/** The one action the user most likely wants next: dark and large. */
const PRIMARY: ActionType[] = ['start', 'resume', 'pause', 'startBreak'];
/** Actions that throw away progress: kept visually quiet so they are not hit by accident. */
const QUIET: ActionType[] = ['reset'];
const SPACE: ActionType[] = ['start', 'pause', 'resume'];
const buttonClass = (a: ActionType) => `btn${PRIMARY.includes(a) ? ' primary big' : QUIET.includes(a) ? ' ghost' : ''}`;
/** Phases where the progress bar means something (a countdown is running or paused). */
const COUNTING: Phase[] = ['pomodoro', 'shortBreak', 'longBreak', 'snoozed', 'returnSnoozed'];
const TODAY_ROW = 8;

const GEAR = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4-2-1.6Z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`;
const MOON = `<svg class="icon-moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>`;
const SUN = `<svg class="icon-sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>`;
const LOGO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="13" r="7" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M12 13V9.5M10 3h4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;

export function mountMainView(root: HTMLElement, handlers: { onAction(a: ActionType): void; onOpenSettings(): void; onToggleTheme(): void }) {
  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand"><span class="logo">${LOGO}</span><span>${t.appName}</span></div>
        <div class="topbar-end">
          <span class="chip date" data-ref="date"></span>
          <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="${t.darkModeButton}" title="${t.darkModeButton}">${MOON}${SUN}</button>
          <button class="icon-btn" type="button" data-settings aria-label="${t.settingsButton}" title="${t.settingsButton}">${GEAR}</button>
        </div>
      </header>

      <div class="heading">
        <h1 data-ref="phase" aria-live="polite"></h1>
        <span class="chip" data-ref="sub"></span>
      </div>

      <main class="board">
        <section class="card timer-card" aria-labelledby="timer-heading">
          <h2 class="card-title" id="timer-heading">${t.timerHeading}</h2>
          <div class="time" data-ref="time" role="timer"></div>
          <div class="meter" data-ref="meter">
            <div class="meter-track"><div class="meter-fill" data-ref="fill"></div></div>
            <span class="chip meter-chip" data-ref="pct"></span>
          </div>
          <div class="controls">
            ${CONTROLS.map(a => `<button type="button" class="${buttonClass(a)}" data-action="${a}"${SPACE.includes(a) ? ' aria-keyshortcuts="Space"' : ''} hidden>${t.action[a]}</button>`).join('')}
          </div>
        </section>

        <section class="card insight" aria-live="off">
          <span class="chip on-dark" data-ref="insightLabel"></span>
          <div class="insight-value" data-ref="insightValue"></div>
          <p class="insight-note" data-ref="insightNote"></p>
        </section>

        <section class="card stats">
          <div class="stat-head"><h2 class="card-title">${t.series}</h2><span class="stat-aside" data-ref="seriesText"></span></div>
          <div class="segments" data-ref="segments"></div>
          <div class="divider"></div>
          <div class="stat-head"><h2 class="card-title">${t.today}</h2></div>
          <div class="today">
            <div><div class="today-count" data-ref="today"></div><div class="stat-aside" data-ref="todayUnit"></div></div>
            <div class="dotgrid" data-ref="dots" aria-hidden="true"></div>
          </div>
        </section>
      </main>
    </div>`;

  const ref = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-ref="${name}"]`)!;
  const els = {
    date: ref('date'), phase: ref('phase'), sub: ref('sub'), time: ref('time'), meter: ref('meter'), fill: ref('fill'), pct: ref('pct'),
    insightLabel: ref('insightLabel'), insightValue: ref('insightValue'), insightNote: ref('insightNote'),
    seriesText: ref('seriesText'), segments: ref('segments'), today: ref('today'), todayUnit: ref('todayUnit'), dots: ref('dots'),
  };
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-action]')];
  const themeToggle = root.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;

  root.addEventListener('click', e => {
    const target = (e.target as Element).closest<HTMLElement>('[data-action], [data-settings], [data-theme-toggle]');
    if (!target) return;
    // After a mouse click, drop focus so Space reaches the shortcut instead of
    // re-activating this button. Keyboard activation (detail 0) keeps focus where it is.
    // Blurring before opening Settings also stops the dialog from restoring focus here.
    if (e.detail > 0) target.blur();
    if (target.dataset.settings !== undefined) handlers.onOpenSettings();
    else if (target.dataset.themeToggle !== undefined) handlers.onToggleTheme();
    else handlers.onAction(target.dataset.action as ActionType);
  });

  const setText = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  let lastSegments = '';
  let lastDots = '';
  return {
    /** The toggle is a pressed/unpressed "dark mode" switch; CSS swaps the moon for a sun. */
    setTheme(theme: Theme) {
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    },
    update(vm: MainViewModel) {
      setText(els.date, vm.date);
      setText(els.phase, t.phase[vm.phase]);
      setText(els.sub, vm.sub);
      els.sub.hidden = !vm.sub;
      setText(els.time, vm.time);

      const counting = COUNTING.includes(vm.phase);
      els.meter.classList.toggle('idle', !counting);
      const pct = counting ? Math.round(vm.progress * 100) : 0;
      els.fill.style.width = `${counting ? vm.progress * 100 : 0}%`;
      els.pct.style.left = `clamp(1.6rem, ${pct}%, calc(100% - 1.6rem))`;
      setText(els.pct, `${pct}%`);

      for (const b of buttons) b.hidden = !vm.actions.includes(b.dataset.action as ActionType);

      setText(els.insightLabel, vm.insight.label);
      setText(els.insightValue, vm.insight.value);
      setText(els.insightNote, vm.insight.note);

      // Series: one segment per Pomodoro; the running one fills as it progresses.
      const done = Math.min(vm.seriesCount, vm.longBreakEvery);
      const partial = vm.phase === 'pomodoro' ? Math.round(vm.progress * 100) : 0;
      const segKey = `${done}/${vm.longBreakEvery}/${partial}`;
      if (segKey !== lastSegments) {
        lastSegments = segKey;
        setText(els.seriesText, t.seriesOf(done, vm.longBreakEvery));
        els.segments.setAttribute('aria-label', t.seriesLabel(done, vm.longBreakEvery));
        els.segments.setAttribute('role', 'img');
        els.segments.innerHTML = Array.from({ length: vm.longBreakEvery }, (_, i) => {
          const w = i < done ? 100 : i === done ? partial : 0;
          return `<span class="segment"><span class="segment-fill" style="width:${w}%"></span></span>`;
        }).join('');
      }

      setText(els.today, String(vm.today));
      setText(els.todayUnit, t.todayUnit(vm.today));
      const slots = Math.max(TODAY_ROW * 2, Math.ceil(vm.today / TODAY_ROW) * TODAY_ROW);
      const dotsKey = `${vm.today}/${slots}`;
      if (dotsKey !== lastDots) {
        lastDots = dotsKey;
        els.dots.innerHTML = Array.from({ length: slots }, (_, i) => `<span class="dot${i < vm.today ? ' on' : ''}"></span>`).join('');
      }
    },
  };
}
