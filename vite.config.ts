import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Files in public/ that the app never requests. */
const NOT_PRECACHED = new Set(['.nojekyll']);
/** Inter subsets other than Latin load only for text that needs them; the service worker caches them on demand. */
const ON_DEMAND = /inter-(?!latin)[\w-]*\.woff2$/;

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const path = join(dir, e.name);
    return e.isDirectory() ? listFiles(path) : [path];
  });
}

/** Emits dist/sw.js from src/pwa/sw.js with the list of built files to precache and a version derived from them. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const files = ['./'];
      for (const [name, item] of Object.entries(bundle)) {
        if (name.endsWith('.map') || ON_DEMAND.test(name)) continue;
        files.push(name);
        hash.update(name).update(item.type === 'asset' ? item.source : item.code);
      }
      for (const path of listFiles('public')) {
        const name = relative('public', path).replaceAll('\\', '/');
        if (NOT_PRECACHED.has(name)) continue;
        files.push(name);
        hash.update(name).update(readFileSync(path));
      }
      const template = readFileSync('src/pwa/sw.js', 'utf8');
      hash.update(template);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12)))
          .replace('__PRECACHE__', JSON.stringify(files.sort())),
      });
    },
  };
}

export default defineConfig({
  // Relative asset paths so dist/ works from any directory and from GitHub Pages.
  base: './',
  plugins: [serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
