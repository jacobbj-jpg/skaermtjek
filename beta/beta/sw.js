// Siden er flyttet fra /beta/ til forsiden (17/12-2026). Den gamle service worker under /beta/
// henter denne fil ved næste besøg: den rydder sin cache, afmelder sig og sender siden videre til den nye adresse.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url.replace('/beta/', '/'));
  })());
});
