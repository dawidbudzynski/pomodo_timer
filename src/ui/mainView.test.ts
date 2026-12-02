// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionType } from '../domain/timer';
import { type MainViewModel, mountMainView } from './mainView';

const vm = (over: Partial<MainViewModel> = {}): MainViewModel => ({
  phase: 'idle',
  date: 'Środa, 2 grudnia',
  time: '25:00',
  sub: '',
  progress: 0,
  seriesCount: 0,
  longBreakEvery: 4,
  today: 0,
  actions: ['start'],
  insight: { label: 'Gotowy', value: '25 min', note: 'Notatka' },
  ...over,
});

function mount() {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector<HTMLElement>('#app')!;
  const onAction = vi.fn<(a: ActionType) => void>();
  const onOpenSettings = vi.fn();
  const onToggleTheme = vi.fn();
  const view = mountMainView(root, { onAction, onOpenSettings, onToggleTheme });
  const $ = (sel: string) => root.querySelector<HTMLElement>(sel)!;
  const visibleActions = () =>
    [...root.querySelectorAll<HTMLButtonElement>('[data-action]')].filter(b => !b.hidden).map(b => b.dataset.action);
  return { root, view, onAction, onOpenSettings, onToggleTheme, $, visibleActions };
}

describe('mountMainView', () => {
  let m: ReturnType<typeof mount>;
  beforeEach(() => {
    m = mount();
  });

  it('shows the phase, time and date from the model', () => {
    m.view.update(vm({ phase: 'pomodoro', time: '12:34', sub: 'Następnie: krótka przerwa' }));
    expect(m.$('[data-ref="phase"]').textContent).toBe('Pomodoro');
    expect(m.$('[data-ref="time"]').textContent).toBe('12:34');
    expect(m.$('[data-ref="date"]').textContent).toBe('Środa, 2 grudnia');
  });

  it('shows only the controls the model allows, in a fixed order', () => {
    m.view.update(vm({ phase: 'pomodoro', actions: ['pause', 'endNow', 'reset'] }));
    expect(m.visibleActions()).toEqual(['pause', 'endNow', 'reset']);
    m.view.update(vm({ phase: 'breakPrompt', actions: ['skip', 'startBreak'] }));
    expect(m.visibleActions()).toEqual(['startBreak', 'skip']);
  });

  it('reports clicks on controls and on the settings button', () => {
    m.view.update(vm({ actions: ['start'] }));
    m.$('[data-action="start"]').click();
    expect(m.onAction).toHaveBeenCalledWith('start');
    m.$('[data-settings]').click();
    expect(m.onOpenSettings).toHaveBeenCalledOnce();
  });

  it('has a dark mode switch in the top bar that reflects the theme', () => {
    const toggle = m.$('.topbar [data-theme-toggle]');
    toggle.click();
    expect(m.onToggleTheme).toHaveBeenCalledOnce();
    m.view.setTheme('dark');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    m.view.setTheme('light');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('hides the status chip when there is nothing to say', () => {
    m.view.update(vm({ sub: 'Wstrzymano' }));
    expect(m.$('[data-ref="sub"]').hidden).toBe(false);
    expect(m.$('[data-ref="sub"]').textContent).toBe('Wstrzymano');
    m.view.update(vm({ phase: 'breakPrompt', sub: '' }));
    expect(m.$('[data-ref="sub"]').hidden).toBe(true);
  });

  it('fills the progress meter only while a countdown runs', () => {
    m.view.update(vm({ phase: 'pomodoro', progress: 0.4 }));
    expect(m.$('[data-ref="meter"]').classList.contains('idle')).toBe(false);
    expect(m.$('[data-ref="fill"]').style.width).toBe('40%');
    expect(m.$('[data-ref="pct"]').textContent).toBe('40%');
    m.view.update(vm({ phase: 'returnPrompt', progress: 0.4 }));
    expect(m.$('[data-ref="meter"]').classList.contains('idle')).toBe(true);
    expect(m.$('[data-ref="fill"]').style.width).toBe('0%');
  });

  it('draws one Series segment per Pomodoro, the running one partly filled', () => {
    m.view.update(vm({ phase: 'pomodoro', seriesCount: 2, longBreakEvery: 4, progress: 0.5 }));
    const widths = [...m.root.querySelectorAll<HTMLElement>('.segment-fill')].map(s => s.style.width);
    expect(widths).toEqual(['100%', '100%', '50%', '0%']);
    expect(m.$('[data-ref="seriesText"]').textContent).toBe('2 z 4');
    expect(m.$('[data-ref="segments"]').getAttribute('aria-label')).toBe('Seria: 2 z 4');
  });

  it("shows today's count with a dot per completed Pomodoro, adding rows as needed", () => {
    m.view.update(vm({ today: 3 }));
    expect(m.$('[data-ref="today"]').textContent).toBe('3');
    expect(m.root.querySelectorAll('.dot')).toHaveLength(16);
    expect(m.root.querySelectorAll('.dot.on')).toHaveLength(3);
    m.view.update(vm({ today: 17 }));
    expect(m.root.querySelectorAll('.dot')).toHaveLength(24);
  });

  it('shows the side card from the model', () => {
    m.view.update(vm({ insight: { label: 'Przerwa o', value: '10:25', note: 'Skup się.' } }));
    expect(m.$('[data-ref="insightLabel"]').textContent).toBe('Przerwa o');
    expect(m.$('[data-ref="insightValue"]').textContent).toBe('10:25');
    expect(m.$('[data-ref="insightNote"]').textContent).toBe('Skup się.');
  });

  it('makes the likely next action prominent and keeps Reset quiet', () => {
    m.view.update(vm({ phase: 'pomodoro', actions: ['pause', 'endNow', 'reset'] }));
    expect(m.$('[data-action="pause"]').classList).toContain('primary');
    expect(m.$('[data-action="endNow"]').classList).not.toContain('primary');
    expect(m.$('[data-action="reset"]').classList).toContain('ghost');
  });

  it('has no keyboard shortcut hint on screen', () => {
    m.view.update(vm({ phase: 'pomodoro', actions: ['pause', 'endNow', 'reset'] }));
    expect(m.root.textContent).not.toMatch(/Spacja/);
  });
});
