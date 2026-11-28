# PROTOTYPE: throwaway, do not ship

Issue: `.scratch/pomodoro-v1/issues/01-prototype.md`. After the verdict this folder moves to a `prototype/pomodoro-v1` branch and is removed from `main`.

## Run

- Windows: double-click `pomodoro-prototype.html` (or open it in Firefox).
- Ubuntu (needed for notifications and the background-tab test):
  ```sh
  cd prototype && python3 -m http.server 8080
  # Firefox: http://localhost:8080/pomodoro-prototype.html
  ```

Bottom bar or ←/→ switches layout variants (`?variant=A|B|C`). The "⚙ Prototyp" button opens the panel with time scale, settings, sounds, state and event log.

## Checklist

1. **Look**: which variant? Which bits from the others?
2. **Loop**: scenarios 1–3 from the panel. Does Snooze / Escalation / Break Debt feel right?
3. **Sounds**: pick one Signal and one Return sound (all candidates are synthesised in Web Audio, no files).
4. **Ubuntu + Firefox, background tab** (scenario 4): time scale 1×, Pomodoro 15 min, pinned tab, switch to other apps. In the log, check the real-time lateness of each Signal and whether it says "karta w TLE".
5. **Notifications** (optional): enable in the panel and check how GNOME shows them.
