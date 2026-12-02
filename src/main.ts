import '@fontsource-variable/inter/wght.css';
import './styles.css';
import { startApp } from './app';

const root = document.querySelector<HTMLDivElement>('#app');
if (root) startApp(root);

// Offline support (built app only: dist/sw.js does not exist in dev). A new version takes
// effect on the next manual reload; reloading for the user would restart the cycle.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // file:// or a blocked worker: the app works the same, just not offline.
    });
  });
}
