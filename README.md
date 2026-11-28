# pomodo_timer

A Pomodoro timer whose Break can be Snoozed and keeps reminding you, louder each time, when you are away. Runs as a static web app in a browser tab, with nothing to install. See `GLOSSARY.md`, `docs/adr/` and `.scratch/pomodoro-v1/spec.md`.

## Running on Ubuntu (no installation)

Needs only `git` (or a browser to download a zip), `python3` and Firefox, all of which ship with Ubuntu. CI publishes the built app to the `dist` branch on every push to `main`.

### 1. Download

The repository is private, so GitHub asks you to authenticate.

**Option A: git clone (recommended, easy to update)**

1. On GitHub: *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*.
   - Repository access: *Only select repositories* → `pomodo_timer`.
   - Permissions: *Contents: Read-only*.
2. Clone the `dist` branch and paste the token when git asks for a password:
   ```sh
   git clone -b dist --single-branch https://github.com/dawidbudzynski/pomodo_timer.git ~/pomodoro
   ```
   To avoid pasting the token on every `git pull`, run `git config --global credential.helper store` once (this saves the token in plain text in `~/.git-credentials`).

**Option B: zip (no token needed if you are logged in to GitHub in Firefox)**

Open `https://github.com/dawidbudzynski/pomodo_timer/archive/refs/heads/dist.zip`, then:
```sh
unzip ~/Downloads/pomodo_timer-dist.zip -d ~ && mv ~/pomodo_timer-dist ~/pomodoro
```

### 2. Run

```sh
cd ~/pomodoro && python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://localhost:8080` in Firefox, then right-click the tab → *Pin Tab*. Serve over `localhost` rather than opening `index.html` directly: Firefox handles modules and notifications poorly on `file://` (see ADR 0001).

Firefox blocks audio until you interact with the page. While audio is blocked, a yellow bar says "Kliknij gdziekolwiek, aby włączyć dźwięk". Click anywhere once after each page load.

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

1. Open the app, click anywhere so the yellow bar disappears, and check that the system volume is up.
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
