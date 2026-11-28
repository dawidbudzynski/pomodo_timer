# Sound adapter and audio unlock

Status: ready-for-agent
Type: task
Blocked by: 01, 03

Web Audio synthesis of the sounds chosen in 01 (port from the prototype branch), with per-play gain from the domain's Escalation volume. Detect a locked AudioContext (Firefox autoplay policy) and show the bar "Kliknij, aby włączyć dźwięk" until unlocked. Scheduling uses wall-clock deadlines with a ticking loop that tolerates background throttling.

## Comments

2026-11-28: Done ahead of the Ubuntu test, because the UI needed it: `src/adapters/sound.ts` (synthesis ported from the prototype, `locked` + unlock bar, unlock on any pointer/key event) and a 250 ms wall-clock tick loop in `src/app.ts`. Still open: confirm on Ubuntu + Firefox that Signals fire on time from a background tab (prototype scenario 4). If they are late, add a fix here (e.g. keep an AudioContext node running so Firefox does not throttle the tab).
