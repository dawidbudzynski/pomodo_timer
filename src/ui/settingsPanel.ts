/** Settings in a native <dialog> (Esc and the close button dismiss it). Every valid change is applied immediately. */
import type { Settings, SoundId } from '../domain/settings';
import { notificationSupport, requestNotificationPermission } from '../adapters/notifier';
import { t } from '../i18n/pl';
import { parseMinutesList } from './format';

type NumberKey = 'pomodoroMin' | 'shortBreakMin' | 'longBreakMin' | 'longBreakEvery' | 'signalIntervalMin';
const SOUND_IDS = Object.keys(t.sound) as SoundId[];

export interface SettingsHandlers {
  getSettings(): Settings;
  onChange(next: Settings): void;
  onResetSeries(): void;
  onPreview(id: SoundId, kind: 'signal' | 'return'): void;
}

export function mountSettingsPanel(container: HTMLElement, h: SettingsHandlers) {
  const dialog = document.createElement('dialog');
  dialog.className = 'settings glass';
  dialog.setAttribute('aria-labelledby', 'settings-title');
  container.append(dialog);

  const numberField = (key: NumberKey, value: number, step: string) => `
    <label class="field"><span>${t.settings[key]}</span>
      <input type="number" inputmode="decimal" min="${key === 'longBreakEvery' ? 1 : 0.5}" step="${step}" data-number="${key}" value="${value}" />
    </label>`;
  const soundField = (key: 'signalSound' | 'returnSound', value: SoundId) => `
    <div class="field"><label for="f-${key}">${t.settings[key]}</label>
      <div class="row">
        <select id="f-${key}" data-sound="${key}">${SOUND_IDS.map(id => `<option value="${id}" ${id === value ? 'selected' : ''}>${t.sound[id]}</option>`).join('')}</select>
        <button type="button" class="btn small" data-preview="${key}">▶ ${t.settings.preview}</button>
      </div>
    </div>`;

  function render() {
    const s = h.getSettings();
    const support = notificationSupport();
    dialog.innerHTML = `
      <form method="dialog" novalidate>
        <header><h2 id="settings-title">${t.settings.title}</h2>
          <button type="submit" class="icon-btn" aria-label="${t.settings.close}" title="${t.settings.close}">✕</button></header>
        <fieldset><legend>${t.settings.durations}</legend>
          <div class="grid">
            ${numberField('pomodoroMin', s.pomodoroMin, '1')}
            ${numberField('shortBreakMin', s.shortBreakMin, '1')}
            ${numberField('longBreakMin', s.longBreakMin, '1')}
            ${numberField('longBreakEvery', s.longBreakEvery, '1')}
          </div>
        </fieldset>
        <fieldset><legend>${t.settings.prompts}</legend>
          <div class="grid">
            ${numberField('signalIntervalMin', s.signalIntervalMin, '0.5')}
            <label class="field"><span>${t.settings.snoozeOptionsMin}</span>
              <input type="text" data-snoozes value="${s.snoozeOptionsMin.join(', ')}" /></label>
          </div>
          <label class="check"><input type="checkbox" data-notifications ${s.notifications && support === 'granted' ? 'checked' : ''} ${support === 'unsupported' ? 'disabled' : ''} />
            <span>${t.settings.notifications}</span></label>
          <p class="hint" data-ref="notif-hint">${support === 'denied' ? t.settings.notificationsDenied : support === 'unsupported' ? t.settings.notificationsUnsupported : ''}</p>
        </fieldset>
        <fieldset><legend>${t.settings.sounds}</legend>
          ${soundField('signalSound', s.signalSound)}
          ${soundField('returnSound', s.returnSound)}
        </fieldset>
        <fieldset><legend>${t.settings.series}</legend>
          <button type="button" class="btn small" data-reset-series>${t.action.resetSeries}</button>
        </fieldset>
      </form>`;
  }

  const markValidity = (input: HTMLInputElement, ok: boolean) => {
    input.setAttribute('aria-invalid', String(!ok));
    input.title = ok ? '' : t.settings.invalid;
  };

  dialog.addEventListener('change', async e => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    const s = h.getSettings();
    if (el.dataset.number) {
      const key = el.dataset.number as NumberKey;
      const value = Number(el.value);
      const ok = Number.isFinite(value) && value > 0;
      markValidity(el as HTMLInputElement, ok);
      if (ok) h.onChange({ ...s, [key]: key === 'longBreakEvery' ? Math.max(1, Math.round(value)) : value });
    } else if (el.dataset.snoozes !== undefined) {
      const list = parseMinutesList(el.value);
      markValidity(el as HTMLInputElement, list !== null);
      if (list) h.onChange({ ...s, snoozeOptionsMin: list });
    } else if (el.dataset.sound) {
      h.onChange({ ...s, [el.dataset.sound]: el.value as SoundId });
    } else if (el.dataset.notifications !== undefined) {
      const box = el as HTMLInputElement;
      let enabled = box.checked;
      if (enabled && notificationSupport() !== 'granted') {
        enabled = (await requestNotificationPermission()) === 'granted';
        box.checked = enabled;
        dialog.querySelector('[data-ref="notif-hint"]')!.textContent = enabled ? '' : t.settings.notificationsDenied;
      }
      h.onChange({ ...h.getSettings(), notifications: enabled });
    }
  });

  dialog.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.preview) {
      const key = b.dataset.preview as 'signalSound' | 'returnSound';
      h.onPreview(h.getSettings()[key], key === 'signalSound' ? 'signal' : 'return');
    }
    if (b.dataset.resetSeries !== undefined) h.onResetSeries();
  });

  // Click on the backdrop closes the dialog.
  dialog.addEventListener('mousedown', e => {
    if (e.target === dialog) dialog.close();
  });

  return {
    open() {
      render();
      dialog.showModal();
    },
  };
}
