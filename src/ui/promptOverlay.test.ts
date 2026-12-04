// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '../domain/timer';
import { type PromptModel, mountPromptOverlay } from './promptOverlay';

const breakModel = (over: Partial<Extract<PromptModel, { kind: 'break' }>> = {}): PromptModel => ({
  kind: 'break',
  pendingBreak: 'shortBreak',
  breakMin: 5,
  snoozeOptionsMin: [1, 2, 5, 10],
  ...over,
});

function mount() {
  document.body.innerHTML = '';
  const onAction = vi.fn<(a: Action) => void>();
  const prompt = mountPromptOverlay(document.body, { onAction });
  const overlay = document.querySelector<HTMLElement>('.overlay')!;
  const button = (sel: string) => overlay.querySelector<HTMLButtonElement>(sel)!;
  return { prompt, overlay, onAction, button };
}

describe('mountPromptOverlay', () => {
  let m: ReturnType<typeof mount>;
  beforeEach(() => {
    m = mount();
  });

  it('stays hidden without a Prompt', () => {
    m.prompt.update({ kind: 'none' });
    expect(m.overlay.hidden).toBe(true);
  });

  it('a Break Prompt offers starting the Break, each Snooze option and Skip', () => {
    m.prompt.update(breakModel({ pendingBreak: 'longBreak', breakMin: 15 }));
    expect(m.overlay.hidden).toBe(false);
    expect(m.overlay.getAttribute('role')).toBe('alertdialog');
    expect(m.overlay.querySelector('h2')!.textContent).toBe('Czas na długą przerwę');
    expect(m.button('[data-action="startBreak"]').textContent).toBe('Zacznij przerwę (15 min)');
    expect([...m.overlay.querySelectorAll<HTMLElement>('[data-snooze]')].map(b => b.textContent)).toEqual(['1 min', '2 min', '5 min', '10 min']);
    expect(m.button('[data-action="skip"]').textContent).toBe('Pomiń przerwę');
  });

  it('keeps the Break Prompt short: no status chips or waiting time', () => {
    m.prompt.update(breakModel());
    expect(m.overlay.querySelector('.chip')).toBeNull();
    expect(m.overlay.textContent).not.toMatch(/czeka|przegapione|odłożona/i);
  });

  it('turns clicks into timer actions', () => {
    m.prompt.update(breakModel());
    m.button('[data-snooze="5"]').click();
    expect(m.onAction).toHaveBeenLastCalledWith({ type: 'snooze', minutes: 5 });
    m.button('[data-action="startBreak"]').click();
    expect(m.onAction).toHaveBeenLastCalledWith({ type: 'startBreak' });
    m.button('[data-action="skip"]').click();
    expect(m.onAction).toHaveBeenLastCalledWith({ type: 'skip' });
  });

  it('focuses the main button when the Prompt appears, and leaves focus alone on later updates', () => {
    m.prompt.update(breakModel());
    expect(document.activeElement).toBe(m.button('[data-action="startBreak"]'));
    m.button('[data-snooze="1"]').focus();
    m.prompt.update(breakModel());
    expect(document.activeElement).toBe(m.button('[data-snooze="1"]'));
  });

  it('re-renders only when what it shows changes', () => {
    m.prompt.update(breakModel());
    const before = m.button('[data-action="startBreak"]');
    m.prompt.update(breakModel());
    expect(m.button('[data-action="startBreak"]')).toBe(before);
    m.prompt.update(breakModel({ snoozeOptionsMin: [3] }));
    expect([...m.overlay.querySelectorAll<HTMLElement>('[data-snooze]')].map(b => b.dataset.snooze)).toEqual(['3']);
  });

  it('a Return Prompt asks to get back to work, starts the next Pomodoro or Snoozes it', () => {
    m.prompt.update({ kind: 'return', pomodoroMin: 25, snoozeOptionsMin: [1, 2, 5, 10] });
    expect(m.overlay.querySelector('h2')!.textContent).toBe('Czas wrócić do pracy');
    expect(document.activeElement).toBe(m.button('[data-action="start"]'));
    expect([...m.overlay.querySelectorAll<HTMLElement>('[data-snooze]')].map(b => b.textContent)).toEqual(['1 min', '2 min', '5 min', '10 min']);
    m.button('[data-action="start"]').click();
    expect(m.onAction).toHaveBeenCalledWith({ type: 'start' });
    m.button('[data-snooze="2"]').click();
    expect(m.onAction).toHaveBeenLastCalledWith({ type: 'snooze', minutes: 2 });
  });

  it('hides again once the Prompt is answered', () => {
    m.prompt.update(breakModel());
    m.prompt.update({ kind: 'none' });
    expect(m.overlay.hidden).toBe(true);
  });

  it('makes the page behind it inert while a Prompt is shown', () => {
    const background = document.createElement('div');
    document.body.append(background);
    const prompt = mountPromptOverlay(document.body, { onAction: vi.fn() }, background);
    prompt.update(breakModel());
    expect(background.inert).toBe(true);
    prompt.update({ kind: 'none' });
    expect(background.inert).toBe(false);
  });
});
