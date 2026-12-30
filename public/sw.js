// Service worker. VERSION is stamped at build time (scripts/stamp-sw.mjs), never typed by hand.
// Caches the app shell and built assets so the app works offline.
// It never takes over in the middle of a visit: the page asks it to (PLAYBOOK section 7.4).
const VERSION = 'shrunken-__BUILD_VERSION__';
const CACHE = `app-${VERSION}`;
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  // No skipWaiting here: a new version waits until the page asks for it.
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // Never cache Firebase's own auth pages, or sign-in breaks.
  if (url.pathname.startsWith('/__/')) return;
  // Pages: network first (bypassing the HTTP cache) so updates arrive, saved shell as the offline fallback.
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request, { cache: 'no-cache' }).catch(() => caches.match('/index.html')));
    return;
  }
  // Assets: cache first, then save anything new.
  e.respondWith(
    caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return res;
    })),
  );
});
