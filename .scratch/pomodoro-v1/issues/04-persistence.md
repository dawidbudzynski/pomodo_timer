# Persistence of settings and timer state

Status: ready-for-agent
Type: task
Blocked by: 03

Storage adapter over `localStorage` (wrapped in try/catch, versioned schema). Save on every state change; restore on load. If deadlines passed while closed, the domain decides the resulting state (e.g. Break Prompt with Break Debt). "Today" counter resets on date change.
