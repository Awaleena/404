/* Optional offline support for the 404 page.
   Remembers which missing URLs this visitor has seen, so reloading one without a network
   still shows the receiver. Real pages are never intercepted: the network always wins when it works. */
const SHELL = ['/404.html', '/lost.css', '/lost.js', '/games.js'];
const SHELL_CACHE = 'wlst-shell-v1';
const SEEN_CACHE = 'wlst-seen-v1';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE).then((cache) =>
            Promise.all(SHELL.map((url) =>
                fetch(url)
                .then((res) => (res.status === 200 || res.status === 404 ? cache.put(url, res) : null))
                .catch(() => null)
            ))
        ).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== location.origin) return;

    if (req.mode === 'navigate') {
        event.respondWith((async() => {
            try {
                const res = await fetch(req);
                if (res.status === 404) {
                    const seen = await caches.open(SEEN_CACHE);
                    await seen.put(new Request('/__seen__' + url.pathname), new Response('1'));
                }
                return res;
            } catch (_) {
                const seen = await caches.open(SEEN_CACHE);
                if (await seen.match('/__seen__' + url.pathname)) {
                    const page = await caches.match('/404.html');
                    if (page) return new Response(await page.text(), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
                }
                return Response.error();
            }
        })());
        return;
    }

    if (SHELL.includes(url.pathname)) {
        event.respondWith(fetch(req).catch(() => caches.match(req)));
    }
});