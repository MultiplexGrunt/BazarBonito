const CACHE_NAME = 'bonito-bazar-shell-v43';
const SHELL_ASSETS = [
    './',
    './index.html',
    './style.css?v=40',
    './app.js?v=43',
    './receiptCanvas.js?v=43',
    './manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(SHELL_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    // No interceptar peticiones externas (Firebase, Google Fonts, Lucide CDN, etc.)
    if (url.origin !== self.location.origin) return;

    // Network-first con respaldo en caché para recibir actualizaciones al instante
    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
