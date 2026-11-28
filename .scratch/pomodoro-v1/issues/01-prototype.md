# Prototype: look, Signal loop, sounds, Firefox background behaviour

Status: ready-for-human
Type: prototype

Throwaway prototype in `prototype/` (not part of the app) answering:

1. Which visual variant (2–3 variants of ring + digits + glass over gradient) the user prefers.
2. Does the Break Prompt / Snooze / Missed Prompt / Escalation loop feel right (times shortened to seconds)?
3. Which two sounds to use (Signal, Return) out of 4–6 candidates.
4. In Firefox on Ubuntu 26.04: does a Signal play on time from a background tab after 15+ minutes, and does a pinned tab survive?

Deliverable: a single page runnable with `python3 -m http.server`, plus a short checklist for the user to run on Ubuntu. Answers go under `## Answer`.

## Answer

1. **Look**: variant A (centred glass card with a progress ring) chosen by the user on 2026-11-28.
2. **Loop**: confirmed as is (2 min Signal interval, 40→100 % curve, Snooze resets Escalation).
3. **Sounds**: Signal = "Dzwonek" (bell), Return = "Marimba", both synthesised with Web Audio (no audio files). The other candidates stay selectable in Settings.
5. **End now during a Pomodoro** counts as a completed Pomodoro (Series and today's count), same as an early-ended Break.
4. **Firefox background tab on Ubuntu**: open; the user runs scenario 4 at work. Issues 05 and 10 wait for the result.

Prototype preserved on branch `prototype/pomodoro-v1`.
