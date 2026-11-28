# pomodo_timer

A Pomodoro timer whose Break can be Snoozed and keeps reminding you, louder each time, when you are away. Runs as a static web app in a browser tab. See `GLOSSARY.md`, `docs/adr/` and `.scratch/pomodoro-v1/spec.md`.

## Development (Node LTS)

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest
npm run build    # type-check + build to dist/
```

## Running on Ubuntu (no installation)

The `dist` branch holds the built app (published by CI).

```sh
git clone -b dist https://github.com/dawidbudzynski/pomodo_timer.git pomodoro
cd pomodoro && python3 -m http.server 8080
# Firefox: http://localhost:8080, then pin the tab
```

Update later with `git pull` in that folder.
