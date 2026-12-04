/** Break Prompt and Return Prompt (both can be Snoozed): an overlay that stays until the user responds (Esc does not dismiss it). */
import type { Action, BreakKind } from '../domain/timer';
import { t } from '../i18n/pl';

export type PromptModel =
  | { kind: 'none' }
  | { kind: 'break'; pendingBreak: BreakKind; breakMin: number; snoozeOptionsMin: number[] }
  | { kind: 'return'; pomodoroMin: number; snoozeOptionsMin: number[] };

/** `background` is made inert while a Prompt is shown, so Tab and clicks cannot reach the timer behind it. */
export function mountPromptOverlay(container: HTMLElement, handlers: { onAction(a: Action): void }, background?: HTMLElement) {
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
      if (background) background.inert = m.kind !== 'none';
      if (m.kind === 'none') {
        lastKey = '';
        return;
      }
      const key = m.kind === 'break'
        ? `break|${m.pendingBreak}|${m.breakMin}|${m.snoozeOptionsMin.join()}`
        : `return|${m.pomodoroMin}|${m.snoozeOptionsMin.join()}`;
      if (key !== lastKey) {
        const firstShow = lastKey.split('|')[0] !== m.kind;
        lastKey = key;
        overlay.innerHTML = m.kind === 'break' ? breakHtml(m) : returnHtml(m);
        overlay.setAttribute('aria-labelledby', 'prompt-title');
        if (firstShow) overlay.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
      }
    },
  };
}

/** The same Snooze buttons on both Prompts; the timer knows which one is being Snoozed. */
function snoozeHtml(options: number[]): string {
  return `
      <div class="prompt-snooze">
        <span class="prompt-label">${t.prompt.snoozeLabel}</span>
        ${options.map(min => `<button type="button" class="btn" data-snooze="${min}">${t.prompt.snoozeOption(min)}</button>`).join('')}
      </div>`;
}

function breakHtml(m: Extract<PromptModel, { kind: 'break' }>): string {
  return `
    <div class="prompt-card">
      <h2 id="prompt-title">${t.prompt.breakTitle(m.pendingBreak)}</h2>
      <button type="button" class="btn primary big" data-action="startBreak">${t.prompt.startBreak(m.breakMin)}</button>
      ${snoozeHtml(m.snoozeOptionsMin)}
      <button type="button" class="btn ghost" data-action="skip">${t.prompt.skip}</button>
    </div>`;
}

function returnHtml(m: Extract<PromptModel, { kind: 'return' }>): string {
  return `
    <div class="prompt-card">
      <h2 id="prompt-title">${t.prompt.returnTitle}</h2>
      <button type="button" class="btn primary big" data-action="start">${t.prompt.startPomodoro(m.pomodoroMin)}</button>
      ${snoozeHtml(m.snoozeOptionsMin)}
    </div>`;
}
