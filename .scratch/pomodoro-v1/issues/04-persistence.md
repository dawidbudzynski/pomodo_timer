# Persistence of settings and timer state

Status: resolved
Type: task
Blocked by: 03

Storage adapter over `localStorage` (wrapped in try/catch, versioned schema). Save on every state change; restore on load. If deadlines passed while closed, the domain decides the resulting state (e.g. Break Prompt with Break Debt). "Today" counter resets on date change.

## Answer

`src/adapters/storage.ts` (`load`/`save`, versioned, validated field by field, never throws). The today count reset lives in the domain (`todayKey`). Calling `save` on every state change and `tick(load(...).timer, Date.now())` on start-up is wired in the app shell (issue 06).
