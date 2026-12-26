// Replaces the old site's offline worker: clears its copies, then removes itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('classroomos-')) await caches.delete(name);
    await self.registration.unregister();
  })());
});
