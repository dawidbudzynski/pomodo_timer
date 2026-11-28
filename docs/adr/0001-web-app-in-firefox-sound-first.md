---
Status: accepted
---

# Web app in a browser tab, sound as the primary alert channel

The target machine is a work computer running Ubuntu 26.04 (GNOME on Wayland) where nothing may be installed, and Firefox is open all day. We therefore build a static web app served from `localhost` by Python's built-in HTTP server, not a native app or a browser extension. Getting the user's attention relies mainly on sound, which a browser tab can play at a volume it controls; OS notifications are an optional extra.

## Considered Options

- **Tauri / Electron native app**: could show its own window above other apps (via XWayland only). Rejected because it has to be installed, and Wayland blocks always-on-top for native windows anyway.
- **Browser extension**: reliable background alarms, but needs to be installed and allows at most 2 buttons per notification. Rejected because nothing may be installed.
- **Opening from `file://`**: Firefox treats ES modules and service workers on `file://` poorly, and a secure context on `localhost` is what Notifications need. Rejected in favour of `localhost`.

## Consequences

- No window can float above other apps. Firefox has no Document Picture-in-Picture and its notifications have no buttons, so all Break Prompt responses happen inside the tab.
- Firefox throttles timers in background tabs, so remaining time is always computed from wall-clock deadlines, never by counting ticks.
- Firefox blocks audio until the user interacts with the page, so sound must be unlocked by a click.
- Platform concerns (alerting, sound, scheduling) stay behind a thin adapter interface, so moving later to public hosting or a native shell does not touch the domain logic.
