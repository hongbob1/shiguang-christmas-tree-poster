/* Rescue gesture asset URLs on the CDN-accelerated entry.
 *
 * The bundled gesture loader resolves its runtime to site-root paths such as
 * `/vendor/mediapipe/vision_bundle.mjs`. That works when app.bundle.js is
 * served from the site root, but when fast.html loads app.bundle.js from
 * jsDelivr the root-relative URL lands at cdn.jsdelivr.net/vendor/... (404).
 * This worker transparently re-maps only those gesture assets to the pinned
 * jsDelivr repo path, with a same-origin fallback if the CDN is unavailable.
 */
const CDN = 'https://cdn.jsdelivr.net/gh/hongbob1/shiguang-christmas-tree-poster@92cc1c9/assets/app';
const isTarget = (rel) => rel.startsWith('vendor/mediapipe/') || rel.startsWith('public/models/') || rel === 'hand-worker.bundle.js';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  let rel = null;
  if (u.origin === location.origin) {
    const scope = new URL(self.registration.scope).pathname;
    if (u.pathname.startsWith(scope)) rel = u.pathname.slice(scope.length);
    if (!rel || !isTarget(rel)) {
      for (const p of ['vendor/mediapipe/', 'public/models/']) {
        if (u.pathname.startsWith('/' + p)) rel = p + u.pathname.slice(p.length + 1);
      }
      if (u.pathname === '/hand-worker.bundle.js') rel = 'hand-worker.bundle.js';
    }
  } else if (u.hostname.endsWith('jsdelivr.net')) {
    if (u.pathname.startsWith('/vendor/mediapipe/')) rel = u.pathname.slice(1);
    else if (u.pathname.startsWith('/public/models/')) rel = u.pathname.slice(1);
    else if (u.pathname === '/hand-worker.bundle.js') rel = 'hand-worker.bundle.js';
  }
  if (!rel || !isTarget(rel)) return;
  event.respondWith((async () => {
    const cache = await caches.open('sg-gesture-v3');
    const hit = await cache.match(rel);
    if (hit) return hit;
    try {
      const r = await fetch(CDN + '/' + rel, { mode: 'cors' });
      if (r.ok) {
        cache.put(rel, r.clone()).catch(() => {});
        return r;
      }
    } catch (e) {}
    return fetch(req); // last-resort: same-origin / original request
  })());
});
