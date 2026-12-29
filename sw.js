/* R-OUT service worker: appen virker offline, og kortfliser du har set, gemmes til næste gang. */
const SHELL = 'r-out-shell-v57';
const TILES = 'r-out-tiles-v1';
const TRIP = 'r-out-trip-v1'; // "Gør klar til turen" og korridorkortet (ryddes ikke automatisk)
const MAX_TILES = 4000;
const SHELL_FILES = ['./', 'index.html', 'css/app.css', 'js/corridor.js', 'js/app.js', 'js/home.js', 'js/pack.js', 'js/pack-data.js', 'js/pack-models.js', 'js/pack-cloth.js', 'js/pack-bags.js', 'js/pack-items.js', 'js/pack-layout.js', 'js/pack-shop.js', 'js/trees3d.js', 'js/nature3d.js', 'js/walker3d.js', 'js/vendor/three.module.min.js', 'trees/traeer.json', 'trees/tex_0.webp', 'trees/tex_1.webp', 'trees/tex_2.webp', 'trees/tex_3.webp', 'trees/tex_4.webp', 'trees/tex_5.webp', 'trees/tex_6.webp', 'routes/west-highland-way.js', 'routes/oehavsstien.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png'];
const TILE_HOSTS = /(arcgisonline\.com|arcgis\.com|openfreemap\.org|mapterhorn\.com|wikimedia\.org|unpkg\.com|fonts\.(googleapis|gstatic)\.com)/;

self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('r-out-shell') && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

// oprydning højst hvert 20. sekund (at læse alle gemte fliser ved hver ny flise gjorde kortet langsomt)
let trimTimer = null;
function trim() {
  if (trimTimer) return;
  trimTimer = setTimeout(async () => {
    trimTimer = null;
    const c = await caches.open(TILES); const keys = await c.keys();
    for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
  }, 20000);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && url.pathname.includes('/pkg/') && !/(manifest|hero)\.json$/.test(url.pathname)) { // færdigbygget korridorkort: cache først
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(TRIP).then((c) => c.put(e.request, cp)); } return r; })));
    return;
  }
  if (url.origin === location.origin) { // app-filer: net først (højst 4 sek. ved dårligt signal), cache som reserve
    // spørg altid serveren (no-cache), så en ny version ikke hænger i browserens 10-minutters cache fra GitHub Pages
    const fresh = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(new Request(e.request, { cache: 'no-cache' }));
    const net = fresh.then((r) => { if (r.ok) { const cp = r.clone(); caches.open(SHELL).then((c) => c.put(e.request, cp)); } return r; });
    const slow = new Promise((res) => setTimeout(res, 4000)).then(() => caches.match(e.request)).then((hit) => hit || net);
    e.respondWith(Promise.race([net.catch(() => caches.match(e.request)), slow]));
    return;
  }
  if (TILE_HOSTS.test(url.hostname)) { // fliser og biblioteker: cache først
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(TILES).then((c) => c.put(e.request, cp)).then(trim); }
      return r;
    })));
  }
});
