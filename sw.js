// MindPause service worker: exclusively precaches public static resources.
const REVISION = "1dbdf0aace0cdc1b7d3e";
const FILES = [
  "./assets/pwa/icon-180.png",
  "./assets/pwa/icon-192.png",
  "./assets/pwa/icon-512.png",
  "./css/assistant.css",
  "./css/calm.css",
  "./css/games.css",
  "./css/global.css",
  "./css/notes.css",
  "./css/settings.css",
  "./data/conversation.json",
  "./data/dbt-dialogue.json",
  "./data/dbt.json",
  "./data/games.json",
  "./data/intents-dbt.json",
  "./data/intents.json",
  "./data/resources.json",
  "./games/net/index.html",
  "./games/nonograms/index.html",
  "./games/shared/logic.js",
  "./games/shared/play.css",
  "./games/shared/play.js",
  "./games/sudoku/index.html",
  "./games/untangle/index.html",
  "./index.html",
  "./js/ai/assistant.js",
  "./js/ai/classifier.js",
  "./js/ai/context.js",
  "./js/ai/dbt.js",
  "./js/ai/engine.js",
  "./js/ai/normalize.js",
  "./js/ai/safety.js",
  "./js/ai/tokenizer.js",
  "./js/ai/vectorizer.js",
  "./js/calm.js",
  "./js/games.js",
  "./js/main.js",
  "./js/notes.js",
  "./js/settings.js",
  "./manifest.webmanifest",
  "./pages/assistant.html",
  "./pages/calm.html",
  "./pages/games.html",
  "./pages/notes.html",
  "./pages/settings.html",
  "./pwa-register.js"
];
const ROOT = new URL(self.registration.scope);
const PREFIX = 'mindpause-pwa:' + ROOT.href + ':';
const CACHE = PREFIX + REVISION;
const URLS = new Set(FILES.map(path => new URL(path, ROOT).href));
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        try {
            await cache.addAll([...URLS].map(url => new Request(url, {cache:'reload', credentials:'same-origin'})));
        } catch (error) {
            await caches.delete(CACHE);
            throw error;
        }
    })());
    // Do not skipWaiting: preserve the old, coherent version while it is in use.
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
    url.search = ''; url.hash = '';
    if (url.href === ROOT.href) url.pathname += 'index.html';
    // No dynamic requests, conversations or notes are stored in the Cache API.
    if (!URLS.has(url.href)) {
        event.respondWith(new Response('Recurso no disponible en MindPause.', {status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}}));
        return;
    }
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(url.href);
        if (hit) return hit;
        // A lost cache can be recovered when connected; queries are not forwarded.
        try {
            const response = await fetch(url.href, {credentials:'same-origin'});
            if (response.ok && response.type === 'basic') await cache.put(url.href,response.clone());
            return response;
        } catch (error) {
            return new Response('MindPause necesita completar la descarga inicial con Internet.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
        }
    })());
});
