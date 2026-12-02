# pomodo_timer

A Pomodoro timer whose Break can be Snoozed and keeps reminding you, louder each time, when you are away. Runs as a static web app in a browser tab, with nothing to install. See `GLOSSARY.md`, `docs/adr/` and `.scratch/pomodoro-v1/spec.md`.

## Use it

**https://dawidbudzynski.github.io/pomodo_timer/**

Open it in Firefox and pin the tab (right-click the tab → *Pin Tab*). Firefox blocks audio until you interact with the page: while a yellow bar says "Kliknij gdziekolwiek, aby włączyć dźwięk", click anywhere once. Settings and timer state are stored in your browser only.

CI publishes the built app to the `dist` branch on every push to `main`, and GitHub Pages serves that branch.

### Offline and installing

After the first visit a service worker keeps a copy of the app, so it also opens without a network connection (hosted or on `localhost`, not on `file://`). A new version is picked up on the next reload; the app never reloads itself, because a reload starts the cycle over. Chrome, Edge and Firefox for Android can also install it as a standalone app from the address bar or menu; desktop Firefox has no install option and keeps using a pinned tab.

## Running locally on Ubuntu (offline, no installation)

Only needed if you prefer not to use the hosted page. Needs `git` (or a browser to download a zip), `python3` and Firefox, all of which ship with Ubuntu.

### 1. Download

**Option A: git clone (easy to update)**

```sh
git clone -b dist --single-branch https://github.com/dawidbudzynski/pomodo_timer.git ~/pomodoro
```

**Option B: zip**

Open `https://github.com/dawidbudzynski/pomodo_timer/archive/refs/heads/dist.zip`, then:
```sh
unzip ~/Downloads/pomodo_timer-dist.zip -d ~ && mv ~/pomodo_timer-dist ~/pomodoro
```

### 2. Run

```sh
cd ~/pomodoro && python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://localhost:8080` in Firefox and pin the tab. Serve over `localhost` rather than opening `index.html` directly: Firefox handles modules and notifications poorly on `file://` (see ADR 0001).

### 3. Update

```sh
cd ~/pomodoro && git pull          # option A
```
With option B, download the zip again. Then reload the tab. Settings and timer state are kept, because they live in the browser, not in these files.

### Optional: start the server on login

Instead of running the command by hand each day, add it to *Startup Applications* (GNOME). The command is:
```
python3 -m http.server 8080 --bind 127.0.0.1 --directory /home/<you>/pomodoro
```

## Testing on Ubuntu

The open question for v1 is whether Firefox delivers Signals on time from a **background** tab (issue `.scratch/pomodoro-v1/issues/05-sound-adapter.md`).

1. Open the app (hosted or local), click anywhere so the yellow bar disappears, and check that the system volume is up.
2. Open settings (⚙) and set **Pomodoro = 2** and **Powtarzaj Sygnał co = 1**. Click *Odsłuchaj* next to *Sygnał przerwy* to check that you hear it.
3. Click **Start**, then switch to another application (or another Firefox tab) and leave it for about 10 minutes.
4. Expected result:
   - about 2 minutes after the start, a bell (the Signal) plays quietly;
   - then a Signal plays every ~1 minute, a bit louder each time (5 steps, then stays at the maximum);
   - the tab title alternates between `⏰ Przerwa!` and the time the Break has been waiting;
   - when you come back, the Break Prompt is open and "Przerwa czeka od" matches the real time since the Pomodoro ended.
5. Also try: *Odłóż o 1 min*, switch away again. After ~1 minute the Signal should come back at the quiet base volume.
6. Optional: enable *Powiadomienia systemowe* in settings and check how GNOME shows them.

Write down what you observe, especially Signals that come late (by how much) or never come. Exact per-Signal delays can be measured with the prototype, which has an event log:
```sh
git clone -b prototype/pomodoro-v1 --single-branch https://github.com/dawidbudzynski/pomodo_timer.git ~/pomodoro-prototype
cd ~/pomodoro-prototype/prototype && python3 -m http.server 8081 --bind 127.0.0.1
# Firefox: http://localhost:8081/pomodoro-prototype.html → ⚙ Prototyp → scenario 4
```

Remember to set the durations back (25 / Sygnał co 2) after the test.

## Development (Node LTS)

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest
npm run build    # type-check + build to dist/
```

## License

Copyright (c) 2026 Dawid Budzyński. All rights reserved. The source is public for reference only; see [LICENSE](LICENSE).
