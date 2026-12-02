/**
 * Service worker template. The `serviceWorker` plugin in vite.config.ts fills in the
 * version and precache placeholders and emits it as dist/sw.js, so it exists only in builds.
 *
 * - Install precaches the built app, so it opens offline.
 * - Pages are network-first: a deploy shows up on the next reload, the cache is the offline fallback.
 * - Everything else is cache-first: built assets have content hashes, so a cached copy is never stale.
 */
const CACHE = 'pomodoro-' + __VERSION__;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('pomodoro-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheable = res => res.ok && res.type === 'basic';

async function fromNetworkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (cacheable(res)) await cache.put('./', res.clone());
    return res;
  } catch {
    return (await cache.match('./')) ?? Response.error();
  }
}

async function fromCacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (cacheable(res)) {
    const cache = await caches.open(CACHE);
    await cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? fromNetworkFirst(request) : fromCacheFirst(request));
});
