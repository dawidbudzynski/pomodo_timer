# Pomodoro v1: spec

Vocabulary: see `GLOSSARY.md`. Platform decision: see `docs/adr/0001-web-app-in-firefox-sound-first.md`.

## Goal

A Pomodoro timer for a work machine (Ubuntu 26.04, GNOME/Wayland, Firefox open all day, nothing installable) whose distinguishing feature is a Break that can be Snoozed and that keeps reminding the user, louder each time, when they are away or in another app.

## Platform

- Static web app: TypeScript + Vite + Vitest, no UI framework.
- Runs in a pinned Firefox tab, served by `python3 -m http.server` from a checkout of the `dist` branch.
- GitHub Actions builds `dist/` and publishes it to the `dist` branch. The same output can later go to GitHub Pages.
- Domain logic is a pure state machine with no DOM and no timers of its own; time comes in as wall-clock timestamps.
- Platform concerns (sound, system notification, scheduling ticks, storage) sit behind small adapter interfaces.

## Behaviour

### Flow
Pomodoro → Break Prompt → Short Break → Return Prompt → Pomodoro … ; every `longBreakEvery`-th completed Pomodoro is followed by a Long Break instead.

- The Series counter counts completed Pomodoros. A Skipped Break is not carried over; after the Pomodoro that completes a Series, the counter resets whether the Long Break was taken or Skipped.
- A Break that is ended early counts as a normal Break; a Pomodoro ended early ("End now") counts as a completed Pomodoro.

### Break Prompt
- Shown as an overlay in the tab when a Pomodoro ends (naturally or via "End now"). It stays visible until the user responds.
- Options: Start break, Snooze 1 / 2 / 5 / 10 min (configurable list), Skip.
- A Signal plays when the Prompt appears. If there is no response, the Signal repeats every `signalInterval` (default 2 min). Each unanswered Signal is a Missed Prompt; the next Signal is louder (Escalation).
- Escalation curve (fixed): 40 → 55 → 70 → 85 → 100 %, then stays at 100 %. Volume is relative to the system/Firefox volume; the app never changes system volume.
- Snooze: the overlay hides, the ring counts down the Snooze in a dimmed colour, the main view shows Break Debt ("przerwa czeka od 7:12") and a "Start break now" button. When the Snooze ends, the overlay returns with a Signal at base volume (a Snooze resets Escalation).
- No limit on the number of Snoozes.
- Break Debt = time since the Pomodoro ended without its Break being started.

### Return Prompt
- Shown when a Break ends, with a Signal-like sound (a different sound) that repeats at the Signal interval (and a system notification, if enabled) until the next Pomodoro starts; no Escalation. The next Pomodoro starts only on click.

### Controls
- Start / Pause (Pomodoro and Break), End now, Reset. Reset never starts the clock: in a Pomodoro it goes back to idle (Series kept), in a Break it stops at full length; both wait for Start.
- Series progress as dots (● ● ○ ○); resetting the Series lives in Settings.

### Settings (persisted)
Pomodoro 25, Short Break 5, Long Break 15 min; Long Break every 4 Pomodoros; Snooze options 1/2/5/10; Signal interval 2 min; Signal sound; Return sound; system notifications on/off (default off).

### Tab-level signals
- Tab title shows remaining time and phase (`12:34 • Pomodoro`); during a Break Prompt it alternates with `⏰ Przerwa!`.
- Favicon coloured by phase.
- Optional system notification per Signal (opt-in); clicking it focuses the tab.

### Persistence
- Settings and timer state (phase, deadlines, Series count, Snooze state, today's completed Pomodoros) in `localStorage`.
- Opening (or reloading) the tab starts the cycle over: idle, new Series. Settings and today's count of completed Pomodoros are kept. (Changed after v1: originally the running state was restored.)
- Firefox blocks audio until a user gesture: while audio is locked, a bar "Kliknij, aby włączyć dźwięk" is shown.

### Look
- Layout: prototype variant A (centred glass card, ring with digits inside, Series dots, controls, today's count).
- Dark glassmorphism over a phase-dependent gradient; large digits with a progress ring.
- Accent per phase: Pomodoro coral, Short Break green, Long Break blue; Snooze dimmed.
- Background is a separate layer so v2 scenes can replace the gradient.
- Polish UI, all strings in one module.

### Sounds
Synthesised in code with Web Audio (no audio files). Default Signal: "Dzwonek" (bell); default Return: "Marimba". Other candidates from the prototype (Misa tybetańska, Kryształ, Kalimba, Gong) are selectable in Settings. Reference synthesis: `prototype/pomodoro-v1` branch.

## Out of scope for v1
History, statistics, idle detection, tasks, quotes, streaks, system DND integration, auto-start.

## v2
Background scenes (3–4 photos, CC0/Unsplash, WebP, blurred under glass), lo-fi music.
