# CI: build and publish to the dist branch

Status: ready-for-agent
Type: task
Blocked by: 02

GitHub Actions on push to `main`: `npm ci`, `npm test`, `npm run build`, publish `dist/` contents to the `dist` branch. Vite `base: './'` so it works from any path. README section for Ubuntu: `git clone -b dist …`, `git pull`, `python3 -m http.server 8080`, open in Firefox and pin the tab.
