// Enkel service worker: appen virker offline med seneste data.
const CACHE = 'skaermtjek-beta-v72';
const SHELL = ['/beta/', '/beta/app.js', '/beta/aktiviteter-tegninger.js', '/beta/aktiviteter.js', '/beta/aktiviteter.json', '/beta/manifest.webmanifest', '/beta/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request)));
});
