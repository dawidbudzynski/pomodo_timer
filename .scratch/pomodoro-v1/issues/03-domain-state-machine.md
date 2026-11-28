# Domain: timer state machine

Status: ready-for-agent
Type: task
Blocked by: 02

Pure TypeScript state machine in `src/domain/`, no DOM, no timers. Inputs are events plus the current wall-clock timestamp; outputs are new state plus effects (e.g. "play Signal at volume X", "play Return sound").

Covers (see spec): Pomodoro / Short Break / Long Break, Series counting (Skip not carried over), Break Prompt, Snooze (resets Escalation), Skip, Missed Prompt + Escalation curve, Break Debt, Return Prompt, Pause/Resume in Pomodoro and Break, End now, Reset, end-early Break counts as normal, today's completed Pomodoros.

Tests written test-first with Vitest, using GLOSSARY vocabulary in test names. Include: Signal repeats at `signalInterval` while unanswered; volume steps 40/55/70/85/100 then stays; Snooze during Escalation resets to 40; restoring state where several Signal intervals elapsed while closed.
