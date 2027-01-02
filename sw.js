// Offline cache for the app shell. tools/bump.mjs updates VERSION and the ?v= numbers.
const VERSION = 'spudillion-v90';
const V = '?v=90';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'css/style.css' + V, 'css/fonts/Jersey10.ttf',
  ...['main', 'ui', 'coui', 'petui', 'petgame', 'shedgame', 'tractorgame', 'minigames', 'namecheck', 'commune', 'icons', 'fx', 'life', 'title', 'native', 'pixelfont', 'themes', 'shop', 'cloud', 'notify', 'alerts', 'tutorial', 'i18n', 'lang', 'lang_es', 'lang_pt', 'lang_de', 'lang_id', 'lang_ru', 'lang_hi', 'lang_ja', 'lang_ko', 'lang_zh', 'names', 'state', 'data', 'sprites', 'daynight', 'util', 'audio', 'leaderboard', 'fair', 'fairsave', 'orderssave', 'orders', 'treatsave', 'fairui', 'ordersui', 'heirloom', 'heirui', 'guide'].map((m) => `js/${m}.js${V}`)];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the HTTP cache so the new version never precaches old files
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Network first (revalidated, so a page never mixes versions), cache if offline or after 4s.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const fromCache = () => caches.match(e.request).then((m) => m || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  const net = fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return r;
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout.then((m) => m || net)]).then((r) => r || net));
});
