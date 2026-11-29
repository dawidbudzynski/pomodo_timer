/** Break Prompt and Return Prompt: an overlay that stays until the user responds (Esc does not dismiss it). */
import type { Action, BreakKind } from '../domain/timer';
import { t } from '../i18n/pl';

export type PromptModel =
  | { kind: 'none' }
  | { kind: 'break'; pendingBreak: BreakKind; breakMin: number; debt: string; missed: number; snoozeCount: number; snoozeOptionsMin: number[] }
  | { kind: 'return'; pomodoroMin: number };

export function mountPromptOverlay(container: HTMLElement, handlers: { onAction(a: Action): void }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  container.append(overlay);

  overlay.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.snooze) handlers.onAction({ type: 'snooze', minutes: Number(b.dataset.snooze) });
    else if (b.dataset.action) handlers.onAction({ type: b.dataset.action } as Action);
  });

  let lastKey = '';
  return {
    update(m: PromptModel) {
      overlay.hidden = m.kind === 'none';
      if (m.kind === 'none') {
        lastKey = '';
        return;
      }
      const key = m.kind === 'break'
        ? `break|${m.pendingBreak}|${m.breakMin}|${m.missed}|${m.snoozeCount}|${m.snoozeOptionsMin.join()}`
        : `return|${m.pomodoroMin}`;
      if (key !== lastKey) {
        const firstShow = lastKey.split('|')[0] !== m.kind;
        lastKey = key;
        overlay.innerHTML = m.kind === 'break' ? breakHtml(m) : returnHtml(m);
        overlay.setAttribute('aria-labelledby', 'prompt-title');
        if (firstShow) overlay.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
      }
      if (m.kind === 'break') overlay.querySelector('[data-ref="debt"]')!.textContent = m.debt;
    },
  };
}

function breakHtml(m: Extract<PromptModel, { kind: 'break' }>): string {
  const extra = [m.missed ? t.prompt.missed(m.missed) : '', m.snoozeCount ? t.prompt.snoozed(m.snoozeCount) : ''].filter(Boolean);
  return `
    <div class="prompt-card">
      <div class="prompt-chips">
        <span class="chip alert"><span class="pulse" aria-hidden="true"></span>${t.prompt.debt}</span>
        ${extra.map(x => `<span class="chip">${x}</span>`).join('')}
      </div>
      <h2 id="prompt-title">${t.prompt.breakTitle(m.pendingBreak)}</h2>
      <div class="prompt-debt" data-ref="debt"></div>
      <button type="button" class="btn primary big" data-action="startBreak">${t.prompt.startBreak(m.breakMin)}</button>
      <div class="prompt-snooze">
        <span class="prompt-label">${t.prompt.snoozeLabel}</span>
        <div class="snoozes">${m.snoozeOptionsMin.map(min => `<button type="button" class="btn" data-snooze="${min}">${t.prompt.snoozeOption(min)}</button>`).join('')}</div>
      </div>
      <button type="button" class="btn ghost" data-action="skip">${t.prompt.skip}</button>
    </div>`;
}

function returnHtml(m: Extract<PromptModel, { kind: 'return' }>): string {
  return `
    <div class="prompt-card">
      <div class="prompt-chips"><span class="chip done">✓ ${t.prompt.returnTitle}</span></div>
      <h2 id="prompt-title">${t.prompt.returnBody}</h2>
      <button type="button" class="btn primary big" data-action="start">${t.prompt.startPomodoro(m.pomodoroMin)}</button>
    </div>`;
}
