// KScope: the service worker of the front door (index.html beside this file, which only sends the browser on to web/). It keeps that one
// page, so that the address written on the radio's screen opens with no internet too - or with a network that does not answer in 3 s (as
// web/sw.js). Everything in web/ is the business of web/sw.js.
const CACHE = 'kscope-front-door';
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.add('./'))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request,
    door = new URL('./', self.location).href;
  if (req.method !== 'GET' || (req.url !== door && req.url !== door + 'index.html')) return; // not the front door: not this worker's
  e.respondWith(
    (async () => {
      const net = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(door, copy));
        }
        return res;
      });
      net.catch(() => {});
      try {
        const first = await Promise.race([net, new Promise((r) => setTimeout(r, 3000, 'slow'))]);
        if (first !== 'slow') return first;
        return (await caches.match(door)) || (await net);
      } catch (err) {
        return (await caches.match(door)) || Response.error();
      }
    })()
  );
});
