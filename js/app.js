/* R-OUT v0.2 – vandrerute-app med 3D-terræn (demo: West Highland Way)
 * MapLibre GL (kort/3D) + Turf (geometri). Ingen byggetrin.
 *
 * Ét kort med satellit i fuld kvalitet og 3D-terræn. Korridoren om ruten er "scenen":
 * her ses satellitten uforstyrret med højdekurver og relief, mens alt uden for korridoren dæmpes
 * med en maske. Ruten tilpasses rigtige stier via OpenStreetMap-ruteplanlæggeren (fod).
 */
(() => {
  'use strict';

  const ROUTE_ID = new URLSearchParams(location.search).get('route') || 'west-highland-way';
  const EXPORT = new URLSearchParams(location.search).has('export'); // bruges kun, når GitHub bygger korridorkortet
  const PKG_BASE = `pkg/${ROUTE_ID}/`;
  // færdigbyggede data, der ligger ved siden af appen (steder, fotos, højder); null hvis de ikke findes
  async function prebuilt(name) {
    if (EXPORT || !/^https?:$/.test(location.protocol)) return null;
    try { const r = await fetch(PKG_BASE + name); return r.ok ? await r.json() : null; } catch (e) { return null; }
  }
  const ROUTE = window.ROUTES[ROUTE_ID];
  const CACHE_KEY = `r-out:${ROUTE.id}:v1`;
  const ROADS_KEY = `r-out:${ROUTE.id}:roads:v1`;
  const TRAIL_KEY = `r-out:${ROUTE.id}:trail:v1`;
  const DEX_KEY = `r-out:${ROUTE.id}:dex`;
  const STAMP_KEY = `r-out:${ROUTE.id}:stamps`;
  const CATCH_RADIUS_M = 150;
  const POI_SEARCH_M = 250;
  const PROFILE_STEP_KM = 0.2;
  const TERRAIN_EXAGGERATION = 1.3;

  // ---------- typer og ikoner ----------
  const ICON = {
    bed: '<path d="M3 18V7M3 14h18v4M21 14v-1.5a3 3 0 0 0-3-3h-7V14"/><circle cx="7" cy="11" r="1.8"/>',
    tent: '<path d="M2 20h20M5 20L12 5l7 15M12 20l-3-6M12 20l3-6"/>',
    food: '<path d="M7 3v7a2 2 0 0 0 2 2M5 3v5M9 3v5M7 12v9M17 21V3c-2 0-3 3-3 7h3"/>',
    shop: '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.5 11h11L21 7H6.4"/>',
    wc: '<circle cx="7" cy="5" r="1.8"/><path d="M7 8v13M4.5 11h5"/><circle cx="17" cy="5" r="1.8"/><path d="M14 16l3-8 3 8zM16 16v5M18 16v5"/>',
    water: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    view: '<path d="M2 20l7-11 4 6 3-4 6 9z"/><circle cx="17" cy="5.5" r="2"/>',
    memo: '<path d="M10 21V7l2-4 2 4v14M7 21h10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    pint: '<path d="M6 4h10l-1 16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M16 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2.4M6.4 8h9.4"/>'
  };
  const TYPES = {
    sleep:      { label: 'Overnatning',  color: '#c59bd6', icon: 'bed',   group: 'sleep' },
    camp:       { label: 'Camping/bothy', color: '#c59bd6', icon: 'tent',  group: 'sleep' },
    food:       { label: 'Spisested',    color: '#e8a25a', icon: 'food',  group: 'food' },
    shop:       { label: 'Indkøb',       color: '#e7d36a', icon: 'shop',  group: 'shop' },
    toilet:     { label: 'Toilet',       color: '#6fb7e0', icon: 'wc',    group: 'toilet' },
    water:      { label: 'Drikkevand',   color: '#6fb7e0', icon: 'water', group: 'toilet' },
    attraction: { label: 'Attraktion',   color: '#8fd18a', icon: 'star',  group: 'see', collect: true },
    viewpoint:  { label: 'Udsigtspunkt', color: '#8fd18a', icon: 'view',  group: 'see', collect: true },
    memorial:   { label: 'Mindesmærke/historisk', color: '#8fd18a', icon: 'memo', group: 'see', collect: true },
    info:       { label: 'Information',  color: '#b4c3b8', icon: 'info',  group: 'toilet' },
    pub:        { label: 'Post-hike pub', color: '#e0b552', icon: 'pint', group: 'pub', collect: true, catchM: 60 }
  };
  const GROUPS = [
    { id: 'sleep', label: 'Overnatning', color: '#c59bd6' },
    { id: 'food', label: 'Mad', color: '#e8a25a' },
    { id: 'shop', label: 'Indkøb', color: '#e7d36a' },
    { id: 'toilet', label: 'Toilet og vand', color: '#6fb7e0' },
    { id: 'see', label: 'Seværdigheder', color: '#8fd18a' },
    { id: 'pub', label: 'Pubber', color: '#e0b552' }
  ];
  const GRADE_COLORS = ['#55d6f5', '#f2dc5d', '#f0913a', '#e8483f']; // 0–3, 3–8, 8–15, >15 %
  const svg = (name, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${ICON[name]}</svg>`;

  // ---------- hjælpere ----------
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtKm = (km, d = 1) => km.toLocaleString('da-DK', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtM = (m) => Math.round(m).toLocaleString('da-DK');
  const xy = (p) => [p[1], p[0]];                 // [lat,lon] -> [lon,lat]
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function hav(a, b) {
    const R = 6371, t = Math.PI / 180;
    const dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  // Ruter med transport undervejs (fx færge mellem øer) har spring i linjen. Spring længere end jumpKm
  // tæller ikke som gåafstand og tegnes ikke.
  const JUMP = ROUTE.jumpKm || 0;
  const isJump = (a, b) => JUMP > 0 && hav(a, b) > JUMP;
  function cumulative(line) {
    const cum = [0];
    for (let i = 1; i < line.length; i++) { const d = hav(line[i - 1], line[i]); cum.push(cum[i - 1] + (JUMP && d > JUMP ? 0 : d)); }
    return cum;
  }
  function along(line, cum, km) {
    if (km <= 0) return line[0];
    if (km >= cum[cum.length - 1]) return line[line.length - 1];
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < km) lo = mid; else hi = mid; }
    const f = (km - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
    return [line[lo][0] + (line[hi][0] - line[lo][0]) * f, line[lo][1] + (line[hi][1] - line[lo][1]) * f];
  }
  async function fetchJson(url, opts = {}, ms = 30000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { ...opts, signal: ctl.signal });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function overpass(query) {
    const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
    let last;
    for (const ep of endpoints) {
      try {
        return await fetchJson(ep + '?data=' + encodeURIComponent(query), {}, EXPORT ? 180000 : 25000);
      } catch (e) { last = e; }
    }
    throw last || new Error('Overpass utilgængelig');
  }
  let toastTimer;
  function toast(msg, ms = 3200) {
    const el = $('#toast');
    el.textContent = msg; el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  const setMeta = (t) => { $('#routeMeta').textContent = t; };
  const setSource = (t, cls) => { const c = $('#sourceChip'); c.textContent = t; c.className = 'source-chip ' + (cls || ''); };
  const FC = (features) => ({ type: 'FeatureCollection', features });
  // routeF: rutelinjen, delt ved spring (bus/færge). lineF: alle andre linjer (færger, veje, bus), aldrig delt.
  const lineF = (coordsLatLon, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coordsLatLon.map(xy) } });
  const routeF = (coordsLatLon, props = {}) => {
    if (JUMP && coordsLatLon.length > 1) {
      const parts = [[coordsLatLon[0]]];
      for (let i = 1; i < coordsLatLon.length; i++) { if (isJump(coordsLatLon[i - 1], coordsLatLon[i])) parts.push([]); parts[parts.length - 1].push(coordsLatLon[i]); }
      const ok = parts.filter((q) => q.length > 1);
      if (ok.length > 1) return { type: 'Feature', properties: props, geometry: { type: 'MultiLineString', coordinates: ok.map((q) => q.map(xy)) } };
      if (ok.length === 1) coordsLatLon = ok[0];
    }
    return { type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coordsLatLon.map(xy) } };
  };

  // ---------- kortstil ----------
  const DEM = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 15, attribution: 'Terræn: Mapzen/AWS Terrain Tiles' };
  const DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

  // ---------- LiDAR-terræn (Mapterhorn) med korridor-logik ----------
  // Mapterhorn samler åbne højdedata, for Skotland bl.a. regeringens LiDAR (op til ca. 0,5 m).
  // Egen protokol 'rdem://': fliser i høj zoom hentes kun tæt på ruten; ellers bruges en grovere
  // forælderflise. Mangler en flise (huller i LiDAR-dækningen), bruges forælderen forstørret.
  const MTH_URL = (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`;
  const AWS_URL = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  const DEM_SIZE = 512, DEM_MAXZOOM = 16, DEM_COARSE_Z = 13;
  const demCache = new Map();
  async function decodeTerrarium(blob, size) {
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(size, size), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.drawImage(bmp, 0, 0, size, size);
    const d = g.getImageData(0, 0, size, size).data, h = new Float32Array(size * size);
    for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
    return h;
  }
  function loadMth(z, x, y) {
    const k = `${z}/${x}/${y}`;
    if (!demCache.has(k)) {
      demCache.set(k, (async () => {
        try { const r = await fetch(MTH_URL(z, x, y)); if (!r.ok) return null; return await decodeTerrarium(await r.blob(), DEM_SIZE); }
        catch (e) { return null; }
      })());
      if (demCache.size > 40) demCache.delete(demCache.keys().next().value);
    }
    return demCache.get(k);
  }
  function upsampleQuadrant(h, qx, qy) { // forstør en kvart flise til hel flise (bilineær)
    const N = DEM_SIZE, out = new Float32Array(N * N), ox = qx * N / 2, oy = qy * N / 2;
    for (let j = 0; j < N; j++) {
      const sy = oy + j / 2, y0 = Math.min(N - 1, Math.floor(sy)), y1 = Math.min(N - 1, y0 + 1), fy = sy - y0;
      for (let i = 0; i < N; i++) {
        const sx = ox + i / 2, x0 = Math.min(N - 1, Math.floor(sx)), x1 = Math.min(N - 1, x0 + 1), fx = sx - x0;
        const a = h[y0 * N + x0], b = h[y0 * N + x1], c = h[y1 * N + x0], d = h[y1 * N + x1];
        out[j * N + i] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
      }
    }
    return out;
  }
  async function heightsAt(z, x, y) { // fliser med fald-tilbage til forælder
    const h = await loadMth(z, x, y);
    if (h) return h;
    if (z <= 8) return null;
    const p = await heightsAt(z - 1, x >> 1, y >> 1);
    return p ? upsampleQuadrant(p, x & 1, y & 1) : null;
  }
  async function awsHeights(z, x, y) {
    const zz = Math.min(z, 15), sh = z - zz;
    const r = await fetch(AWS_URL(zz, x >> sh, y >> sh));
    let h = await decodeTerrarium(await r.blob(), DEM_SIZE);
    for (let k = sh - 1; k >= 0; k--) h = upsampleQuadrant(h, (x >> k) & 1, (y >> k) & 1);
    return h;
  }
  const tile2lon = (x, z) => x / 2 ** z * 360 - 180;
  const tile2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
  async function encodeTerrarium(h) {
    const N = DEM_SIZE, img = new ImageData(N, N), d = img.data;
    for (let i = 0; i < h.length; i++) {
      const v = Math.max(0, Math.min(65535.99, h[i] + 32768)), r = Math.floor(v / 256), g = Math.floor(v) % 256, b = Math.floor((v - Math.floor(v)) * 256);
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
    }
    const c = new OffscreenCanvas(N, N); c.getContext('2d').putImageData(img, 0, 0);
    return await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer();
  }
  // Findes flisen, sendes den uændret videre (ingen omregning = hurtigt). Kun huller i dækningen
  // udfyldes ved at forstørre en forælderflise.
  const rawCache = new Map();
  maplibregl.addProtocol('rdem', async (params, abort) => {
    const [z, x, y] = params.url.replace('rdem://', '').split('/').map(Number);
    try {
      const r = await fetch(MTH_URL(z, x, y), { signal: abort?.signal });
      if (r.ok) return { data: await r.arrayBuffer() };
    } catch (e) { if (e.name === 'AbortError') throw e; }
    const key = params.url;
    if (!rawCache.has(key)) {
      rawCache.set(key, (async () => {
        let h = null;
        try { h = z > 8 ? await heightsAt(z - 1, x >> 1, y >> 1) : null; if (h) h = upsampleQuadrant(h, x & 1, y & 1); } catch (e) { h = null; }
        if (!h) h = await awsHeights(z, x, y);
        return await encodeTerrarium(h);
      })());
      if (rawCache.size > 120) rawCache.delete(rawCache.keys().next().value);
    }
    return { data: (await rawCache.get(key)).slice(0) };
  });
  const RDEM = { type: 'raster-dem', tiles: ['rdem://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: DEM_SIZE, maxzoom: 14,
    attribution: `Terræn: <a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a> (${ROUTE.demSource || 'bl.a. Scottish Government LiDAR, OGL'})` };

  // Detaljer i korridoren fra OpenStreetMap via OpenFreeMap (gratis, ingen nøgle)
  const OMT = { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © OpenMapTiles, data fra OpenStreetMap' };
  const DETAIL_LAYERS = [
    { id: 'omt-shore', type: 'line', source: 'omt', 'source-layer': 'water', minzoom: 12,
      paint: { 'line-color': '#d8eef8', 'line-opacity': 0.3, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.4, 17, 1] } },
  ];

  const BASE_STYLE = {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: OMT,
      sat: { type: 'raster', tiles: ['rsat://{z}/{x}/{y}'], tileSize: 256, maxzoom: 18, attribution: 'Satellit: Esri World Imagery (Clarity), Maxar, Earthstar Geographics' },
      dem: { ...RDEM },
      hilllo: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10 },
    },
    layers: [
      // reserve under satellitten: naturfarvet kort, så manglende fliser ikke står sorte
      { id: 'under-bg', type: 'background', paint: { 'background-color': '#46553c' } },
      { id: 'under-land', type: 'fill', source: 'omt', 'source-layer': 'landcover',
        paint: { 'fill-color': ['match', ['get', 'class'], 'wood', '#2f4a2a', 'grass', '#5b6a43', 'wetland', '#4d5a48', 'rock', '#6f6a5e', 'farmland', '#6b7448', '#55623f'], 'fill-opacity': 0.9 } },
      { id: 'under-water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#1d3442' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-fade-duration': 150 } },
      // malet oversigtskort: dækker satellitten helt ude og toner ud mellem zoom 8,8 og 10
      { id: 'illu-paper', type: 'background', paint: { 'background-color': '#ebe3cd', 'background-opacity': ['interpolate', ['linear'], ['zoom'], 8.8, 1, 10, 0] } },
      { id: 'illu-land', type: 'fill', source: 'omt', 'source-layer': 'landcover', maxzoom: 10.2,
        paint: { 'fill-color': ['match', ['get', 'subclass'], 'heath', '#d5c0cf', 'bog', '#bcd2c8', 'marsh', '#bcd2c8', 'scree', '#d6cfc2', 'bare_rock', '#d2cabd',
          ['match', ['get', 'class'], 'wood', '#a9c48c', 'grass', '#d9dcab', 'wetland', '#bcd2c8', 'rock', '#d4ccbf', 'farmland', '#e3dfb4', '#e2dcc3']],
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8.8, 0.95, 10, 0] } },
      { id: 'illu-hill', type: 'hillshade', source: 'hilllo', maxzoom: 10.2,
        paint: { 'hillshade-shadow-color': '#5f4e3b', 'hillshade-highlight-color': '#fffaf0', 'hillshade-accent-color': '#7a6650', 'hillshade-illumination-direction': 315,
          'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 8.8, 0.5, 10, 0] } },
      { id: 'illu-water', type: 'fill', source: 'omt', 'source-layer': 'water', maxzoom: 10.2,
        paint: { 'fill-color': '#9dc3d6', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8.8, 1, 10, 0] } },
      { id: 'illu-shore', type: 'line', source: 'omt', 'source-layer': 'water', maxzoom: 10.2,
        paint: { 'line-color': '#6f9db5', 'line-width': 0.8, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8.8, 0.8, 10, 0] } },
      { id: 'illu-park', type: 'line', source: 'omt', 'source-layer': 'park', maxzoom: 10.2,
        paint: { 'line-color': '#5e8a49', 'line-width': 1.4, 'line-dasharray': [3, 2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8.8, 0.7, 10, 0] } },
      ...DETAIL_LAYERS
    ]
  };

  const START_VIEW = ROUTE.view || { center: [ROUTE.start.lon, ROUTE.start.lat], zoom: 8 };
  const mapB = new maplibregl.Map({ container: 'map', style: BASE_STYLE, ...START_VIEW, maxPitch: 65, pixelRatio: Math.min(window.devicePixelRatio || 1, 1.25), fadeDuration: 100, attributionControl: { compact: true } });
  mapB.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  mapB.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
  mapB.on('error', (e) => { const msg = String((e && e.error && e.error.message) || e); if (!/Failed to fetch|404|AbortError|Satellit/.test(msg)) console.warn('Kortfejl:', msg); });
  const ready = (m) => new Promise((r) => (m.loaded() ? r() : m.once('load', r)));
  const mapsReady = ready(mapB);

  const TREES = { api: null, busy: false, vectors: null, env: null };
  // ---------- egne lag (på begge kort, så de også ses inde i korridoren) ----------
  const MASK_STEPS = [0, 40]; // meter uden for korridoren, hvor dæmpningen tager til
  const OVERLAY_SOURCES = ['mask-0', 'mask-1', 'mask-2', 'mask-3', 'walked', 'places', 'stops', 'photos', 'weather', 'towns', 'labels', 'roads', 'water', 'transport', 'corridorEdge', 'segment', 'skip', 'access', 'detour', 'route', 'plan'];
  function addOverlays(m) {
    for (const id of OVERLAY_SOURCES) m.addSource(id, { type: 'geojson', data: FC([]) });
    const w = (a, b) => ['interpolate', ['linear'], ['zoom'], 7, a, 15, b];
    // ruten bliver tyndere jo længere man zoomer ind (stien skal ses under den)
    const rw = (z7, z12, z15, z18) => ['interpolate', ['linear'], ['zoom'], 7, z7, 12, z12, 15, z15, 18, z18];
    for (let k = 0; k < MASK_STEPS.length; k++) m.addLayer({ id: 'mask-' + k, type: 'fill', source: 'mask-' + k,
      paint: { 'fill-color': '#0d1511', 'fill-antialias': false, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0, 11, 0.13, 14, 0.25] } });
    m.addLayer({ id: 'towns-fill', type: 'fill', source: 'towns', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.12 } });
    m.addLayer({ id: 'towns-line', type: 'line', source: 'towns', paint: { 'line-color': '#ffffff', 'line-width': ['match', ['get', 'size'], 'village', 1.5, 2.5], 'line-dasharray': [3, 2] } });
    m.addLayer({ id: 'roads-casing', type: 'line', source: 'roads', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#0d1511', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 15, 0.2], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 3, 12, 5, 16, 4] } });
    m.addLayer({ id: 'roads-line', type: 'line', source: 'roads', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['match', ['get', 'kind'], 'A', '#f4e3a1', '#e8e8e8'], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 0.45], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1.5, 12, 3, 16, 2.2] } });
    m.addLayer({ id: 'water-line', type: 'line', source: 'water', paint: { 'line-color': '#6fb7e0', 'line-width': w(1, 3) } });
    m.addLayer({ id: 'transport-casing', type: 'line', source: 'transport', filter: ['!=', ['get', 'kind'], 'ferry'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#0d1511', 'line-opacity': 0.6, 'line-width': w(4, 8) } });
    m.addLayer({ id: 'transport-train', type: 'line', source: 'transport', filter: ['==', ['get', 'kind'], 'train'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#e8a25a', 'line-width': w(2.5, 5) } });
    m.addLayer({ id: 'transport-bus', type: 'line', source: 'transport', filter: ['==', ['get', 'kind'], 'bus'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#f2c98f', 'line-width': w(2, 4), 'line-dasharray': [2, 1.5] } });
    m.addLayer({ id: 'transport-ferry', type: 'line', source: 'transport', filter: ['==', ['get', 'kind'], 'ferry'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#6fb7e0', 'line-width': w(3, 6), 'line-dasharray': [0.2, 2] } });
    m.addLayer({ id: 'corridor-edge', type: 'line', source: 'corridorEdge', paint: { 'line-color': '#ffffff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0, 12, 0.6], 'line-width': 1, 'line-dasharray': [2, 2] }, layout: { visibility: 'none' } });
    m.addLayer({ id: 'segment-glow', type: 'line', source: 'segment', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#c59bd6', 'line-opacity': 0.75, 'line-width': rw(16, 14, 10, 8), 'line-blur': 1 } });
    m.addLayer({ id: 'route-glow', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#fff4cf', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.15, 13, 0.32, 17, 0.18], 'line-blur': rw(6, 6, 5, 4), 'line-width': rw(18, 16, 12, 9) } });
    m.addLayer({ id: 'route-outer', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#0d1511', 'line-opacity': 0.6, 'line-width': rw(9, 8, 5, 3.5) } });
    m.addLayer({ id: 'route-white', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 14, 1, 17, 0.7], 'line-width': rw(7, 6, 3.5, 2.5) } });
    m.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': rw(4, 3.5, 2, 1.5) } });
    m.addLayer({ id: 'route-walked', type: 'line', source: 'walked', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#c59bd6', 'line-width': rw(4.5, 4, 2.6, 2) } });
    m.addLayer({ id: 'skip-line', type: 'line', source: 'skip', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#e8a25a', 'line-opacity': 0.9, 'line-width': rw(7, 7, 6, 5), 'line-dasharray': [1, 1.2] } });
    m.addLayer({ id: 'detour-line', type: 'line', source: 'detour', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#c59bd6', 'line-opacity': 0.95, 'line-width': rw(4, 4, 4, 3.5), 'line-dasharray': [0.3, 1.6] } });
    m.addLayer({ id: 'route-flow', type: 'line', source: 'route', minzoom: 10, layout: { 'line-join': 'round', 'line-cap': 'butt' },
      paint: { 'line-color': '#ffffff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0, 12, 0.75], 'line-width': rw(1.6, 1.6, 1.1, 0.9), 'line-dasharray': [0.6, 3.4] } });
    // egen plan: gåstykker i lilla, transport stiplet orange, oven på ruten
    m.addLayer({ id: 'plan-walk-edge', type: 'line', source: 'plan', filter: ['==', ['get', 'k'], 'walk'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#1c1030', 'line-opacity': 0.7, 'line-width': rw(9, 9, 8, 7) } });
    m.addLayer({ id: 'plan-walk', type: 'line', source: 'plan', filter: ['==', ['get', 'k'], 'walk'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#c59bd6', 'line-width': rw(5.5, 5.5, 5, 4) } });
    m.addLayer({ id: 'plan-ride', type: 'line', source: 'plan', filter: ['==', ['get', 'k'], 'ride'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#e8a25a', 'line-width': rw(4, 4, 4, 3.5), 'line-dasharray': [1.2, 1.4] } });
    // stoppesteder og steder tegnes af grafikkortet
    m.addLayer({ id: 'stops-sym', type: 'circle', source: 'stops', minzoom: 12.1, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 3.5, 15, 7], 'circle-color': '#eef3ee',
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 9, 2, 15, 3.5], 'circle-stroke-color': ['match', ['get', 'kind'], 'ferry', '#6fb7e0', '#e8a25a'], 'circle-pitch-alignment': 'viewport' } });
    m.addLayer({ id: 'access-sym', type: 'circle', source: 'access', minzoom: 12.1, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 4.5, 15, 9], 'circle-color': ['match', ['get', 'kind'], 'ferry', '#6fb7e0', 'train', '#e8a25a', '#f2c98f'],
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 8, 2, 15, 3], 'circle-stroke-color': '#16241d', 'circle-pitch-alignment': 'viewport' } });
    m.addLayer({ id: 'access-label', type: 'symbol', source: 'access', minzoom: 12.1, layout: { 'text-field': ['get', 'place'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'left', 'text-offset': [1, 0], 'text-optional': true },
      paint: { 'text-color': '#f2c98f', 'text-halo-color': '#16241d', 'text-halo-width': 2 } });
    m.addLayer({ id: 'weather-sym', type: 'symbol', source: 'weather', layout: { visibility: 'none', 'icon-image': ['get', 'icon'], 'icon-size': 0.9, 'icon-anchor': 'bottom', 'icon-offset': [0, -6],
      'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-anchor': 'top', 'text-offset': [0, -0.4], 'icon-allow-overlap': true, 'text-allow-overlap': true },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#16241d', 'text-halo-width': 2 } });
    m.addLayer({ id: 'photos-sym', type: 'symbol', source: 'photos', minzoom: 13.8, layout: { visibility: 'none', 'icon-image': 'cam', 'icon-size': 0.85, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-pitch-alignment': 'viewport' } });
    m.addLayer({ id: 'places-sym', type: 'symbol', source: 'places', layout: { 'icon-image': ['get', 'img'], 'icon-size': ['case', ['get', 'small'], 0.72, 1],
      'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['case', ['get', 'small'], 1, 0], 'icon-pitch-alignment': 'viewport', 'icon-anchor': 'center' } });
    // navne på søer og bjergtoppe med højde
    // navne tegnes af grafikkortet (hurtigt) i stedet for som HTML-elementer
    m.addLayer({ id: 'road-labels', type: 'symbol', source: 'roads', minzoom: 8,
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['concat', ['get', 'ref'], '  ', ['get', 'name']], 'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 14, 12], 'text-max-angle': 30 },
      paint: { 'text-color': ['match', ['get', 'kind'], 'A', '#f4d03f', '#ffffff'], 'text-halo-color': ['match', ['get', 'kind'], 'A', '#1f6b3a', '#333333'], 'text-halo-width': 2.2 } });
    m.addLayer({ id: 'stage-labels', type: 'symbol', source: 'labels', filter: ['==', ['get', 'kind'], 'stage'],
      layout: { 'text-field': ['get', 'text'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-anchor': 'left', 'text-offset': [0.9, 0] },
      paint: { 'text-color': '#eef3ee', 'text-halo-color': '#16241d', 'text-halo-width': 2 } });
    m.addLayer({ id: 'town-labels', type: 'symbol', source: 'labels', filter: ['==', ['get', 'kind'], 'town'],
      layout: { 'text-field': ['get', 'text'], 'text-font': ['Noto Sans Bold'], 'text-size': ['match', ['get', 'size'], 'city', 20, 'town', 16, 13], 'text-allow-overlap': false },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#000000', 'text-halo-width': 1.8, 'text-halo-blur': 0.5 } });
    m.addLayer({ id: 'omt-water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', minzoom: 10,
      layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Noto Sans Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 15, 15], 'text-letter-spacing': 0.08, 'symbol-placement': ['match', ['geometry-type'], 'LineString', 'line', 'point'] },
      paint: { 'text-color': '#d6efff', 'text-halo-color': '#0d2a3a', 'text-halo-width': 1.4 } });
    m.addLayer({ id: 'omt-peaks', type: 'symbol', source: 'omt', 'source-layer': 'mountain_peak', minzoom: 11, filter: ['has', 'ele'],
      layout: { 'text-field': ['format', ['coalesce', ['get', 'name:en'], ['get', 'name']], {}, '\n', {}, ['concat', ['to-string', ['get', 'ele']], ' m'], { 'font-scale': 0.85 }],
        'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.4], 'icon-allow-overlap': false },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#1d2a22', 'text-halo-width': 1.4 } });
  }
  function setData(id, data) {
    const src = mapB.getSource(id); if (src) src.setData(data);
  }
  function setVis(layerIds, on) {
    for (const id of layerIds) if (mapB.getLayer(id)) mapB.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  }

  // ---------- tilstand ----------
  const S = {
    line: [], cum: [], total: 0, profile: [], source: '', simple: null, simpleLen: 0, corridor: null,
    corridorM: 50, userCorridor: false, places: [], water: [], dex: new Set(store.get(DEX_KEY) || []),
    roads: (ROUTE.roads || []).map((r) => ({ ...r, snapped: false })),
    transport: ROUTE.transport.map((t) => ({ ...t })),
    on: { detail: true, photos: true, weather: true, illu: true, flow: false, pathdetail: true, roads: true, towns: true, transport: true, places: true, slope: true, water: true, d3: false, trees: true, nature: true },
    groupOn: Object.fromEntries(GROUPS.map((g) => [g.id, true])),
    stamps: new Set(store.get(`r-out:${ROUTE.id}:stamps`) || []), me: null, follow: false, watchId: null, demoTimer: null, demoKm: 0, lastPos: null
  };
  const markers = { towns: [], roadLabels: [], stages: [], stops: [], places: [] };
  const clearMarkers = (k) => { markers[k].forEach((mk) => mk.remove()); markers[k] = []; visSig = ''; };
  function htmlMarker(html, latlon, opts = {}) {
    const el = document.createElement('div');
    el.innerHTML = html;
    const node = el.firstElementChild;
    const mk = new maplibregl.Marker({ element: node, anchor: opts.anchor || 'center', offset: opts.offset });
    mk.setLngLat(xy(latlon)).addTo(mapB);
    if (opts.onClick) node.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(); });
    return mk;
  }

  // ---------- rutegeometri ----------
  const pointAtKm = (km) => along(S.line, S.cum, km);
  function chainSegments(segs, start) {
    if (!segs.length) return [];
    const used = new Array(segs.length).fill(false);
    let best = 0, bd = Infinity, rev = false;
    segs.forEach((s, i) => {
      const a = hav(s[0], start), b = hav(s[s.length - 1], start);
      if (a < bd) { bd = a; best = i; rev = false; }
      if (b < bd) { bd = b; best = i; rev = true; }
    });
    let line = rev ? segs[best].slice().reverse() : segs[best].slice();
    used[best] = true;
    for (;;) {
      const end = line[line.length - 1];
      let bi = -1, bdist = Infinity, br = false;
      for (let i = 0; i < segs.length; i++) {
        if (used[i]) continue;
        const s = segs[i];
        const a = hav(end, s[0]), b = hav(end, s[s.length - 1]);
        if (a < bdist) { bdist = a; bi = i; br = false; }
        if (b < bdist) { bdist = b; bi = i; br = true; }
      }
      if (bi < 0 || bdist > 1.5) break;
      used[bi] = true;
      const s = br ? segs[bi].slice().reverse() : segs[bi];
      line = line.concat(bdist < 0.002 ? s.slice(1) : s);
    }
    return line;
  }
  const relSelector = () => `rel["route"~"${ROUTE.osm.routeTypes}"]["name"="${ROUTE.osm.relationName}"]->.top;rel(r.top)->.subs;(.top;.subs;)->.rels;`;
  async function fetchOsmRoute() {
    const data = await overpass(`[out:json][timeout:60];${relSelector()}.rels out geom;`);
    const segs = [], seen = new Set();
    for (const el of data.elements) {
      if (el.type !== 'relation') continue;
      for (const m of el.members || []) {
        if (m.type !== 'way' || !m.geometry || seen.has(m.ref)) continue;
        if (/alternative|excursion|approach|connection|link/.test(m.role || '')) continue;
        seen.add(m.ref);
        segs.push(m.geometry.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6)]));
      }
    }
    const line = chainSegments(segs, [ROUTE.start.lat, ROUTE.start.lon]);
    const len = cumulative(line).pop() || 0;
    if (len < ROUTE.officialKm * 0.75) throw new Error(`OSM-ruten er ufuldstændig (${len.toFixed(0)} km)`);
    return line;
  }
  function resample(stepKm) {
    const out = [];
    for (let d = 0; d < S.total; d += stepKm) out.push({ d, p: pointAtKm(d) });
    out.push({ d: S.total, p: S.line[S.line.length - 1] });
    return out;
  }
  function fallbackEle(p) {
    let best = 0, bd = Infinity;
    for (const f of ROUTE.fallbackLine) { const d = hav(p, f); if (d < bd) { bd = d; best = f[2]; } }
    return best;
  }
  // højder direkte fra terrænfliserne (Mapterhorn LiDAR), når Open-Meteo ikke svarer
  async function elevationFromDem(samples) {
    const z = 13, n = 2 ** z, out = [];
    for (const smp of samples) {
      const [lat, lon] = smp.p, fx = (lon + 180) / 360 * n, r = lat * Math.PI / 180, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
      const x = Math.floor(fx), y = Math.floor(fy);
      const h = await heightsAt(z, x, y);
      if (!h) { out.push(null); continue; }
      const px = Math.min(DEM_SIZE - 1, Math.floor((fx - x) * DEM_SIZE)), py = Math.min(DEM_SIZE - 1, Math.floor((fy - y) * DEM_SIZE));
      out.push(Math.round(h[py * DEM_SIZE + px]));
    }
    return out;
  }
  async function fetchElevation(samples) {
    try { return await fetchElevationOM(samples); }
    catch (e) { console.warn('Open-Meteo svarer ikke, bruger terrænfliserne:', String(e).slice(0, 80)); return elevationFromDem(samples); }
  }
  async function fetchElevationOM(samples) {
    const eles = [];
    for (let i = 0; i < samples.length; i += 100) {
      const chunk = samples.slice(i, i + 100);
      const lat = chunk.map((s) => s.p[0].toFixed(5)).join(',');
      const lon = chunk.map((s) => s.p[1].toFixed(5)).join(',');
      let r = null;
      for (let tries = 0; tries < 5 && !r; tries++) {
        try { r = await fetchJson(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`, {}, 20000); }
        catch (e) { if (tries === 4 || !/429|Failed|abort/i.test(String(e))) throw e; await new Promise((res) => setTimeout(res, 4000 * (tries + 1))); }
      }
      eles.push(...r.elevation);
      if (EXPORT) await new Promise((res) => setTimeout(res, 1200));
    }
    return eles;
  }
  function smooth(arr, w = 2) {
    return arr.map((_, i) => {
      let s = 0, n = 0;
      for (let j = Math.max(0, i - w); j <= Math.min(arr.length - 1, i + w); j++) { s += arr[j]; n++; }
      return s / n;
    });
  }
  function gradeAt(km) {
    const P = S.profile; if (P.length < 3) return 0;
    const i = Math.min(P.length - 1, Math.max(0, Math.round(km / PROFILE_STEP_KM)));
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dist = (b.d - a.d) * 1000;
    return dist > 0 ? ((b.ele - a.ele) / dist) * 100 : 0;
  }
  function eleAt(km) {
    const P = S.profile; if (!P.length) return 0;
    return P[Math.min(P.length - 1, Math.max(0, Math.round(km / PROFILE_STEP_KM)))].ele;
  }
  const gradeClass = (g) => { const a = Math.abs(g); return a < 3 ? 0 : a < 8 ? 1 : a < 15 ? 2 : 3; };

  // ---------- korridor ----------
  function buildCorridor() {
    const ls = routeF(S.line);
    S.simple = turf.simplify(ls, { tolerance: 0.00004, highQuality: false });
    S.simpleLen = turf.length(S.simple, { units: 'kilometers' });
    S.corridor = turf.buffer(S.simple, S.corridorM / 1000, { units: 'kilometers', steps: 4 });
    setData('corridorEdge', S.corridor);
    S.maskRings = MASK_STEPS.map((d) => (d ? turf.buffer(S.simple, (S.corridorM + d) / 1000, { units: 'kilometers', steps: 3 }) : S.corridor));
    updateMask();
  }
  function updateMask() {
    MASK_STEPS.forEach((d, k) => setData('mask-' + k, S.on.detail && S.maskRings ? turf.mask(S.maskRings[k]) : FC([])));
  }

  function locate(lat, lon) {
    if (!S.simple) return { km: 0, off: Infinity };
    const np = turf.nearestPointOnLine(S.simple, turf.point([lon, lat]), { units: 'kilometers' });
    const km = np.properties.location * (S.total / (S.simpleLen || S.total));
    return { km, off: np.properties.dist * 1000 };
  }

  // ---------- tegning ----------
  function drawRoute() {
    if (!S.on.slope || !S.profile.length) { setData('route', FC([routeF(S.line, { color: GRADE_COLORS[0] })])); return; }
    const feats = [];
    let run = [S.line[0]], cls = gradeClass(gradeAt(0));
    for (let i = 1; i < S.line.length; i++) {
      const c = gradeClass(gradeAt(S.cum[i]));
      run.push(S.line[i]);
      if (c !== cls || i === S.line.length - 1) { feats.push(routeF(run, { color: GRADE_COLORS[cls] })); run = [S.line[i]]; cls = c; }
    }
    setData('route', FC(feats));
  }
  function stageBounds() {
    const scale = S.total / ROUTE.officialKm;
    let acc = 0;
    return ROUTE.stages.map((st) => { const a = acc; acc += st.km; return { ...st, a: a * scale, b: acc * scale, offA: a, offB: acc }; });
  }
  const labelFeats = { town: [], stage: [] };
  function drawStages() {
    const st = stageBounds();
    const pts = [{ name: st[0].from, km: 0, off: 0 }, ...st.map((s) => ({ name: s.to, km: s.b, off: s.offB }))];
    labelFeats.stage = pts.map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: xy(pointAtKm(p.km)) }, properties: { kind: 'stage', text: `${p.name} · ${fmtKm(p.off, 0)} km` } }));
    setData('labels', FC([...labelFeats.town, ...labelFeats.stage]));
    applyVisibility();
  }
  function drawTowns() {
    labelFeats.town = (ROUTE.towns || []).map((t) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [t.lon, t.lat] }, properties: { kind: 'town', size: t.size, text: t.name } }));
    setData('labels', FC([...labelFeats.town, ...labelFeats.stage]));
    setData('towns', FC((ROUTE.towns || []).map((t) => turf.circle([t.lon, t.lat], t.r, { steps: 48, units: 'kilometers', properties: { size: t.size } }))));
    applyVisibility();
  }
  function drawRoads() {
    setData('roads', FC(S.roads.map((r) => lineF(r.path, { kind: r.ref[0], ref: r.ref, name: r.name }))));
    applyRoadVisibility();
  }
  // ---------- hvad der vises ved hvilken zoom ----------
  // Styres af målestokken nederst til højre (hvad ca. 100 px svarer til), så det passer med det, man ser:
  // far:  målestok over 15 km   -> kun rute, større byer og hovedveje (A-veje)
  // mid:  målestok 3–15 km      -> + landsbyer, mindre veje, etaper, transport, vandløb
  // near: målestok 3 km og ned  -> + steder (overnatning, mad, toiletter, campsites, seværdigheder)
  const LOD_FAR_M = 15000, LOD_NEAR_M = 1000; // 'near' = målestokken viser 500 m eller mindre
  let lodLevel = null;
  function currentLod() { const bar = metersPerPixel() * 100; return bar > LOD_FAR_M ? 'far' : bar > LOD_NEAR_M ? 'mid' : 'near'; }
  function showMarkers(list, on) {
    for (const m of list) { const attached = !!m.getElement().parentNode; if (on && !attached) m.addTo(mapB); else if (!on && attached) m.remove(); }
  }
  let visSig = '';
  function applyVisibility() {
    if (!started) return;
    const lod = currentLod();
    const sig = [lod, S.on.towns, S.on.roads, S.on.transport, S.on.water, S.on.places, S.on.photos, S.on.weather].join('|');
    if (sig === visSig) return;
    visSig = sig; lodLevel = lod;
    const far = lod === 'far';
    // byer
    setVis(['towns-fill', 'towns-line', 'town-labels'], S.on.towns);
    const townFilter = far ? ['!=', ['get', 'size'], 'village'] : null;
    for (const id of ['towns-fill', 'towns-line']) if (mapB.getLayer(id)) mapB.setFilter(id, townFilter);
    if (mapB.getLayer('town-labels')) mapB.setFilter('town-labels', far ? ['all', ['==', ['get', 'kind'], 'town'], ['!=', ['get', 'size'], 'village']] : ['==', ['get', 'kind'], 'town']);
    // veje
    setVis(['roads-casing', 'roads-line', 'road-labels'], S.on.roads);
    const roadFilter = far ? ['==', ['get', 'kind'], 'A'] : null;
    for (const id of ['roads-casing', 'roads-line', 'road-labels']) if (mapB.getLayer(id)) mapB.setFilter(id, roadFilter);
    // transport, etaper, vandløb
    setVis(['transport-casing', 'transport-train', 'transport-bus', 'transport-ferry'], S.on.transport && !far);
    setVis(['stops-sym', 'access-sym', 'access-label', 'skip-line'], S.on.transport && !far);
    setVis(['detour-line'], !far);
    setVis(['stage-labels'], !far);
    setVis(['water-line'], S.on.water && !far);
    // steder kun tæt på
    setVis(['places-sym'], S.on.places && lod === 'near');
    setVis(['photos-sym'], S.on.photos && lod === 'near');
    setVis(['weather-sym'], S.on.weather && lod === 'mid');
    const waiting = S.on.places && lod !== 'near';
    $('#chipPlaces').classList.toggle('waiting', waiting);
    $('#chipPlaces').textContent = waiting ? 'Steder (zoom ind)' : 'Steder';
  }
  mapB.on('zoomend', applyVisibility);
  mapB.on('pitchend', applyVisibility);
  function applyRoadVisibility() { applyVisibility(); }
  function drawTransport() {
    const feats = [];
    for (const t of S.transport) feats.push(lineF(t.path, { kind: t.kind, id: t.id, name: t.name }));
    for (const f of ROUTE.ferries) for (const p of [f.path, f.path2].filter(Boolean)) feats.push(lineF(p, { kind: 'ferry', id: f.id, name: f.name }));
    setData('transport', FC(feats));
    const stops = [];
    for (const t of S.transport) for (const [n, la, lo] of t.stops) stops.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lo, la] }, properties: { kind: t.kind, id: t.id, name: `${n} (${t.kind === 'train' ? 'station' : 'stoppested'})` } });
    for (const f of ROUTE.ferries) for (const [n, la, lo] of f.ends) stops.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lo, la] }, properties: { kind: 'ferry', id: f.id, name: n } });
    setData('stops', FC(stops));
    visSig = '';
    applyTransportVisibility();
  }
  function applyTransportVisibility() { applyVisibility(); }
  function drawWater() {
    setData('water', FC(S.water.map((w) => lineF(w.g, { name: w.name || '' }))));
    applyVisibility();
  }
  function poiHtml(p) {
    const t = TYPES[p.type];
    const found = t.collect && S.dex.has(p.key);
    return `<div class="poi ${p.src === 'osm' ? 'small' : ''} ${found ? 'found' : ''}" style="background:${t.color}" title="${esc(p.name)}">${svg(t.icon)}</div>`;
  }
  // ikonerne tegnes én gang som billeder til grafikkortet
  let poiImagesReady = null;
  function ensurePoiImages() {
    if (poiImagesReady) return poiImagesReady;
    const R = 2, S0 = 30 * R;
    const make = (type, found) => new Promise((resolve) => {
      const t = TYPES[type];
      const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${16 * R}" height="${16 * R}" fill="none" stroke="#16241d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t.icon]}</svg>`;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = S0 + 8 * R; const g = c.getContext('2d'), m = c.width / 2;
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(m, m + R, S0 / 2 + R, 0, Math.PI * 2); g.fill();
        if (found) { g.fillStyle = '#c59bd6'; g.beginPath(); g.arc(m, m, S0 / 2 + 3.5 * R, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#16241d'; g.beginPath(); g.arc(m, m, S0 / 2, 0, Math.PI * 2); g.fill();
        g.fillStyle = t.color; g.beginPath(); g.arc(m, m, S0 / 2 - 2 * R, 0, Math.PI * 2); g.fill();
        g.drawImage(img, m - 8 * R, m - 8 * R);
        const name = `poi-${type}${found ? '-found' : ''}`;
        if (!mapB.hasImage(name)) mapB.addImage(name, g.getImageData(0, 0, c.width, c.height), { pixelRatio: R });
        resolve();
      };
      img.onerror = () => resolve();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTxt);
    });
    const jobs = [];
    for (const type of Object.keys(TYPES)) { jobs.push(make(type, false)); if (TYPES[type].collect) jobs.push(make(type, true)); }
    poiImagesReady = Promise.all(jobs);
    return poiImagesReady;
  }
  async function drawPlaces() {
    await ensurePoiImages();
    const feats = [];
    if (S.on.places) S.places.forEach((p, i) => {
      if (!S.groupOn[TYPES[p.type].group]) return;
      const found = TYPES[p.type].collect && S.dex.has(p.key);
      feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { i, img: `poi-${p.type}${found ? '-found' : ''}`, small: p.src === 'osm', name: p.name } });
    });
    setData('places', FC(feats));
    visSig = '';
    applyVisibility();
  }

  // ---------- veje og bus langs rigtige veje (OSRM) ----------
  async function osrm(via) {
    const coords = via.map((p) => `${p[1].toFixed(5)},${p[0].toFixed(5)}`).join(';');
    const r = await fetchJson(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`, {}, 20000);
    if (r.code !== 'Ok' || !r.routes?.length) throw new Error('OSRM: ' + r.code);
    const simp = turf.simplify(turf.lineString(r.routes[0].geometry.coordinates), { tolerance: 0.00015 });
    return simp.geometry.coordinates.map((c) => [+c[1].toFixed(5), +c[0].toFixed(5)]);
  }
  async function snapRoadsAndBuses() {
    const cache = store.get(ROADS_KEY) || {};
    const jobs = [...S.roads.filter((r) => r.via), ...S.transport.filter((t) => t.kind === 'bus' && t.via)];
    let changed = false, failed = 0;
    for (const j of jobs) {
      if (cache[j.id]) { j.path = cache[j.id]; j.snapped = true; changed = true; continue; }
      try { j.path = await osrm(j.via); j.snapped = true; cache[j.id] = j.path; changed = true; await sleep(1100); }
      catch (e) { failed++; console.warn('Vejforløb:', j.id, e); }
    }
    if (changed) { store.set(ROADS_KEY, cache); drawRoads(); drawTransport(); }
    if (failed) toast('Nogle veje vises som skitse, fordi ruteplanlæggeren ikke svarede.');
  }

  // ---------- ruten tilpasset rigtige stier (OSRM fod-profil) ----------
  // Den indbyggede rute er håndsatte punkter ca. hver 1,5 km. Hvert stykke mellem to punkter
  // ruteplanlægges til fods, så linjen følger stier og veje i OpenStreetMap og ikke går over vand.
  // Et stykke, hvor ruteplanlæggeren foreslår en stor omvej, beholdes som lige linje.
  async function snapTrail(onProgress) {
    const wp = ROUTE.fallbackLine.map((p) => [p[0], p[1]]);
    const CH = 8, out = [];
    let good = 0, legs = 0;
    for (let i = 0; i < wp.length - 1; i += CH - 1) {
      const chunk = wp.slice(i, i + CH);
      const coords = chunk.map((p) => `${p[1].toFixed(5)},${p[0].toFixed(5)}`).join(';');
      let r = null;
      try { r = await fetchJson(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${coords}?overview=false&steps=true&geometries=geojson`, {}, 25000); }
      catch (e) { console.warn('Sti-tilpasning:', e); }
      for (let k = 0; k < chunk.length - 1; k++) {
        legs++;
        const a = chunk[k], b = chunk[k + 1], straight = hav(a, b);
        const leg = r?.routes?.[0]?.legs?.[k];
        let seg = null;
        if (leg && leg.distance / 1000 < Math.max(straight * 2.2, straight + 0.8)) {
          seg = [];
          for (const st of leg.steps) for (const c of st.geometry.coordinates) seg.push([+c[1].toFixed(6), +c[0].toFixed(6)]);
          if (seg.length >= 2) good++; else seg = null;
        }
        if (!seg) seg = [a, b];
        if (out.length && hav(out[out.length - 1], seg[0]) < 0.002) seg = seg.slice(1);
        out.push(...seg);
      }
      if (onProgress) onProgress(Math.min(1, (i + CH) / wp.length));
      await sleep(700);
    }
    if (good < legs * 0.6) throw new Error(`Kun ${good} af ${legs} stykker kunne tilpasses`);
    const simp = turf.simplify(turf.lineString(out.map(xy)), { tolerance: 0.00001 });
    return { line: simp.geometry.coordinates.map((c) => [c[1], c[0]]), good, legs };
  }

  // ---------- OSM-steder og vandløb ----------
  function osmType(t) {
    if (t.amenity === 'toilets') return 'toilet';
    if (t.amenity === 'drinking_water' || t.amenity === 'water_point') return 'water';
    if (/^(pub|bar)$/.test(t.amenity)) return 'pub';
    if (/^(restaurant|cafe|fast_food)$/.test(t.amenity)) return 'food';
    if (t.shop) return 'shop';
    if (/^(camp_site|wilderness_hut|alpine_hut|caravan_site)$/.test(t.tourism) || (t.amenity === 'shelter' && t.shelter_type === 'basic_hut')) return 'camp';
    if (/^(hotel|hostel|guest_house|chalet|apartment|motel)$/.test(t.tourism)) return 'sleep';
    if (t.tourism === 'viewpoint' || t.natural === 'peak') return 'viewpoint';
    if (t.historic) return 'memorial';
    if (t.tourism === 'attraction' || t.tourism === 'museum' || t.natural === 'waterfall' || t.waterway === 'waterfall') return 'attraction';
    if (t.tourism === 'information' && t.information === 'office') return 'info';
    return null;
  }
  // steder: færdigbygget fil > gemt kopi på enheden > Overpass
  async function loadExtras() {
    const pre = await prebuilt('places.json');
    if (pre && pre.places) return pre;
    const kvKey = `extras:${ROUTE.id}`;
    let cached = null; try { cached = window.RoutCorridor && await RoutCorridor.kv.get(kvKey); } catch (e) { cached = null; }
    if (cached && Date.now() - cached.at < 14 * 864e5) return cached;
    try {
      const fresh = await fetchOsmExtras();
      try { if (window.RoutCorridor) RoutCorridor.kv.put(kvKey, { ...fresh, at: Date.now() }); } catch (e) { /* ignorer */ }
      return fresh;
    } catch (e) { if (cached) return cached; throw e; }
  }
  async function fetchOsmExtras() {
    const r = POI_SEARCH_M;
    const q = `[out:json][timeout:90];${relSelector()}way(r.rels)->.w;(
      nwr(around.w:${r})["tourism"~"^(hotel|hostel|guest_house|chalet|apartment|camp_site|wilderness_hut|alpine_hut|caravan_site|viewpoint|attraction|museum|information)$"];
      nwr(around.w:${r})["amenity"~"^(restaurant|cafe|pub|fast_food|bar|toilets|drinking_water|water_point|shelter)$"];
      nwr(around.w:${r})["shop"~"^(supermarket|convenience|outdoor|general|bakery|chemist)$"];
      nwr(around.w:${r})["historic"~"^(memorial|monument|castle|ruins|archaeological_site|wayside_cross|milestone|battlefield|fort)$"];
      nwr(around.w:${r})["natural"~"^(peak|waterfall)$"]["name"];
    );out center tags;
    way(around.w:60)["waterway"~"^(river|stream|canal)$"];out geom;`;
    const data = await overpass(q);
    const places = [], water = [];
    for (const el of data.elements) {
      const t = el.tags || {};
      if (t.waterway && el.geometry) { water.push({ g: el.geometry.map((p) => [+p.lat.toFixed(5), +p.lon.toFixed(5)]), name: t.name || '' }); continue; }
      const type = osmType(t);
      if (!type) continue;
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
      if (lat == null) continue;
      if (!t.name && !/toilet|water|camp|viewpoint/.test(type)) continue;
      places.push({ name: t.name || TYPES[type].label, type, lat, lon, tags: t, osm: `${el.type}/${el.id}` });
    }
    return { places, water };
  }
  function mergePlaces(osmPlaces) {
    const curated = ROUTE.places.map((p, i) => ({ ...p, src: 'curated', key: `c${i}` }));
    // post-hike pubs: position rettes til OpenStreetMap, hvis puben findes der under samme navn
    const used = new Set();
    for (const [i, pb] of (ROUTE.pubs || []).entries()) {
      const p = { ...pb, type: 'pub', src: 'curated', key: `pub${i}` };
      const m = pb.match && osmPlaces.find((o) => !used.has(o.osm) && pb.match.test(o.name) && hav([o.lat, o.lon], [pb.lat, pb.lon]) < 1.5);
      if (m) { p.lat = m.lat; p.lon = m.lon; p.tags = m.tags; p.osm = m.osm; used.add(m.osm); }
      curated.push(p);
    }
    const out = [...curated];
    for (const o of osmPlaces) {
      if (used.has(o.osm)) continue;
      const dup = curated.some((c) => TYPES[c.type].group === TYPES[o.type].group && hav([c.lat, c.lon], [o.lat, o.lon]) < 0.08);
      if (!dup) out.push({ ...o, src: 'osm', key: o.osm });
    }
    for (const p of out) { const l = locate(p.lat, p.lon); p.km = l.km; p.off = l.off; }
    out.sort((a, b) => a.km - b.km);
    S.places = out;
  }

  // ---------- billeder ----------
  const stripHtml = (h) => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.trim(); };
  async function commonsNear(lat, lon, radius) {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${lat}%7C${lon}&ggsradius=${radius}&ggsnamespace=6&ggslimit=10&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=800`;
    const r = await fetchJson(u, {}, 12000);
    return Object.values(r.query?.pages || {})
      .filter((p) => p.imageinfo?.[0]?.thumburl && /\.(jpe?g|png|webp)$/i.test(p.title))
      .map((p) => { const ii = p.imageinfo[0], m = ii.extmetadata || {}; return { src: ii.thumburl, page: ii.descriptionurl, credit: `${stripHtml(m.Artist?.value) || 'Ukendt'} · ${m.LicenseShortName?.value || ''}` }; });
  }
  let detailToken = 0;
  async function loadGallery(p, token) {
    const gal = $('#detailGallery');
    gal.innerHTML = '<div class="loading">Henter billeder fra Wikimedia Commons…</div>';
    const imgs = []; let extract = '';
    const wiki = p.wiki ? wikiRef(p.wiki) : (p.tags?.wikipedia ? p.tags.wikipedia.split(':') : null);
    if (wiki && wiki.length >= 2) {
      try {
        const s = await fetchJson(`https://${wiki[0]}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wiki.slice(1).join(':'))}`, {}, 12000);
        const img = s.thumbnail?.source || s.originalimage?.source;
        if (img) imgs.push({ src: img, page: s.content_urls?.desktop?.page, credit: 'Wikipedia' });
        extract = s.extract || '';
      } catch (e) { /* ignorer */ }
    }
    if (p.tags?.wikimedia_commons?.startsWith('File:')) {
      const f = p.tags.wikimedia_commons.slice(5);
      imgs.push({ src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=800`, page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}`, credit: 'Wikimedia Commons' });
    }
    try { imgs.push(...await commonsNear(p.lat, p.lon, TYPES[p.type].collect ? 400 : 150)); } catch (e) { /* offline */ }
    if (token !== detailToken) return;
    const seen = new Set(); const uniq = imgs.filter((i) => !seen.has(i.src) && seen.add(i.src));
    gal.innerHTML = uniq.length
      ? uniq.slice(0, 10).map((i) => `<figure><img src="${esc(i.src)}" alt="${esc(p.name)}" loading="lazy"><figcaption><a href="${esc(i.page || '#')}" target="_blank" rel="noopener">${esc(i.credit)}</a></figcaption></figure>`).join('')
      : '<div class="loading">Ingen billeder fundet i nærheden.</div>';
    if (extract && !p.text) $('#detailText').textContent = extract;
    else if (extract) $('#detailExtra').insertAdjacentHTML('beforeend', `<div>${esc(extract)}</div>`);
  }

  // ---------- kamera ----------
  const wide = () => window.innerWidth >= 900;
  const fitPadding = () => (wide() ? { top: 120, bottom: 40, left: document.body.classList.contains('panel-open') ? 470 : 80, right: 80 } : { top: 80, bottom: 180, left: 30, right: 70 });
  function fit(latlons, maxZoom = 14) {
    const b = new maplibregl.LngLatBounds();
    latlons.forEach((p) => b.extend(xy(p)));
    mapB.fitBounds(b, { padding: fitPadding(), maxZoom, duration: 800 });
  }

  // ---------- detaljevisning ----------
  function openPlace(p) {
    const t = TYPES[p.type];
    detailToken++;
    $('#detailType').textContent = t.label + (p.src === 'osm' ? ' · OpenStreetMap' : '');
    $('#detailTitle').textContent = p.name;
    const off = p.off < 30 ? 'på ruten' : `${fmtM(p.off)} m fra ruten`;
    $('#detailMeta').textContent = `Km ${fmtKm(p.km * ROUTE.officialKm / S.total)} · ${off} · ca. ${fmtM(eleAt(p.km))} m o.h.`;
    $('#detailText').textContent = p.text || '';
    const tg = p.tags || {}, extra = [];
    if (tg.opening_hours) extra.push(`<div>Åbningstider: ${esc(tg.opening_hours)}</div>`);
    const web = tg.website || tg['contact:website'];
    if (web) extra.push(`<div><a href="${esc(web)}" target="_blank" rel="noopener">${esc(web.replace(/^https?:\/\//, ''))}</a></div>`);
    if (tg.phone || tg['contact:phone']) extra.push(`<div>Telefon: ${esc(tg.phone || tg['contact:phone'])}</div>`);
    if (S.dex.has(p.key)) extra.push('<div style="color:var(--heather)">Fundet og registreret i samlebogen</div>');
    $('#detailExtra').innerHTML = extra.join('');
    $('#detailCredit').innerHTML = p.osm ? `Data: <a href="https://www.openstreetmap.org/${p.osm}" target="_blank" rel="noopener">OpenStreetMap</a>` : 'Data: R-OUT (kurateret). Billeder: Wikimedia Commons.';
    $('#detail').hidden = false;
    mapB.easeTo({ center: [p.lon, p.lat], duration: 600 });
    loadGallery(p, detailToken);
  }
  $('#detailClose').addEventListener('click', () => { $('#detail').hidden = true; detailToken++; });
  function openTravel(t) { fit(t.path.concat(t.path2 || []), 13); selectTab('travel'); }

  // klik og hover på transportlinjer
  const hoverPop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'line-pop', offset: 8 });
  const HOVER_LAYERS = ['photos-sym', 'weather-sym', 'places-sym', 'access-sym', 'stops-sym', 'transport-train', 'transport-bus', 'transport-ferry', 'roads-line'];
  let hoverBusy = false, mapMoving = false;
  mapB.on('movestart', () => { mapMoving = true; hoverPop.remove(); });
  mapB.on('moveend', () => { mapMoving = false; });
  mapB.on('mousemove', (e) => {
    if (hoverBusy || mapMoving) return;
    hoverBusy = true;
    setTimeout(() => { hoverBusy = false; }, 120);
    const layers = HOVER_LAYERS.filter((id) => mapB.getLayer(id) && mapB.getLayoutProperty(id, 'visibility') !== 'none');
    const f = layers.length ? mapB.queryRenderedFeatures([[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]], { layers })[0] : null;
    mapB.getCanvas().style.cursor = f ? 'pointer' : '';
    if (f) { const pr = f.properties; hoverPop.setLngLat(e.lngLat).setText(pr.ref ? `${pr.ref} · ${pr.name}` : pr.name).addTo(mapB); }
    else hoverPop.remove();
  });
  mapB.on('click', 'photos-sym', (e) => openPhoto(e.features[0].properties.i));
  mapB.on('click', 'weather-sym', (e) => { selectTab('route'); const el = document.querySelector(`.stage-card[data-stage="${e.features[0].properties.s}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  mapB.on('click', 'access-sym', (e) => { TP.open.planner = true; selectTab('travel'); const d = $('[data-mod="planner"]'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  mapB.on('click', 'places-sym', (e) => { const i = e.features[0].properties.i; if (S.places[i]) openPlace(S.places[i]); });
  for (const id of ['stops-sym', 'transport-train', 'transport-bus', 'transport-ferry']) {
    mapB.on('click', id, (e) => {
      const tid = e.features[0].properties.id;
      const t = S.transport.find((x) => x.id === tid) || ROUTE.ferries.find((x) => x.id === tid);
      if (t) openTravel(t);
    });
  }

  // ---------- bevægende stribe på ruten (pauses mens kortet flyttes, og ved "reducer bevægelse") ----------
  const FLOW_STEPS = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let flowStep = 0;
  setInterval(() => {
    if (!started || !S.on.flow || reduceMotion || mapMoving || document.hidden || !mapB.getLayer('route-flow')) return;
    if (mapB.getZoom() < 10 || S.on.d3 || FLY.on || POV.on) return; // i 3D ville hver ændring tegne hele terrænet om
    flowStep = (flowStep + 1) % FLOW_STEPS.length;
    mapB.setPaintProperty('route-flow', 'line-dasharray', FLOW_STEPS[flowStep]);
  }, 140);

  // ---------- bundark ----------
  const sheet = $('#sheet');
  function setSheet(state) {
    sheet.dataset.state = state;
    if (!$('[data-panel="profile"]').hidden) setTimeout(drawProfile, 300);
  }
  // bundarket: træk op/ned med fingeren, eller tryk på håndtaget for næste trin
  (() => {
    const order = ['peek', 'half', 'full'];
    const zone = [$('#sheetHandle'), sheet.querySelector('.tabs')];
    let startY = null, startH = 0, moved = false, t0 = 0;
    const down = (e) => { if (wide()) return; startY = e.clientY; startH = sheet.getBoundingClientRect().height; moved = false; t0 = performance.now(); sheet.style.transition = 'none'; };
    const move = (e) => {
      if (startY == null) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 6) moved = true;
      if (moved) { sheet.style.height = Math.max(110, Math.min(window.innerHeight - 70, startH - dy)) + 'px'; e.preventDefault(); }
    };
    const up = (e) => {
      if (startY == null) return;
      const dy = e.clientY - startY, v = dy / Math.max(1, performance.now() - t0);
      sheet.style.transition = ''; sheet.style.height = '';
      const i = order.indexOf(sheet.dataset.state);
      if (moved) {
        if (dy < -50 || v < -0.5) setSheet(order[Math.min(2, i + (dy < -260 ? 2 : 1))]);
        else if (dy > 50 || v > 0.5) setSheet(order[Math.max(0, i - (dy > 260 ? 2 : 1))]);
        else setSheet(order[i]);
      }
      startY = null;
    };
    for (const z of zone) { z.addEventListener('pointerdown', down); }
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    $('#sheetHandle').addEventListener('click', () => { if (moved) return; setSheet(order[(order.indexOf(sheet.dataset.state) + 1) % 3]); });
  })();
  function selectTab(id) {
    const top = SUB[id] ? 'more' : id;
    $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === top)));
    $$('.tab-panel').forEach((p) => { p.hidden = p.dataset.panel !== id; });
    $('#subBar').hidden = !SUB[id]; if (SUB[id]) $('#subTitle').textContent = SUB[id];
    $('.sheet-body').scrollTop = 0;
    if (id === 'today') renderToday(true);
    if (id === 'more') renderMore();
    if (sheet.dataset.state === 'peek') setSheet('half');
    if (wide() && typeof setPanel === 'function') { setPanel(true); clearTimeout(PANEL.timer); }
    if (id === 'profile') setTimeout(drawProfile, 300);
    if (id === 'dex') renderDex();
    if (id === 'seg') setTimeout(() => { if (SEG.b != null) drawSegProfile(segStats(SEG.a, SEG.b)); }, 300);
  }
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.tab)));
  $('#subBack').addEventListener('click', () => selectTab('more'));

  // ---------- Planlæg egen rute ----------
  // En plan er dage med ben: til fods langs ruten eller med transport (spring over dele af ruten).
  // Gemmes på enheden pr. rute. ROUTE.examplePlans giver færdige eksempler.
  const PLAN_KEY = `r-out:plans:${ROUTE.id}`;
  const MODES = { walk: 'Til fods', public: 'Offentlig transport', bus: 'Bus', train: 'Tog', ferry: 'Færge/waterbus', taxi: 'Taxa' };
  const MODE_ICON = { walk: '🥾', public: '🚆', bus: '🚌', train: '🚆', ferry: '⛴', taxi: '🚕' };
  const PLAN = { list: null, cur: 0, open: false, edit: false };
  function planLoad() {
    if (PLAN.list) return;
    const saved = store.get(PLAN_KEY);
    // urørte eksempler erstattes altid af den nyeste udgave fra rutefilen
    const ex = JSON.parse(JSON.stringify(ROUTE.examplePlans || []));
    PLAN.list = Array.isArray(saved) && saved.length ? [...ex, ...saved.filter((p) => !p.example)] : ex;
    const st = store.get(PLAN_KEY + ':ui') || {}; PLAN.cur = Math.min(st.cur || 0, Math.max(0, PLAN.list.length - 1)); PLAN.open = !!st.open;
  }
  const planSave = () => { store.set(PLAN_KEY, PLAN.list); store.set(PLAN_KEY + ':ui', { cur: PLAN.cur, open: PLAN.open }); };
  // punkter man kan vælge: etapernes endepunkter, byer og påstigningssteder langs ruten, plus byer uden for ruten
  function planPoints() {
    const on = [], off = [];
    const add = (arr, p) => { if (!arr.some((q) => q.name === p.name && (p.km == null || Math.abs(q.km - p.km) < 1.5))) arr.push(p); };
    stageBounds().forEach((s) => { const a = pointAtKm(s.a), b = pointAtKm(s.b); add(on, { name: s.from, km: s.a, lat: a[0], lon: a[1] }); add(on, { name: s.to, km: s.b, lat: b[0], lon: b[1] }); });
    for (const t of ROUTE.towns || []) { const l = locate(t.lat, t.lon); if (l.off < 1500) add(on, { name: t.name, km: l.km, lat: t.lat, lon: t.lon }); else add(off, { name: t.name, lat: t.lat, lon: t.lon }); }
    for (const a of ACC) if (a.off < 1000) add(on, { name: a.place, km: a.km, lat: a.lat, lon: a.lon });
    for (const p of ROUTE.planExtraPoints || []) add(off, { name: p.name, lat: p.lat, lon: p.lon });
    on.sort((a, b) => a.km - b.km);
    return { on, off };
  }
  function planPt(p) { // finder rutens km for et punkt (null hvis det ligger uden for ruten)
    if (!p) return null;
    const l = locate(p.lat, p.lon);
    return { ...p, km: l.off < 1500 ? l.km : null };
  }
  const isHub = (p) => p && (p.name === HUB.glasgow ? 'glasgow' : p.name === HUB.fw ? 'fw' : null);
  function accNear(p) { return p && p.km != null ? ACC.filter((a) => Math.abs(a.km - p.km) < 1.2 || a.place === p.name) : []; }
  function legHelp(leg, A, B) {
    if (leg.mode === 'walk') return '';
    const tips = [];
    const ha = isHub(A), hb = isHub(B);
    if (ha || hb) {
      const hub = ha || hb, X = ha ? B : A;
      for (const a of accNear(X)) for (const id of a.lines || []) { const L = LINES[id]; if (L && L[hub] && !tips.includes(L[hub])) tips.push(`${L[hub][0].toUpperCase()}${L[hub].slice(1)}`); }
    } else {
      const la = new Set(accNear(A).flatMap((a) => a.lines || [])), lb = new Set(accNear(B).flatMap((a) => a.lines || []));
      const both = [...la].filter((id) => lb.has(id) && LINES[id]);
      const want = { bus: ['bus'], train: ['train'], ferry: ['ferry'], public: ['bus', 'train', 'ferry'], taxi: [] }[leg.mode] || [];
      const pick = both.filter((id) => want.includes(LINES[id].kind) || (leg.alt && (want.concat(leg.alt === 'public' ? ['bus', 'train', 'ferry'] : [leg.alt])).includes(LINES[id].kind)));
      if (pick.length) tips.push('Linjer: ' + pick.map((id) => LINES[id].name).join(' · '));
    }
    return tips.map((t) => `<p class="pl-help">${esc(t)}</p>`).join('');
  }
  function planStats(plan) {
    let walk = 0, up = 0, hrs = 0;
    const iv = []; // gåede stykker [a, b] i rutens km
    const days = plan.days.map((d) => {
      let dk = 0, du = 0, dh = 0;
      for (const l of d.legs) {
        const A = planPt(l.from), B = planPt(l.to);
        if (l.mode === 'walk' && A && B && A.km != null && B.km != null) { const r = segStats(Math.min(A.km, B.km), Math.max(A.km, B.km)); const km = Math.abs(B.km - A.km) * ROUTE.officialKm / S.total; dk += km; du += r.up; dh += r.hours; iv.push([Math.min(A.km, B.km), Math.max(A.km, B.km)]); }
      }
      walk += dk; up += du; hrs += dh;
      return { km: dk, up: du, hours: dh };
    });
    // sprunget over = den del af ruten, man ikke går (også før første og efter sidste gåstykke)
    iv.sort((x, y) => x[0] - y[0]); let covered = 0, end = 0;
    for (const [a, b] of iv) { if (b > end) { covered += b - Math.max(a, end); end = b; } }
    const ride = Math.max(0, (S.total - covered) * ROUTE.officialKm / S.total);
    return { walk, up, hours: hrs, ride, days };
  }
  function ptOptions(sel, pts) {
    const o = (p) => `<option value="${esc(JSON.stringify({ name: p.name, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5) }))}" ${sel && sel.name === p.name && Math.abs(sel.lat - p.lat) < 0.02 ? 'selected' : ''}>${esc(p.name)}${p.km != null ? ` · ${fmtKm(p.km * ROUTE.officialKm / S.total, 0)} km` : ''}</option>`;
    const known = [...pts.on, ...pts.off].some((p) => sel && p.name === sel.name && Math.abs(sel.lat - p.lat) < 0.02);
    return `${sel && !known ? o(sel) : ''}<optgroup label="Langs ruten">${pts.on.map(o).join('')}</optgroup>${pts.off.length ? `<optgroup label="Uden for ruten">${pts.off.map(o).join('')}</optgroup>` : ''}`;
  }
  function renderOwnPlan() {
    const box = $('#ownPlan'); if (!box) return;
    planLoad();
    const plan = PLAN.list[PLAN.cur];
    const pts = planPoints();
    const head = `<summary><span class="pl-title">Planlæg egen rute</span><span class="pl-sub">${plan ? esc(plan.name) : 'Vælg selv etaper og spring dele over'}</span></summary>`;
    if (!plan) {
      box.innerHTML = `<details class="plan-box" ${PLAN.open ? 'open' : ''}>${head}<p class="lead">Del turen op i dine egne dage. Gå de stykker, du vil, og tag bus, tog, færge eller taxa forbi resten.</p><button class="sc-btn pl-primary" data-pl="new">Ny plan</button></details>`;
    } else {
      const S2 = planStats(plan);
      const modeSel = (v, name, blank) => `<select data-f="${name}">${blank ? '<option value="">—</option>' : ''}${Object.entries(MODES).map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
      const days = plan.days.map((d, di) => {
        const ds = S2.days[di];
        const legs = d.legs.map((l, li) => {
          const A = planPt(l.from), B = planPt(l.to);
          const how = `${MODE_ICON[l.mode] || ''} ${MODES[l.mode] || ''}${l.alt ? ` eller ${(MODES[l.alt] || '').toLowerCase()}` : ''}`;
          let stat = '';
          if (l.mode === 'walk' && A && B && A.km != null && B.km != null) { const r = segStats(Math.min(A.km, B.km), Math.max(A.km, B.km)); stat = `<span class="pl-stat"><b>${fmtKm(Math.abs(B.km - A.km) * ROUTE.officialKm / S.total)}</b> km · ↑ ${fmtM(r.up)} m · ca. ${fmtTime(r.hours)}</span>`; }
          else if (A && B) {
            const k = ROUTE.officialKm / S.total; let skip = 0, txt = '';
            if (A.km != null && B.km != null) skip = Math.abs(B.km - A.km);
            else if (A.km == null && B.km != null) { skip = B.km; txt = ` fra ${ROUTE.start.name}`; }
            else if (A.km != null && B.km == null) { skip = S.total - A.km; txt = ` til ${ROUTE.end.name}`; }
            if (skip > 0.5) stat = `<span class="pl-stat skip">Springer ${fmtKm(skip * k, 0)} km af ruten over${txt}</span>`;
          }
          if (PLAN.edit) return `<li class="pl-leg edit" data-d="${di}" data-l="${li}">
              <div class="pl-erow">${modeSel(l.mode, 'mode')}<span class="pl-or">eller</span>${modeSel(l.alt || '', 'alt', true)}<button class="pl-x" data-pl="del-leg" aria-label="Slet">×</button></div>
              <div class="pl-erow"><select data-f="from">${ptOptions(l.from, pts)}</select><span class="pl-arrow">→</span><select data-f="to">${ptOptions(l.to, pts)}</select></div>
              <input data-f="note" placeholder="Note (fx billet, tidspunkt)" value="${esc(l.note || '')}"></li>`;
          return `<li class="pl-leg ${l.mode === 'walk' ? 'walk' : 'ride'}" data-d="${di}" data-l="${li}">
              <div class="pl-route"><b>${esc(l.from ? l.from.name : '?')}</b> → <b>${esc(l.to ? l.to.name : '?')}</b></div>
              <div class="pl-how">${how}</div>${stat}${l.note ? `<p class="pl-note">${esc(l.note)}</p>` : legHelp(l, A, B)}</li>`;
        }).join('');
        return `<li class="pl-day" data-d="${di}">
            <div class="pl-dhead"><span class="pl-dnum">Dag ${di + 1}</span>${ds.km > 0 ? `<span class="pl-dstat">${fmtKm(ds.km)} km til fods · ↑ ${fmtM(ds.up)} m · ca. ${fmtTime(ds.hours)}</span>` : '<span class="pl-dstat">Transportdag</span>'}
              <button class="pl-show" data-pl="show-day" aria-label="Vis dag ${di + 1} på kortet">Vis</button>${PLAN.edit ? '<button class="pl-x" data-pl="del-day" aria-label="Slet dag">×</button>' : ''}</div>
            <ol class="pl-legs">${legs}</ol>${PLAN.edit ? '<button class="pl-add" data-pl="add-leg">+ Tilføj stykke</button>' : ''}</li>`;
      }).join('');
      box.innerHTML = `<details class="plan-box" ${PLAN.open ? 'open' : ''}>${head}
        <div class="pl-top">
          <select data-pl="pick" aria-label="Vælg plan">${PLAN.list.map((p, i) => `<option value="${i}" ${i === PLAN.cur ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
          <button class="sc-btn" data-pl="new">Ny</button>
          <button class="sc-btn ${PLAN.edit ? 'pl-primary' : ''}" data-pl="edit">${PLAN.edit ? 'Færdig' : 'Ret'}</button>
        </div>
        ${PLAN.edit ? `<input class="pl-name" data-pl="name" value="${esc(plan.name)}" aria-label="Planens navn">` : ''}
        <div class="stats pl-stats">
          <div class="stat"><b>${plan.days.length}</b><span>Dage</span></div>
          <div class="stat"><b>${fmtKm(S2.walk, 0)} km</b><span>Til fods</span></div>
          <div class="stat"><b>${fmtKm(S2.ride, 0)} km</b><span>Sprunget over</span></div>
        </div>
        <ol class="pl-days">${days}</ol>
        <div class="pl-actions">${PLAN.edit ? '<button class="sc-btn" data-pl="add-day">+ Tilføj dag</button><button class="sc-btn" data-pl="del-plan">Slet plan</button>' : '<button class="sc-btn pl-primary" data-pl="show-all">Vis hele planen på kortet</button>'}</div>
        ${plan.example && !PLAN.edit ? '<p class="credit">Eksempel. Tryk på Ret for at tilpasse det, eller Ny for en tom plan. Planen gemmes på denne telefon.</p>' : ''}
      </details>`;
    }
    const det = box.querySelector('details');
    det.addEventListener('toggle', () => { PLAN.open = det.open; planSave(); if (!det.open) setData('plan', FC([])); });
    box.querySelectorAll('[data-pl]').forEach((el) => {
      const act = el.dataset.pl;
      const ev = el.tagName === 'SELECT' || el.tagName === 'INPUT' ? 'change' : 'click';
      el.addEventListener(ev, (e) => {
        e.preventDefault();
        const p = PLAN.list[PLAN.cur], dEl = el.closest('[data-d]'), di = dEl ? +dEl.dataset.d : -1;
        if (act === 'pick') { PLAN.cur = +el.value; PLAN.edit = false; }
        else if (act === 'new') {
          const s0 = pts.on[0], s1 = pts.on[pts.on.length - 1];
          PLAN.list.push({ name: `Min plan ${PLAN.list.length + 1}`, days: [{ legs: [{ mode: 'walk', from: s0 && { name: s0.name, lat: s0.lat, lon: s0.lon }, to: s1 && { name: s1.name, lat: s1.lat, lon: s1.lon } }] }] });
          PLAN.cur = PLAN.list.length - 1; PLAN.edit = true; PLAN.open = true;
        }
        else if (act === 'edit') PLAN.edit = !PLAN.edit;
        else if (act === 'name') { p.name = el.value.trim() || p.name; delete p.example; }
        else if (act === 'add-day') { const last = p.days.at(-1), lastLeg = last && last.legs.at(-1); p.days.push({ legs: [{ mode: 'walk', from: lastLeg ? lastLeg.to : null, to: lastLeg ? lastLeg.to : null }] }); }
        else if (act === 'del-day') { p.days.splice(di, 1); if (!p.days.length) p.days.push({ legs: [] }); }
        else if (act === 'add-leg') { const prev = p.days[di].legs.at(-1); p.days[di].legs.push({ mode: 'walk', from: prev ? prev.to : null, to: prev ? prev.to : null }); }
        else if (act === 'del-leg') p.days[di].legs.splice(+el.closest('[data-l]').dataset.l, 1);
        else if (act === 'del-plan') { if (!confirmInline(el)) return; PLAN.list.splice(PLAN.cur, 1); PLAN.cur = 0; PLAN.edit = false; }
        else if (act === 'show-day') return showPlan(p, di);
        else if (act === 'show-all') return showPlan(p, -1);
        if (p && act !== 'pick' && act !== 'new' && act !== 'edit' && act !== 'show-day') delete p.example;
        planSave(); renderOwnPlan();
      });
    });
    box.querySelectorAll('.pl-leg.edit [data-f]').forEach((el) => el.addEventListener('change', () => {
      const p = PLAN.list[PLAN.cur], li = el.closest('[data-l]'), leg = p.days[+li.dataset.d].legs[+li.dataset.l], f = el.dataset.f;
      if (f === 'from' || f === 'to') leg[f] = JSON.parse(el.value);
      else if (f === 'alt') { if (el.value) leg.alt = el.value; else delete leg.alt; }
      else if (f === 'note') { if (el.value.trim()) leg.note = el.value.trim(); else delete leg.note; }
      else leg[f] = el.value;
      delete p.example; planSave(); if (f !== 'note') renderOwnPlan();
    }));
  }
  // to tryk for at slette en plan (ingen browser-dialog)
  function confirmInline(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = '1'; btn.textContent = 'Tryk igen for at slette'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = 'Slet plan'; } }, 3000); return false; }
  function showPlan(plan, only) {
    const walk = [], ride = [], all = [];
    plan.days.forEach((d, di) => { if (only >= 0 && di !== only) return; for (const l of d.legs) {
      const A = planPt(l.from), B = planPt(l.to); if (!A || !B) continue;
      if (l.mode === 'walk' && A.km != null && B.km != null) { const a = Math.min(A.km, B.km), b = Math.max(A.km, B.km), pts = []; for (let k = a; k < b; k += 0.1) pts.push(pointAtKm(k)); pts.push(pointAtKm(b)); walk.push(routeF(pts, { k: 'walk' })); all.push(...pts); }
      else { ride.push(lineF([[A.lat, A.lon], [B.lat, B.lon]], { k: 'ride' })); all.push([A.lat, A.lon], [B.lat, B.lon]); }
    } });
    setData('plan', FC([...walk, ...ride]));
    if (all.length) fit(all, 13);
    if (!wide()) setSheet('peek');
  }

  function renderRouteTab() {
    const P = S.profile;
    let up = 0, max = 0;
    for (let i = 1; i < P.length; i++) { const d = P[i].ele - P[i - 1].ele; if (d > 0) up += d; }
    for (const p of P) max = Math.max(max, p.ele);
    const st = stageBounds(), used = new Set(), scale = ROUTE.officialKm / S.total;
    const cards = st.map((s, i) => {
      const r = segStats(s.a, s.b);
      const ph = choosePhoto(s.a, s.b, used);
      const hl = S.places.filter((p) => TYPES[p.type].collect && p.type !== 'pub' && p.src === 'curated' && p.km >= s.a - 0.3 && p.km <= s.b + 0.3).slice(0, 4);
      const pauses = r.pauses.filter((x) => x.p).map((x) => x.p.name);
      const done = S.stamps.has(i);
      return `<li class="stage-card ${done ? 'done' : ''}" data-stage="${i}">
        <div class="sc-hero">${ph ? `<img src="${esc(ph.u)}" alt="${esc(ph.t)}" loading="lazy" data-photo="${S.photos.indexOf(ph)}">` : '<div class="sc-hero-empty"></div>'}
          <span class="sc-num">Etape ${i + 1}</span>${done ? '<span class="sc-stamp">Gennemført</span>' : ''}</div>
        <div class="sc-body">
          <h4>${esc(s.from)} – ${esc(s.to)}</h4>
          <div class="sc-stats"><span><b>${fmtKm(s.km)}</b> km</span><span>↑ <b>${fmtM(r.up)}</b> m</span><span>↓ <b>${fmtM(r.down)}</b> m</span><span>ca. <b>${fmtTime(r.hours)}</b></span></div>
          <canvas class="sc-spark" data-stage="${i}" height="44" aria-label="Højdeprofil for etapen"></canvas>
          ${s.desc ? `<p class="sc-desc">${esc(s.desc)}</p>` : ''}
          ${s.note ? `<p class="sc-note">${esc(s.note)}</p>` : ''}
          ${hl.length ? `<div class="sc-row"><span class="sc-lbl">Højdepunkter</span>${hl.map((p) => `<button class="sc-chip" data-place="${S.places.indexOf(p)}">${esc(p.name)}</button>`).join('')}</div>` : ''}
          ${stagePubs(i).length ? `<div class="sc-row"><span class="sc-lbl">Post-hike pub</span>${stagePubs(i).map((p) => `<button class="sc-chip sc-pub ${p.pick ? 'pick' : ''}" data-place="${S.places.indexOf(p)}">${svg('pint')}${esc(p.name)}</button>`).join('')}</div>` : ''}
          ${(ROUTE.detours || []).filter((d) => d.stage === i).map((d) => `<div class="sc-row"><span class="sc-lbl">Afstikker</span><button class="sc-chip sc-detour" data-detour="${esc(d.id)}">${esc(d.name)}</button></div>`).join('')}
          ${pauses.length ? `<div class="sc-row"><span class="sc-lbl">Pauser</span><span class="sc-txt">${pauses.map(esc).join(' · ')}</span></div>` : ''}
          <div class="sc-weather">${weatherHtml(i)}</div>
          <div class="sc-actions"><button class="sc-btn" data-show="${i}">Vis i 3D</button><button class="sc-btn sc-fly" data-fly="${i}">Flyv over etapen</button></div>
        </div></li>`;
    }).join('');
    const found = dexItems().filter((p) => S.dex.has(p.key)).length;
    const cur = S.me && S.me.off < 400 ? stageOf(S.me.km) : -1;
    const strip = `<div class="stage-strip" role="list" aria-label="Etaper">${st.map((x, i) => `<button class="ss-chip ${S.stamps.has(i) ? 'done' : ''} ${i === cur ? 'cur' : ''}" data-ss="${i}" role="listitem"><b>${i + 1}</b><span>${esc(x.from)} → ${esc(x.to)}</span><small>${fmtKm(x.km)} km${S.stamps.has(i) ? ' · gået' : i === cur ? ' · du er her' : ''}</small></button>`).join('')}</div>`;
    $('[data-panel="route"]').innerHTML = `${strip}
      <div id="ownPlan"></div>
      <p class="lead">${esc(ROUTE.lead || `Fra ${ROUTE.start.name} til ${ROUTE.end.name}.`)}</p>
      <div class="stats">
        <div class="stat"><b>${fmtKm(ROUTE.officialKm, 0)} km</b><span>Officiel længde</span></div>
        <div class="stat"><b>${fmtM(up)} m</b><span>Stigning i alt</span></div>
        <div class="stat"><b>${S.stamps.size}/${st.length}</b><span>Etaper gået</span></div>
      </div>
      <p class="lead tip">Tip: Tryk på to punkter på ruten for at få afstand, højdemeter, gåtid og pauser mellem dem. ${found} seværdigheder fundet.</p>
      <ol class="stage-cards">${cards}</ol>
      <p class="credit">${S.photos.length ? 'Fotos: Wikimedia Commons og Geograph Britain and Ireland (CC BY-SA). Tryk på et foto for fotograf og licens.' : 'Henter fotos fra ruten…'} Vejr: Open-Meteo.</p>`;
    renderOwnPlan();
    requestAnimationFrame(() => $$('.sc-spark').forEach((c) => drawSpark(c, st[+c.dataset.stage])));
    const goStage = (i) => {
      const s = st[i];
      const pts = []; for (let k = s.a; k <= s.b; k += 0.5) pts.push(pointAtKm(k));
      pts.push(pointAtKm(s.b));
      if (!S.on.d3) set3D(true, false);
      const a = pointAtKm(s.a), b = pointAtKm(s.b);
      const bearing = (Math.atan2(b[1] - a[1], (b[0] - a[0]) * 1.8) * 180 / Math.PI);
      const bb = new maplibregl.LngLatBounds(); pts.forEach((p) => bb.extend(xy(p)));
      const cam = mapB.cameraForBounds(bb, { padding: fitPadding(), maxZoom: 14 });
      mapB.easeTo({ ...cam, pitch: 62, bearing, duration: 1400 });
      if (!wide()) setSheet('peek');
    };
    $$('[data-show]').forEach((b) => b.addEventListener('click', () => goStage(+b.dataset.show)));
    $$('.ss-chip').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.ss;
      const card = document.querySelector(`.stage-card[data-stage="${i}"]`);
      if (card) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      $$('.ss-chip').forEach((c) => c.classList.toggle('sel', c === b));
      goStage(i);
    }));
    { const c = cur >= 0 ? $(`.ss-chip[data-ss="${cur}"]`) : null; if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    $$('.sc-fly').forEach((b) => b.addEventListener('click', () => flyStage(+b.dataset.fly)));
    $$('.sc-chip[data-place]').forEach((b) => b.addEventListener('click', () => openPlace(S.places[+b.dataset.place])));
    $$('.sc-detour').forEach((b) => b.addEventListener('click', () => {
      TP.open.detours = true; saveTP(); selectTab('travel');
      const el = document.getElementById('detour-' + b.dataset.detour); if (el) { el.closest('details').open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }));
    $$('.sc-hero img').forEach((im) => im.addEventListener('click', () => openPhoto(+im.dataset.photo)));
  }
  function drawSpark(cv, s) {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    const dpr = window.devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const pts = S.profile.filter((p) => p.d >= s.a && p.d <= s.b); if (pts.length < 2) return;
    const lo = Math.min(...pts.map((p) => p.ele)), hi = Math.max(...pts.map((p) => p.ele)), span = Math.max(60, hi - lo);
    const x = (d) => (d - s.a) / (s.b - s.a) * W, y = (e) => H - 3 - (e - lo) / span * (H - 8);
    for (let i = 1; i < pts.length; i++) {
      g.fillStyle = GRADE_COLORS[gradeClass(gradeAt(pts[i].d))]; g.globalAlpha = 0.85;
      g.beginPath(); g.moveTo(x(pts[i - 1].d), H); g.lineTo(x(pts[i - 1].d), y(pts[i - 1].ele)); g.lineTo(x(pts[i].d), y(pts[i].ele)); g.lineTo(x(pts[i].d), H); g.closePath(); g.fill();
    }
    g.globalAlpha = 1; g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--mist-2');
    g.font = '10px ' + getComputedStyle(document.documentElement).getPropertyValue('--font-body');
    g.textAlign = 'right'; g.fillText(`${fmtM(hi)} m`, W - 2, 10);
  }
  function renderPlacesTab() {
    $('#placeFilters').innerHTML = GROUPS.map((g) => `<button class="chip" aria-pressed="${S.groupOn[g.id]}" data-group="${g.id}"><span class="dot" style="background:${g.color}"></span>${g.label}</button>`).join('');
    $$('#placeFilters .chip').forEach((c) => c.addEventListener('click', () => { S.groupOn[c.dataset.group] = !S.groupOn[c.dataset.group]; renderPlacesTab(); drawPlaces(); }));
    const scale = ROUTE.officialKm / (S.total || 1);
    const list = S.places.filter((p) => S.groupOn[TYPES[p.type].group]);
    $('#placeList').innerHTML = list.map((p) => `
      <li data-i="${S.places.indexOf(p)}">
        <div class="poi" style="background:${TYPES[p.type].color}">${svg(TYPES[p.type].icon)}</div>
        <div><div class="p-name">${esc(p.name)}</div><div class="p-sub">${TYPES[p.type].label}${p.off >= 30 ? ` · ${fmtM(p.off)} m fra ruten` : ''}</div></div>
        <div class="p-km">km ${fmtKm(p.km * scale)}</div>
      </li>`).join('') || '<li>Ingen steder i de valgte kategorier.</li>';
    $$('#placeList li[data-i]').forEach((li) => li.addEventListener('click', () => openPlace(S.places[+li.dataset.i])));
  }
  // ---------- Transport og billetter: påstigningssteder, billetkøb og ruteplanlægger ----------
  // Kun steder, hvor bus, tog eller båd rører ruten (inden for TP.max meter), foreslås.
  const TP_KEY = `r-out:${ROUTE.id}:transport-plan`;
  const TP = Object.assign({ max: 500, start: null, end: null, date: '', skips: [], open: { tickets: true, planner: true, detours: true, info: false } }, store.get(TP_KEY) || {});
  const saveTP = () => store.set(TP_KEY, { max: TP.max, start: TP.start, end: TP.end, date: TP.date, skips: TP.skips, open: TP.open });
  const OPS = Object.fromEntries((ROUTE.operators || []).map((o) => [o.id, o]));
  const LINES = ROUTE.lines || {};
  const HUB = Object.assign({ glasgow: 'Glasgow', fw: 'Fort William' }, ROUTE.hubs || {});
  const KIND_LBL = { train: 'Tog', bus: 'Bus', ferry: 'Båd' };
  const WEEKDAY = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  let ACC = [];
  function computeAccess() {
    // stage: stedet hører til den etape (ruter, der passerer samme by to gange, fx Svendborg på Øhavsstien)
    const sb = stageBounds();
    ACC = (ROUTE.access || []).map((a) => {
      if (a.stage == null || !sb[a.stage]) { const l = locate(a.lat, a.lon); return { ...a, km: l.km, off: l.off }; }
      const { a: k0, b: k1 } = sb[a.stage]; let best = Infinity, km = k0;
      for (let i = 0; i < S.line.length; i++) { if (S.cum[i] < k0 - 0.5 || S.cum[i] > k1 + 0.5) continue; const d = hav([a.lat, a.lon], S.line[i]); if (d < best) { best = d; km = S.cum[i]; } }
      return { ...a, km: Math.min(Math.max(km, k0), k1), off: Math.min(best * 1000, locate(a.lat, a.lon).off) };
    });
  }
  function accPlaces(max = TP.max) {
    const m = new Map();
    for (const a of ACC) {
      if (a.off > max) continue;
      if (!m.has(a.place)) m.set(a.place, { place: a.place, pts: [] });
      m.get(a.place).pts.push(a);
    }
    const out = [...m.values()];
    for (const g of out) {
      const best = g.pts.reduce((x, y) => (y.off < x.off ? y : x));
      g.km = best.km; g.off = best.off;
      g.lines = new Map(); // linje -> påstigningssted (direkte foretrækkes frem for via båd)
      for (const p of g.pts) for (const l of p.lines) { const cur = g.lines.get(l); if (!cur || (cur.feeder && !p.feeder)) g.lines.set(l, p); }
    }
    return out.sort((x, y) => x.km - y.km);
  }
  const kmLbl = (km) => fmtKm(km * ROUTE.officialKm / (S.total || 1), 0);
  const opsOfLine = (id) => (LINES[id]?.ops || [LINES[id]?.op]).filter(Boolean);
  function seasonCheck(feeder, dir) {
    const s = feeder && feeder.season && feeder.season[dir];
    if (!s) return null;
    const range = `${fmtDate(s.from)}–${fmtDate(s.to)}${s.days ? ', kun ' + s.days.map((d) => WEEKDAY[d]).join('/') : ''}`;
    if (!TP.date) return { ok: null, text: `Sejler ${range}` };
    if (TP.date.slice(0, 4) !== s.from.slice(0, 4)) return { ok: null, text: `Sejlplan for ${TP.date.slice(0, 4)} er ikke offentliggjort endnu (kendt: ${range})` };
    const inRange = TP.date >= s.from && TP.date <= s.to;
    const dow = new Date(TP.date + 'T12:00').getDay();
    const dayOk = !s.days || s.days.includes(dow);
    return inRange && dayOk ? { ok: true, text: `Sejler den valgte dag (${range})` } : { ok: false, text: `Sejler ikke den valgte dag (${WEEKDAY[dow]}). Sæson: ${range}` };
  }
  function fmtDate(iso) { const [y, m, d] = iso.split('-').map(Number); return `${d}/${m} ${y}`; }
  function opButtons(ids) {
    return ids.map((id) => OPS[id]).filter((o) => o && o.links.length).map((o) => `<a class="tp-buy" href="${esc(o.links[0][1])}" target="_blank" rel="noopener">Billet: ${esc(o.name)}</a>`).join('');
  }
  function badge(chk) { return chk ? `<span class="tp-badge ${chk.ok === true ? 'ok' : chk.ok === false ? 'bad' : ''}">${esc(chk.text)}</span>` : ''; }
  // forbindelse fra et sted til Glasgow eller Fort William
  function hubLink(g, hub, dir) {
    const opts = [];
    for (const [lid, p] of g.lines) {
      const L = LINES[lid]; if (!L || !L[hub]) continue;
      opts.push({ lid, p, L, text: (p.feeder ? p.feeder.text + '; derfra ' : '') + L[hub], ops: [...new Set([...(p.feeder ? [p.feeder.op] : []), ...opsOfLine(lid)])], chk: p.feeder ? seasonCheck(p.feeder, dir) : null });
    }
    opts.sort((a, b) => (!!a.p.feeder - !!b.p.feeder) || (a.L.kind === 'train' ? -1 : 1));
    return opts;
  }
  // forslag: stræk mellem to påstigningssteder på samme linje, uden andre steder på linjen imellem
  function skipSuggestions(places) {
    const byKey = new Map();
    for (const lid of Object.keys(LINES)) {
      const on = places.filter((g) => g.lines.has(lid));
      for (let i = 1; i < on.length; i++) {
        const a = on[i - 1], b = on[i];
        if (b.km - a.km < 4) continue;
        if (hav([a.pts[0].lat, a.pts[0].lon], [b.pts[0].lat, b.pts[0].lon]) < 1.5) continue; // samme by passeret to gange
        const key = a.place + '>' + b.place;
        if (!byKey.has(key)) byKey.set(key, { key, a, b, opts: [] });
        const pa = a.lines.get(lid), pb = b.lines.get(lid);
        const sk = byKey.get(key);
        // begge ender nås med båd til samme havn (fx Tarbet): så er det båd–båd med skift dér
        if (pa.feeder && pb.feeder && pa.feeder.hub && pa.feeder.hub === pb.feeder.hub) {
          if (!sk.opts.some((o) => o.boat)) sk.opts.push({ boat: true, name: `${ROUTE.boatWord || 'Waterbus'} med skift i ${pa.feeder.hub}`, pa, pb, ops: [pa.feeder.op], legs: 2,
            chk: [seasonCheck(pa.feeder, 'out'), seasonCheck(pb.feeder, 'in')].filter(Boolean) });
          continue;
        }
        sk.opts.push({ lid, pa, pb, ops: [...new Set([...(pa.feeder ? [pa.feeder.op] : []), ...opsOfLine(lid), ...(pb.feeder ? [pb.feeder.op] : [])])],
          legs: 1 + !!pa.feeder + !!pb.feeder, chk: [pa.feeder ? seasonCheck(pa.feeder, 'out') : null, pb.feeder ? seasonCheck(pb.feeder, 'in') : null].filter(Boolean) });
      }
    }
    const out = [...byKey.values()];
    for (const s of out) s.opts.sort((x, y) => x.legs - y.legs);
    return out.sort((x, y) => x.a.km - y.a.km);
  }
  function drawAccess(places, skips) {
    const feats = [];
    for (const g of places) for (const p of g.pts) feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { kind: p.kind, name: `${p.name} · ${fmtM(p.off)} m fra ruten`, place: g.place } });
    setData('access', FC(feats));
    const segs = [];
    for (const s of skips) { const pts = []; for (let k = s.a.km; k < s.b.km; k += 0.1) pts.push(pointAtKm(k)); pts.push(pointAtKm(s.b.km)); segs.push(routeF(pts, { name: `${s.a.place} → ${s.b.place}` })); }
    setData('skip', FC(segs));
  }
  const pathKm = (pts) => { let d = 0; for (let i = 1; i < pts.length; i++) d += hav(pts[i - 1], pts[i]); return d; };
  function drawDetours(only) {
    const feats = [];
    for (const d of ROUTE.detours || []) for (const pl of d.plans) if (!only || only === pl) for (const l of pl.legs) if (l.path) feats.push(lineF(l.path, { name: `Afstikker: ${d.name}` }));
    setData('detour', FC(feats));
  }
  function detourHtml() {
    return (ROUTE.detours || []).map((d) => {
      const place = S.places.find((p) => p.name === d.name);
      const off = locate(d.lat, d.lon);
      const plans = d.plans.map((pl) => {
        const walk = pl.legs.reduce((a, l) => a + (l.path ? pathKm(l.path) * (l.back ? 2 : 1) : 0), 0);
        const legs = pl.legs.map((l) => `<li class="dt-leg dl-${l.kind}"><span class="dt-ic">${{ walk: 'Gå', bus: 'Bus', train: 'Tog', route: 'Rute' }[l.kind]}</span><div><p>${esc(l.text)}${l.path ? ` <b>ca. ${fmtKm(pathKm(l.path) * (l.back ? 2 : 1))} km${l.back ? ' t/r' : ''}</b>` : ''}</p>${l.ops ? `<div class="tp-links">${opButtons(l.ops)}</div>` : ''}</div></li>`).join('');
        return `<div class="dt-plan"><h4>${esc(pl.title)}</h4><p class="dt-sum">${esc(pl.summary)}</p><p class="dt-km">Gang uden for ruten: ca. ${fmtKm(walk)} km · ca. ${fmtTime(walk / 4)}</p>
          <ol class="dt-legs">${legs}</ol><div class="tp-links"><button class="tp-show" data-dt-show="${esc(d.id)}|${esc(pl.id)}">Vis på kortet</button></div></div>`;
      }).join('');
      return `<div class="dt-card" id="detour-${esc(d.id)}"><div class="dt-h"><b>${esc(d.name)}</b><span>${fmtKm(off.off / 1000)} km fra ruten ved km ${kmLbl(off.km)} · etape ${d.stage + 1}</span></div>
        <p>${esc(d.text)}</p>${d.warn ? `<p class="dt-warn">${esc(d.warn)}</p>` : ''}
        <div class="tp-links">${place ? `<button class="tp-show" data-dt-place="${S.places.indexOf(place)}">Billeder og info</button>` : ''}${S.places.filter((q) => q.type === 'pub' && q.detour === d.id).map((q) => `<button class="tp-show" data-dt-place="${S.places.indexOf(q)}">Post-hike pub: ${esc(q.name)}</button>`).join('')}</div>${plans}</div>`;
    }).join('') || '<p class="lead">Ingen afstikkere på denne rute endnu.</p>';
  }
  function renderTravelTab() {
    if (!S.simple) return;
    computeAccess();
    const L_ = ROUTE.logistics;
    const card = (t, color, dash) => `
      <div class="travel-card" data-id="${t.id}">
        <h4><span class="swatch" style="background:${dash ? `repeating-linear-gradient(90deg,${color} 0 4px,transparent 4px 8px)` : color}"></span>${esc(t.name)}</h4>
        <p>${esc(t.text)}</p>
        ${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener">Køreplan og priser</a>` : ''}
      </div>`;
    const ops = (ROUTE.operators || []).map((o) => `
      <div class="tp-op"><div class="tp-op-h"><span class="tp-kind k-${o.kind}">${KIND_LBL[o.kind]}</span><b>${esc(o.name)}</b></div>
        <p>${esc(o.covers)}</p><p class="tp-how">${esc(o.how)}</p>
        <div class="tp-links">${o.links.map(([l, u]) => `<a class="tp-buy" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div></div>`).join('');
    const tips = (ROUTE.ticketTips || []).map(([n, t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>: ${esc(t)}</li>`).join('');
    const mod = (id, title, sub, body) => `<details class="tp-mod" data-mod="${id}" ${TP.open[id] ? 'open' : ''}><summary><span><b>${title}</b><small>${sub}</small></span></summary><div class="tp-body">${body}</div></details>`;
    $('[data-panel="travel"]').innerHTML =
      mod('tickets', 'Billetter og apps', 'Hvor du køber tog-, bus- og bådbilletter', `<div class="tp-ops">${ops}</div><ul class="notes tp-tips">${tips}</ul>`) +
      mod('planner', 'Ruteplanlægger', 'Hvor kan du springe et stykke over med bus, tog eller båd?', '<div id="tpPlanner"></div>') +
      mod('detours', 'Afstikkere', 'Seværdigheder uden for ruten, og hvordan du kommer dertil', detourHtml()) +
      mod('info', 'Linjer, færger og praktisk', 'Til start, fra mål og alle linjer på kortet', `
        <h3 class="section-title">Til start</h3><p class="lead">${esc(L_.toStart)}</p>
        <h3 class="section-title">Fra mål</h3><p class="lead">${esc(L_.fromEnd)}</p>
        <h3 class="section-title">Tog og bus</h3>
        ${S.transport.map((t) => card(t, t.kind === 'train' ? '#e8a25a' : '#f2c98f', t.kind === 'bus')).join('')}
        <h3 class="section-title">${esc(ROUTE.ferryTitle || 'Færger og waterbus')}</h3>
        <p class="lead">${esc(ROUTE.ferryLead || 'Ingen færge er nødvendig på selve ruten, men disse bruges til overnatning, afstikkere og omveje.')}</p>
        ${ROUTE.ferries.map((f) => card(f, '#6fb7e0', true)).join('')}
        <h3 class="section-title">Godt at vide</h3>
        <ul class="notes">${L_.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`);
    $$('.tp-mod').forEach((d) => d.addEventListener('toggle', () => { TP.open[d.dataset.mod] = d.open; saveTP(); }));
    drawDetours();
    $$('[data-dt-place]').forEach((b) => b.addEventListener('click', () => openPlace(S.places[+b.dataset.dtPlace])));
    $$('[data-dt-show]').forEach((b) => b.addEventListener('click', () => {
      const [did, pid] = b.dataset.dtShow.split('|'); const d = ROUTE.detours.find((x) => x.id === did); const pl = d.plans.find((x) => x.id === pid);
      drawDetours(pl); fit(pl.legs.flatMap((l) => l.path || []), 13); if (!wide()) setSheet('peek');
    }));
    $$('.travel-card').forEach((c) => c.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') return;
      const t = S.transport.find((x) => x.id === c.dataset.id) || ROUTE.ferries.find((x) => x.id === c.dataset.id);
      if (t) { fit(t.path.concat(t.path2 || []), 13); if (!wide()) setSheet('peek'); }
    }));
    renderPlanner();
  }
  function renderPlanner() {
    const host = $('#tpPlanner'); if (!host) return;
    const places = accPlaces();
    const names = places.map((g) => g.place);
    if (!names.includes(TP.start)) TP.start = names[0];
    if (!names.includes(TP.end)) TP.end = names[names.length - 1];
    let A = places.find((g) => g.place === TP.start), B = places.find((g) => g.place === TP.end);
    if (A.km > B.km) { [A, B] = [B, A]; [TP.start, TP.end] = [TP.end, TP.start]; }
    const allSkips = skipSuggestions(places);
    const inside = allSkips.filter((s) => s.a.km >= A.km - 0.01 && s.b.km <= B.km + 0.01);
    TP.skips = TP.skips.filter((k) => inside.some((s) => s.key === k));
    const chosen = inside.filter((s) => TP.skips.includes(s.key));
    const aKm = A === places[0] ? 0 : A.km, bKm = B === places[places.length - 1] ? S.total : B.km;
    // gåstrækninger efter spring
    let pieces = [[aKm, bKm]];
    for (const s of chosen) pieces = pieces.flatMap(([a, b]) => (s.b.km <= a || s.a.km >= b ? [[a, b]] : [[a, Math.max(a, s.a.km)], [Math.min(b, s.b.km), b]]).filter(([x, y]) => y - x > 0.05));
    const tot = pieces.reduce((acc, [a, b]) => { const r = segStats(a, b); acc.km += r.km; acc.up += r.up; acc.h += r.hours; return acc; }, { km: 0, up: 0, h: 0 });
    const full = segStats(0, S.total);
    const excluded = [...new Map(ACC.filter((a) => a.off > TP.max).map((a) => [a.place, a])).values()].filter((a) => !places.some((g) => g.place === a.place));
    const optSel = (cur) => places.map((g) => `<option ${g.place === cur ? 'selected' : ''}>${esc(g.place)}</option>`).join('');
    const hubHtml = (g, hub, dir, label) => {
      const o = hubLink(g, hub, dir);
      if (!o.length) return `<div class="tp-leg"><b>${label}</b><p>Ingen direkte forbindelse til ${HUB[hub]} herfra.</p></div>`;
      const best = o[0];
      return `<div class="tp-leg"><b>${label}</b><p>${esc(g.place)}: ${esc(best.text)}.</p>${badge(best.chk)}<div class="tp-links">${opButtons(best.ops)}</div></div>`;
    };
    // hurtige idéer: start senere eller slut tidligere
    const ideas = [];
    for (const g of places) {
      if (g.km > 3 && g.km < S.total * 0.5 && hubLink(g, 'glasgow', 'in').length) ideas.push({ t: `${HUB.glasgow} → ${g.place}`, sub: `start her og spring ${kmLbl(g.km)} km over`, start: g.place });
      if (g.km < S.total - 3 && g.km > S.total * 0.5 && (hubLink(g, 'fw', 'out').length || hubLink(g, 'glasgow', 'out').length)) ideas.push({ t: `${g.place} → hjem`, sub: `slut her og spring ${kmLbl(S.total - g.km)} km over`, end: g.place });
    }
    const ideasS = ideas.filter((i) => i.start).slice(0, 4), ideasE = ideas.filter((i) => i.end).reverse().slice(0, 3);
    ideas.length = 0; ideas.push(...ideasS, ...ideasE);
    host.innerHTML = `
      <p class="lead">Kun steder, hvor bus, tog eller båd rører ruten inden for ${TP.max} m, er med.</p>
      <div class="tp-form">
        <label>Fra<select id="tpStart">${optSel(TP.start)}</select></label>
        <label>Til<select id="tpEnd">${optSel(TP.end)}</select></label>
        <label>Dato<input type="date" id="tpDate" value="${esc(TP.date)}"></label>
        <label>Maks. fra ruten<select id="tpMax">${[300, 500, 800, 1000].map((m) => `<option value="${m}" ${m === TP.max ? 'selected' : ''}>${m} m</option>`).join('')}</select></label>
      </div>
      ${ideas.length ? `<div class="tp-ideas">${ideas.map((i, k) => `<button class="tp-idea" data-k="${k}"><b>${esc(i.t)}</b><span>${esc(i.sub)}</span></button>`).join('')}</div>` : ''}
      <div class="tp-sum"><div><b>${fmtKm(tot.km)} km</b><span>at gå</span></div><div><b>${fmtM(tot.up)} m</b><span>stigning</span></div><div><b>${fmtTime(tot.h)}</b><span>gåtid i alt</span></div><div><b>${fmtKm(full.km - tot.km)} km</b><span>sprunget over</span></div></div>
      ${hubHtml(A, 'glasgow', 'in', 'Til start')}
      <h3 class="section-title">Spring over undervejs</h3>
      ${inside.length ? `<ul class="tp-skips">${inside.map((s) => { const o = s.opts[0]; const lines = [...new Set(s.opts.map((x) => x.name || LINES[x.lid].name))];
        return `<li class="${TP.skips.includes(s.key) ? 'on' : ''}"><label><input type="checkbox" data-skip="${esc(s.key)}" ${TP.skips.includes(s.key) ? 'checked' : ''}>
          <span class="tp-sk-t"><b>${esc(s.a.place)} → ${esc(s.b.place)}</b> · spar ${kmLbl(s.b.km - s.a.km)} km gang</span></label>
          <p>${esc(lines.join(' · '))}${o.legs > 1 ? ` · ${o.legs} ture inkl. båd` : ''}</p>
          ${o.pa.feeder ? `<p class="tp-feed">Fra ${esc(s.a.place)}: ${esc(o.boat ? o.pa.feeder.short : o.pa.feeder.text)}</p>` : ''}${o.pb.feeder ? `<p class="tp-feed">Til ${esc(s.b.place)}: ${esc(o.boat ? o.pb.feeder.short : o.pb.feeder.text)}</p>` : ''}
          ${o.chk.map(badge).join('')}
          <div class="tp-links"><button class="tp-show" data-show-skip="${esc(s.key)}">Vis på kortet</button>${opButtons([...new Set(s.opts.flatMap((x) => x.ops))])}</div></li>`; }).join('')}</ul>` : '<p class="lead">Ingen oplagte spring på den valgte strækning.</p>'}
      ${hubHtml(B, 'glasgow', 'out', `Fra mål til ${HUB.glasgow}`)}
      ${B.place !== places[places.length - 1].place && hubLink(B, 'fw', 'out').length ? hubHtml(B, 'fw', 'out', `Eller videre til ${HUB.fw}`) : ''}
      ${excluded.length ? `<p class="credit">Ikke med, fordi de ligger for langt fra ruten: ${excluded.map((a) => `${esc(a.place)} (${fmtKm(a.off / 1000)} km)`).join(', ')}.</p>` : ''}
      <p class="credit">Køreplaner kan ændre sig. Tjek altid afgangen hos operatøren. Afstande er målt fra stoppestedet til nærmeste punkt på ruten.</p>`;
    drawAccess(places, chosen);
    $('#tpStart').addEventListener('change', (e) => { TP.start = e.target.value; saveTP(); renderPlanner(); });
    $('#tpEnd').addEventListener('change', (e) => { TP.end = e.target.value; saveTP(); renderPlanner(); });
    $('#tpDate').addEventListener('change', (e) => { TP.date = e.target.value; saveTP(); renderPlanner(); });
    $('#tpMax').addEventListener('change', (e) => { TP.max = +e.target.value; saveTP(); renderPlanner(); });
    $$('.tp-idea').forEach((b) => b.addEventListener('click', () => { const i = ideas[+b.dataset.k]; if (i.start) TP.start = i.start; if (i.end) TP.end = i.end; saveTP(); renderPlanner(); }));
    $$('[data-skip]').forEach((c) => c.addEventListener('change', () => { const k = c.dataset.skip; TP.skips = c.checked ? [...TP.skips, k] : TP.skips.filter((x) => x !== k); saveTP(); renderPlanner(); }));
    $$('[data-show-skip]').forEach((b) => b.addEventListener('click', () => {
      const s = inside.find((x) => x.key === b.dataset.showSkip); if (!s) return;
      const pts = []; for (let k = s.a.km; k <= s.b.km; k += 0.5) pts.push(pointAtKm(k));
      for (const o of s.opts) for (const p of [o.pa, o.pb]) pts.push([p.lat, p.lon]);
      setData('skip', FC([routeF(pts.slice(0, -2 * s.opts.length), {})]));
      fit(pts, 13); if (!wide()) setSheet('peek');
    }));
  }
  function dexItems() { return S.places.filter((p) => TYPES[p.type].collect && (p.src === 'curated' || (p.off < 100 && p.type !== 'pub'))); }
  const EPIC = ROUTE.epic || /Conic Hill|Devil's Staircase|Ben Nevis|Buachaille|Inversnaid Falls|Rannoch Moor|Startobelisken|Målet/;
  function rarity(p) { if (p.type === 'pub') return ['Post-hike pub', 'pub']; return EPIC.test(p.name) ? ['Episk', 'epic'] : (p.type === 'memorial' || p.wiki) ? ['Sjælden', 'rare'] : ['Almindelig', 'common']; }
  function cardImage(p) {
    if (WIKI_THUMBS[p.wiki]) return WIKI_THUMBS[p.wiki];
    let best = null, bd = 0.4;
    for (const ph of S.photos) { const d = hav([p.lat, p.lon], [ph.la, ph.lo]); if (d < bd) { bd = d; best = ph; } }
    return best ? best.u : null;
  }
  function stageOf(km) { const st = stageBounds(); const i = st.findIndex((s) => km >= s.a && km <= s.b); return i < 0 ? st.length - 1 : i; }
  function cardHtml(p, found) {
    const [rl, rc] = rarity(p), img = cardImage(p), fact = (p.text || '').split(/(?<=\.)\s/)[0];
    return `<div class="card ${rc} ${found ? 'found' : 'locked'}">
      <div class="card-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<svg viewBox="0 0 24 24">${ICON[TYPES[p.type].icon]}</svg>`}${found ? '' : '<span class="card-lock">?</span>'}</div>
      <div class="card-body"><span class="card-rar">${rl}</span><b>${esc(p.name)}</b><span class="card-type">${TYPES[p.type].label} · etape ${stageOf(p.km) + 1}</span>
      ${found && fact ? `<span class="card-fact">${esc(fact)}</span>` : ''}</div></div>`;
  }
  function renderDex() {
    const items = dexItems(), st = stageBounds();
    const found = items.filter((p) => S.dex.has(p.key)).length;
    loadWikiThumbs(items);
    $('[data-panel="dex"]').innerHTML = `
      <p class="lead">Gå forbi en seværdighed (inden for ${CATCH_RADIUS_M} m), så får du dens kort. Gå ind på en post-hike pub, så får du pubkortet. <b>${found} af ${items.length}</b> fundet.</p>
      <div class="stamps">${st.map((s, i) => `<span class="stamp ${S.stamps.has(i) ? 'on' : ''}" title="Etape ${i + 1}: ${esc(s.from)} – ${esc(s.to)}">${i + 1}</span>`).join('')}</div>
      <div class="card-grid">${items.map((p) => `<div class="card-wrap" data-i="${S.places.indexOf(p)}">${cardHtml(p, S.dex.has(p.key))}</div>`).join('')}</div>
      <p class="lead" style="margin-top:12px"><button class="link-btn" id="dexReset">Nulstil samlebog og stempler</button></p>`;
    $$('.card-wrap').forEach((c) => c.addEventListener('click', () => openPlace(S.places[+c.dataset.i])));
    $('#dexReset').addEventListener('click', (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed) { S.dex.clear(); store.set(DEX_KEY, []); S.stamps.clear(); store.set(STAMP_KEY, []); renderDex(); drawPlaces(); renderRouteTab(); }
      else { b.dataset.armed = '1'; b.textContent = 'Tryk igen for at nulstille'; }
    });
  }
  // billeder til samlekort fra Wikipedia (gemmes, så de kun hentes én gang)
  const WIKI_KEY = 'r-out:wikithumbs:v1';
  // wiki: 'Titel' (engelsk Wikipedia) eller 'da:Titel' for et andet sprog
  const wikiRef = (w) => (/^[a-z]{2,3}:/.test(w) ? w.split(':') : ['en', w]);
  const WIKI_THUMBS = store.get(WIKI_KEY) || {};
  let wikiBusy = false;
  async function loadWikiThumbs(items) {
    if (wikiBusy) return; wikiBusy = true;
    let changed = false;
    for (const p of items) {
      if (!p.wiki || p.wiki in WIKI_THUMBS) continue;
      try { const [lng, ...t] = wikiRef(p.wiki); const r = await fetchJson(`https://${lng}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.join(':'))}`, {}, 10000); WIKI_THUMBS[p.wiki] = r.thumbnail?.source || null; changed = true; }
      catch (e) { WIKI_THUMBS[p.wiki] = null; }
    }
    wikiBusy = false;
    if (changed) { store.set(WIKI_KEY, WIKI_THUMBS); if (!$('[data-panel="dex"]').hidden) renderDex(); }
  }
  // fund: et kort der vendes frem
  function showFoundCard(p) {
    const el = $('#foundCard');
    const pub = p.type === 'pub';
    el.innerHTML = `<div class="found-inner"><div class="found-title">${pub ? 'Skål! Post-hike pub fundet' : 'Ny seværdighed fundet'}</div>${cardHtml(p, true)}<button class="pov-btn pov-main" id="foundOk">${pub ? 'Skål' : 'Fedt'}</button></div>`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    const close = () => { el.hidden = true; clearTimeout(el._t); };
    $('#foundOk').addEventListener('click', close);
    clearTimeout(el._t); el._t = setTimeout(close, 6000);
  }
  function showStamp(i) {
    const s = stageBounds()[i], el = $('#stampPop');
    el.innerHTML = `<div class="stamp-big"><span>Etape ${i + 1}</span><b>Gennemført</b><small>${esc(s.from)} – ${esc(s.to)}</small></div>`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 3800);
  }
  // ---------- faner: I dag, Rute, Steder, Mere (Højde, Strækning, Logistik, Samlebog ligger under Mere) ----------
  const SUB = { profile: 'Højdeprofil', seg: 'Strækning A–B', travel: 'Transport og billetter', dex: 'Samlebog' };
  // ---------- I dag: det vigtigste for dagens etape på ét skærmbillede ----------
  let todayPick = null, todayAt = 0, todaySig = '';
  function todayStageIndex() {
    if (S.me && S.me.off < 500) return stageOf(S.me.km);
    if (todayPick != null) return todayPick;
    const st = stageBounds(); const i = st.findIndex((_, k) => !S.stamps.has(k));
    return i < 0 ? 0 : i;
  }
  // solnedgang (NOAA-tilnærmelse), lokal tid
  function sunTimes(lat, lon, date) {
    const rad = Math.PI / 180, d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12));
    const n = Math.floor((d - Date.UTC(2000, 0, 1, 12)) / 864e5) - lon / 360;
    const M = (357.5291 + 0.98560028 * n) % 360, C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const L = (M + C + 180 + 102.9372) % 360, J = 2451545 + n + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
    const cosw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (cosw < -1 || cosw > 1) return null;
    const w = Math.acos(cosw) / rad / 360, toDate = (j) => new Date((j - 2440587.5) * 864e5);
    return { rise: toDate(J - w), set: toDate(J + w) };
  }
  const hhmm = (d) => d.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  function renderToday(force) {
    const host = $('[data-panel="today"]'); if (!host || !S.profile.length) return;
    const st = stageBounds(), i = todayStageIndex(), s = st[i];
    const onRoute = S.me && S.me.off < 500 && stageOf(S.me.km) === i;
    const pos = onRoute ? Math.max(s.a, S.me.km) : s.a;
    const sig = `${i}|${Math.round(pos * 20)}|${!!S.weather}|${S.places.length}|${S.stamps.size}|${offlineState().ready}`;
    if (!force && sig === todaySig && Date.now() - todayAt < 60000) return;
    todaySig = sig; todayAt = Date.now();
    const scale = ROUTE.officialKm / S.total;
    const left = segStats(pos, s.b);
    const eta = onRoute ? new Date(Date.now() + left.hours * 3600e3) : null;
    const end = pointAtKm(s.b), sun = sunTimes(end[0], end[1], new Date());
    // næste faciliteter fra hvor du er (eller fra etapens start)
    const next = (g) => S.places.filter((p) => TYPES[p.type].group === g && p.km > pos + 0.03 && p.km <= s.b + 0.6 && p.off < 400).sort((a, b) => a.km - b.km)[0];
    const pub = stagePubs(i)[0];
    const sleepAtEnd = S.places.filter((p) => TYPES[p.type].group === 'sleep' && Math.abs(p.km - s.b) < 1.5 && p.off < 600).length;
    const rows = [['toilet', 'Vand / toilet'], ['food', 'Mad'], ['shop', 'Indkøb'], ['pub', 'Pub undervejs']].map(([g, lbl]) => { const p = next(g); return p && p !== pub ? [lbl, p, p.km - pos] : null; }).filter(Boolean);
    const tShort = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
    // vejret i dag ved etapens mål
    let wx = '';
    const d = S.weather && S.weather[i];
    if (d) {
      const iso = new Date().toISOString().slice(0, 10); const k = Math.max(0, d.time.indexOf(iso));
      const [ic, lbl] = WX(d.weather_code[k]);
      wx = `<div class="td-wx"><img src="${WX_IMG[ic] || ''}" alt=""><div><b>${Math.round(d.temperature_2m_max[k])}° / ${Math.round(d.temperature_2m_min[k])}°</b><span>${esc(lbl)} · ${d.precipitation_sum[k] >= 0.5 ? Math.round(d.precipitation_sum[k]) + ' mm' : 'tørt'} · vind ${Math.round(d.wind_speed_10m_max[k] / 3.6)} m/s</span></div></div>`;
    }
    // hvor kan du afbryde med bus, tog eller båd på resten af etapen
    if (!ACC.length) computeAccess();
    const exits = accPlaces().filter((g) => g.km > pos + 0.2 && g.km < s.b + 0.3);
    const off = offlineState();
    host.innerHTML = `
      <button class="td-flag ${off.ready ? 'ok' : ''}" id="tdOffline">${off.ready ? `✓ Klar til offline · ${esc(off.when)}` : 'Ikke klar til offline · Gør klar til turen'}</button>
      <div class="td-head">
        <button class="td-nav" id="tdPrev" ${i === 0 || onRoute ? 'disabled' : ''} aria-label="Forrige etape">‹</button>
        <div><small>Etape ${i + 1} af ${st.length}${onRoute ? ' · du er her' : S.stamps.has(i) ? ' · gået' : ''}</small><h3>${esc(s.from)} → ${esc(s.to)}</h3></div>
        <button class="td-nav" id="tdNext" ${i === st.length - 1 || onRoute ? 'disabled' : ''} aria-label="Næste etape">›</button>
      </div>
      <div class="td-big">
        <div><b>${fmtKm(left.km)}</b><span>km ${onRoute ? 'tilbage' : 'i alt'}</span></div>
        <div><b>${fmtM(left.up)}</b><span>m op</span></div>
        <div><b>${tShort(left.hours)}</b><span>timers gang</span></div>
        <div><b>${eta ? hhmm(eta) : sun ? hhmm(sun.set) : '–'}</b><span>${eta ? 'ankomst ca.' : 'solnedgang'}</span></div>
      </div>
      ${onRoute && sun ? `<p class="td-sun">Solnedgang ${hhmm(sun.set)} skotsk tid${eta && eta > sun.set ? ' · <b>du når ikke frem før mørke</b>' : ''}</p>` : ''}
      ${wx}
      <h4 class="td-h">Næste på vejen</h4>
      <ul class="td-list">
        ${rows.map(([lbl, p, dk]) => `<li data-place="${S.places.indexOf(p)}"><span>${lbl}</span><b>${esc(p.name)}</b><em>${fmtKm(dk * scale)} km</em></li>`).join('') || '<li class="td-none">Ingen registrerede faciliteter på resten af etapen.</li>'}
        ${pub ? `<li class="td-pub" data-place="${S.places.indexOf(pub)}"><span>Post-hike pub</span><b>${esc(pub.name)}</b><em>ved målet</em></li>` : ''}
        <li class="td-sleep"><span>Overnatning</span><b>${sleepAtEnd ? `${sleepAtEnd} steder ved ${esc(s.to)}` : `Se Steder ved ${esc(s.to)}`}</b><em></em></li>
      </ul>
      ${exits.length ? `<h4 class="td-h">Afbryd undervejs</h4><ul class="td-list td-exits">${exits.map((g) => `<li data-exit="${esc(g.place)}"><span>${[...new Set(g.pts.map((p) => KIND_LBL[p.kind]))].join(', ')}</span><b>${esc(g.place)}</b><em>${fmtKm((g.km - pos) * scale)} km</em></li>`).join('')}</ul>` : ''}
      <div class="td-actions"><button class="pov-btn pov-main" id="tdShow">Vis etapen</button><button class="pov-btn" id="tdGps">${S.watchId != null ? 'Stop GPS' : 'Start GPS'}</button></div>`;
    $('#tdPrev').addEventListener('click', () => { todayPick = Math.max(0, i - 1); renderToday(true); });
    $('#tdNext').addEventListener('click', () => { todayPick = Math.min(st.length - 1, i + 1); renderToday(true); });
    $('#tdOffline').addEventListener('click', () => { selectTab('more'); });
    $('#tdShow').addEventListener('click', () => { const pts = []; for (let k = s.a; k <= s.b; k += 0.5) pts.push(pointAtKm(k)); fit(pts, 14); if (!wide()) setSheet('peek'); });
    $('#tdGps').addEventListener('click', () => { (S.watchId != null ? stopGps() : startGps()); setTimeout(() => renderToday(true), 300); });
    $$('.td-list li[data-place]').forEach((li) => li.addEventListener('click', () => openPlace(S.places[+li.dataset.place])));
    $$('.td-exits li').forEach((li) => li.addEventListener('click', () => { TP.end = li.dataset.exit; TP.open.planner = true; saveTP(); selectTab('travel'); renderPlanner(); }));
  }
  // ---------- Mere ----------
  function renderMore() {
    const host = $('[data-panel="more"]'); if (!host) return;
    const off = offlineState();
    host.innerHTML = `
      <div class="off-card ${off.ready ? 'ok' : ''}">
        <div class="off-h"><b>${off.ready ? 'Klar til offline' : 'Gør klar til turen'}</b><span>${off.ready ? `Gemt ${esc(off.when)} · ca. ${off.mb} MB` : 'Henter kort, korridor, terræn, steder og fotos, så appen virker uden signal. Brug wifi (ca. 150–250 MB).'}</span></div>
        <div class="off-bar" id="offBar" hidden><i></i></div><p class="off-step" id="offStep"></p>
        <div class="off-btns"><button class="pov-btn pov-main" id="offGo">${off.ready ? 'Opdater' : 'Gør klar til turen'}</button>${off.ready ? '<button class="pov-btn" id="offTest">Sådan tester du</button>' : ''}</div>
      </div>
      <div class="more-grid">
        <button data-go="profile"><b>Højdeprofil</b><span>Hele ruten, stigninger og fald</span></button>
        <button data-go="seg"><b>Strækning A–B</b><span>Afstand, højdemeter og pauser</span></button>
        <button data-go="travel"><b>Transport og billetter</b><span>Bus, tog, båd, ruteplanlægger, afstikkere</span></button>
        <button data-go="dex"><b>Samlebog</b><span>Seværdigheder, pubkort og etapestempler</span></button>
        <button id="moreLayers"><b>Kortlag</b><span>Lysstemning, relief, korridor, fotos</span></button>
        <button id="moreIntro"><b>Startside</b><span>Ruter og pakkeguide</span></button><button id="morePack"><b>Pakkeguide</b><span>3D-rygsæk og pakkeliste</span></button>
      </div>`;
    $$('.more-grid [data-go]').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.go)));
    $('#moreLayers').addEventListener('click', () => { $('#layersPanel').hidden = false; if (!wide()) setSheet('peek'); });
    $('#moreIntro').addEventListener('click', () => (window.RHOME ? window.RHOME.open() : renderIntro(true)));
    $('#morePack').addEventListener('click', () => window.RHOME && window.RHOME.openPack());
    $('#offGo').addEventListener('click', () => prepareTrip());
    const t = $('#offTest'); if (t) t.addEventListener('click', () => toast('Slå flytilstand til, luk R-OUT helt og åbn den igen fra hjemmeskærmen. Kort, korridor, steder og fotos skal stadig være der.', 9000));
  }
  // ---------- Gør klar til turen: gem alt, der skal bruges uden signal ----------
  const TRIP_CACHE = 'r-out-trip-v1';
  const READY_KEY = `r-out:${ROUTE_ID}:offline`;
  function offlineState() {
    const r = store.get(READY_KEY);
    return r ? { ready: true, when: new Date(r.at).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' }), mb: Math.round(r.bytes / 1e6) } : { ready: false };
  }
  function tileXY(lat, lon, z) {
    const n = 2 ** z, x = Math.floor((lon + 180) / 360 * n);
    const r = lat * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
    return [x, y];
  }
  function tilesNear(z, meters) {
    const set = new Set(), dLat = meters / 110540;
    const stepKm = Math.max(0.2, 40075 * Math.cos(56.5 * Math.PI / 180) / 2 ** z / 3);
    for (let k = 0; k <= S.total; k += stepKm) {
      const [la, lo] = pointAtKm(k), dLon = meters / (111320 * Math.cos(la * Math.PI / 180));
      const [x0, y1] = tileXY(la - dLat, lo - dLon, z), [x1, y0] = tileXY(la + dLat, lo + dLon, z);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) set.add(`${z}/${x}/${y}`);
    }
    return [...set].map((k) => k.split('/').map(Number));
  }
  let tripBusy = false;
  async function prepareTrip() {
    if (tripBusy) return; tripBusy = true;
    const bar = $('#offBar'), step = $('#offStep'), btn = $('#offGo');
    const show = (label, f) => { if (bar) { bar.hidden = false; bar.firstElementChild.style.width = Math.round(f * 100) + '%'; } if (step) step.textContent = `${label} · ${Math.round(f * 100)} %`; };
    if (btn) btn.disabled = true;
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* ignorer */ }
    let bytes = 0, failed = 0, total = 0;
    try {
      const cache = await caches.open(TRIP_CACHE);
      const grab = async (url) => {
        total++;
        if (await caches.match(url)) return;
        try { const r = await fetch(url, { mode: 'cors' }); if (r.ok) { const b = await r.clone().blob(); bytes += b.size; await cache.put(url, r); } else failed++; } catch (e) { failed++; }
      };
      const run = async (label, urls, f0, f1) => {
        let i = 0, done = 0;
        const worker = async () => { while (i < urls.length) { const u = urls[i++]; await grab(u); done++; if (done % 8 === 0 || done === urls.length) show(label, f0 + (f1 - f0) * done / urls.length); } };
        await Promise.all(Array.from({ length: 6 }, worker));
      };
      // 1) appen selv og bibliotekerne
      const libs = [...document.querySelectorAll('script[src^="http"], link[rel=stylesheet][href^="http"]')].map((e) => e.src || e.href);
      const fonts = ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic'].flatMap((f) => ['0-255', '256-511', '8192-8447'].map((r) => `https://tiles.openfreemap.org/fonts/${encodeURIComponent(f)}/${r}.pbf`));
      const shell = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/corridor.js', `routes/${ROUTE_ID}.js`, 'manifest.webmanifest', 'icon-180.png'].map((u) => new URL(u, location.href).href);
      await run('App og skrifttyper', [...shell, ...libs, ...fonts], 0, 0.04);
      // 2) det færdigbyggede korridorkort og de faste data
      const base = new URL(PKG_BASE, location.href).href;
      if (S.remotePkg) {
        const man = S.remotePkg;
        await run('Korridorkort (relief og stier)', [...['manifest.json', man.vectors, 'places.json', 'photos.json', 'ele.json'].map((f) => base + f), ...(man.keys || []).map((k) => `${base}rel/${k}.${man.ext || 'webp'}`)], 0.04, 0.3);
      } else {
        show('Bygger korridorkort på telefonen (det færdige findes ikke endnu)', 0.04);
        store.set(PKG_OK_KEY, true); pkgShown = null; await ensurePackage('user');
      }
      // 3) terræn til 3D og relief
      const dem = []; for (const z of [8, 9, 10, 11, 12, 13]) for (const [zz, x, y] of tilesNear(z, z >= 12 ? 1500 : 4000)) dem.push(MTH_URL(zz, x, y));
      await run('Terræn', dem, 0.3, 0.45);
      // 4) baggrundskort: satellit og kortdata langs ruten
      const sat = []; for (const z of [9, 10, 11, 12, 13, 14]) for (const [zz, x, y] of tilesNear(z, z >= 13 ? 1200 : 4000)) sat.push(`https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${zz}/${y}/${x}`);
      await run('Satellitkort langs ruten', sat, 0.45, 0.62);
      try {
        const tj = await fetchJson('https://tiles.openfreemap.org/planet', {}, 15000);
        const omt = [`https://tiles.openfreemap.org/planet`]; for (const z of [6, 7, 8, 9, 10, 11, 12, 13, 14]) for (const [zz, x, y] of tilesNear(z, z >= 13 ? 1200 : 5000)) omt.push(tj.tiles[0].replace('{z}', zz).replace('{x}', x).replace('{y}', y));
        await run('Kortdata (navne, søer, toppe)', omt, 0.62, 0.74);
      } catch (e) { failed++; total++; }
      // 5) fotos
      await run('Fotos', S.photos.map((p) => p.u), 0.74, 0.8);
      // 6) dine egne skarpe satellitbilleder i korridoren (gemmes kun på din telefon)
      const satKey = `${ROUTE.id}:sat:${S.corridorM}`;
      if (!(await RoutCorridor.loadSat(satKey).catch(() => null))) {
        const tj = await fetchJson('https://tiles.openfreemap.org/planet', {}, 15000).catch(() => ({ tiles: [''] }));
        await RoutCorridor.build({ pkg: satKey, routeId: ROUTE.id, line: S.line, corridor: S.corridor, tileUrl: tj.tiles[0], onlySat: true },
          (m) => { if (m.type === 'progress') show('Skarpe satellitbilleder i korridoren', 0.8 + 0.2 * m.f); });
        await RoutCorridor.loadSat(satKey).catch(() => null);
      }
      let est = bytes; try { const q = await navigator.storage.estimate(); if (q.usage) est = q.usage; } catch (e) { /* ignorer */ }
      if (failed > total * 0.05) {
        store.set(READY_KEY, null);
        toast(`Kun delvist klar: ${total - failed} af ${total} dele blev hentet. Prøv igen på wifi; det, der allerede er hentet, gemmes.`, 9000);
      } else {
        store.set(READY_KEY, { at: Date.now(), bytes: est, failed });
        toast(failed ? `R-OUT er klar til offline (${failed} af ${total} kortfliser manglede).` : 'R-OUT er klar til offline.', 6000);
      }
    } catch (e) {
      toast('Kunne ikke gøre klar: ' + e.message, 8000);
    } finally {
      tripBusy = false; renderMore(); renderToday(true);
    }
  }
  // ---------- kompas: kortet drejer med telefonen ----------
  const COMPASS = { on: false, heading: null, last: 0, lastRot: 0 };
  function onOrient(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; // iPhone
    else if (e.absolute && e.alpha != null) h = (360 - e.alpha + ((screen.orientation && screen.orientation.angle) || 0)) % 360;
    if (h == null || !Number.isFinite(h)) return;
    // udglatning
    if (COMPASS.heading == null) COMPASS.heading = h;
    else { let d = ((h - COMPASS.heading + 540) % 360) - 180; COMPASS.heading = (COMPASS.heading + d * 0.25 + 360) % 360; }
    const now = performance.now();
    if (now - COMPASS.last < 120) return; COMPASS.last = now;
    if (walker) { const hd = walker.getElement().querySelector('.heading'); hd.hidden = false; hd.style.transform = `rotate(${COMPASS.heading - mapB.getBearing()}deg)`; }
    const diff = Math.abs(((COMPASS.heading - mapB.getBearing() + 540) % 360) - 180);
    if (diff > 4 && now - COMPASS.lastRot > 250 && !mapB.isMoving()) { COMPASS.lastRot = now; mapB.rotateTo(COMPASS.heading, { duration: 250, easing: (t) => t }); }
  }
  async function setCompass(on) {
    const btn = $('#btnCompass');
    if (on) {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const r = await DeviceOrientationEvent.requestPermission();
          if (r !== 'granted') { toast('Giv R-OUT adgang til bevægelse og retning for at bruge kompasset.'); return; }
        }
      } catch (e) { toast('Kompasset kunne ikke startes: ' + e.message); return; }
      if (!('ondeviceorientation' in window) && !('ondeviceorientationabsolute' in window)) { toast('Denne enhed har ikke kompas.'); return; }
      window.addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onOrient);
      COMPASS.on = true; COMPASS.heading = null;
      toast('Kompas til: kortet drejer med telefonen. Hold den vandret.', 3500);
    } else {
      window.removeEventListener('deviceorientationabsolute', onOrient); window.removeEventListener('deviceorientation', onOrient);
      COMPASS.on = false; COMPASS.heading = null;
      mapB.easeTo({ bearing: 0, duration: 400 });
    }
    btn.classList.toggle('active', COMPASS.on); btn.setAttribute('aria-pressed', String(COMPASS.on));
  }
  $('#btnCompass').addEventListener('click', () => setCompass(!COMPASS.on));
  mapB.on('rotate', () => { const n = $('#btnCompass svg'); if (n) n.style.transform = `rotate(${-mapB.getBearing()}deg)`; });
  // ---------- post-hike pub ----------
  const stagePubs = (i) => S.places.filter((p) => p.type === 'pub' && p.stage === i && !p.detour && !p.lunch).sort((a, b) => (b.pick ? 1 : 0) - (a.pick ? 1 : 0));
  function showPubRoute(p) {
    const from = S.me ? [S.me.lat, S.me.lon] : pointAtKm(p.km);
    setData('detour', FC([lineF([from, [p.lat, p.lon]], { name: `Til ${p.name}` })]));
    fit([from, [p.lat, p.lon]], 16);
  }
  function pubInvite(i) {
    const p = stagePubs(i)[0]; if (!p) return;
    const el = $('#pubPop');
    const d = S.me ? hav([S.me.lat, S.me.lon], [p.lat, p.lon]) * 1000 : null;
    el.innerHTML = `<div class="pub-inner"><div class="pub-ic">${svg('pint')}</div><div class="pub-t"><small>Etape ${i + 1} gennemført · post-hike pub</small><b>${esc(p.name)}</b><span>${d != null ? (d < 1000 ? fmtM(d) + ' m herfra' : fmtKm(d / 1000) + ' km herfra') : ''}</span></div>
      <div class="pub-btns"><button class="pov-btn pov-main" id="pubGo">Vis vej</button><button class="pov-btn" id="pubInfo">Om puben</button><button class="pov-btn" id="pubNo">Senere</button></div></div>`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    const close = () => { el.hidden = true; clearTimeout(el._t); };
    $('#pubGo').addEventListener('click', () => { close(); showPubRoute(p); });
    $('#pubInfo').addEventListener('click', () => { close(); openPlace(p); });
    $('#pubNo').addEventListener('click', close);
    clearTimeout(el._t); el._t = setTimeout(close, 20000);
  }
  // ---------- højdeprofil ----------
  const canvas = $('#profile');
  let hoverMarker = null, hoverKm = null;
  function drawProfile() {
    const P = S.profile; if (!P.length || canvas.offsetParent === null) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d'); c.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const muted = css.getPropertyValue('--mist-2').trim(), grid = css.getPropertyValue('--moss-3').trim(), fg = css.getPropertyValue('--mist').trim();
    const padL = 40, padR = 8, padT = 10, padB = 20;
    const maxE = Math.ceil(Math.max(...P.map((p) => p.ele)) / 100) * 100 || 100;
    const scale = ROUTE.officialKm / S.total;
    const x = (km) => padL + (km / S.total) * (W - padL - padR);
    const y = (e) => padT + (1 - e / maxE) * (H - padT - padB);
    c.font = '11px ' + css.getPropertyValue('--font-body');
    c.fillStyle = muted; c.strokeStyle = grid; c.lineWidth = 1;
    for (let e = 0; e <= maxE; e += maxE > 400 ? 200 : 100) {
      c.beginPath(); c.moveTo(padL, y(e) + .5); c.lineTo(W - padR, y(e) + .5); c.stroke();
      c.textAlign = 'right'; c.fillText(e + ' m', padL - 4, y(e) + 4);
    }
    c.textAlign = 'center';
    for (let k = 0, st = ROUTE.officialKm > 170 ? 40 : 20; k <= ROUTE.officialKm; k += st) c.fillText(k + ' km', Math.min(W - 20, x(k / scale)), H - 5);
    c.globalAlpha = .9;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i];
      c.fillStyle = GRADE_COLORS[gradeClass(gradeAt(b.d))];
      c.beginPath(); c.moveTo(x(a.d), y(0)); c.lineTo(x(a.d), y(a.ele)); c.lineTo(x(b.d), y(b.ele)); c.lineTo(x(b.d), y(0)); c.closePath(); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(0,0,0,.35)';
    for (const s of stageBounds()) { c.beginPath(); c.moveTo(x(s.b) + .5, padT); c.lineTo(x(s.b) + .5, y(0)); c.stroke(); }
    const mark = (km, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(x(km), y(eleAt(km)), r, 0, 7); c.fill(); };
    if (S.me) { mark(S.me.km, fg, 6); mark(S.me.km, '#8fd18a', 4); }
    if (hoverKm != null) { c.strokeStyle = fg; c.beginPath(); c.moveTo(x(hoverKm), padT); c.lineTo(x(hoverKm), y(0)); c.stroke(); mark(hoverKm, fg, 4); }
    canvas._x = { padL, padR, W };
  }
  function onProfilePointer(e) {
    const g = canvas._x; if (!g) return;
    const r = canvas.getBoundingClientRect();
    const km = Math.max(0, Math.min(S.total, ((e.clientX - r.left - g.padL) / (g.W - g.padL - g.padR)) * S.total));
    hoverKm = km;
    const st = stageBounds().find((s) => km >= s.a && km <= s.b) || stageBounds()[0];
    $('#profileStats').innerHTML = `<span>Km <b>${fmtKm(km * ROUTE.officialKm / S.total)}</b></span><span>Højde <b>${fmtM(eleAt(km))} m</b></span><span>Hældning <b>${fmtKm(gradeAt(km), 0)} %</b></span><span>${esc(st.from)} – ${esc(st.to)}</span>`;
    const ll = pointAtKm(km);
    if (!hoverMarker) hoverMarker = htmlMarker('<div class="hover-dot"></div>', ll);
    else hoverMarker.setLngLat(xy(ll));
    const pt = mapB.project(xy(ll)), cv = mapB.getCanvas();
    if (pt.x < 60 || pt.y < 60 || pt.x > cv.clientWidth - 60 || pt.y > cv.clientHeight - 60) mapB.easeTo({ center: xy(ll), duration: 300 });
    drawProfile();
  }
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); onProfilePointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') onProfilePointer(e); });
  window.addEventListener('resize', drawProfile);

  // ---------- GPS og vandreren ----------
  let walker = null;
  function updateMe(lat, lon, acc, heading) {
    if (heading == null && S.lastPos && hav(S.lastPos, [lat, lon]) > 0.005) {
      const t = Math.PI / 180, [a, b] = [S.lastPos, [lat, lon]];
      const yy = Math.sin((b[1] - a[1]) * t) * Math.cos(b[0] * t);
      const xx = Math.cos(a[0] * t) * Math.sin(b[0] * t) - Math.sin(a[0] * t) * Math.cos(b[0] * t) * Math.cos((b[1] - a[1]) * t);
      heading = (Math.atan2(yy, xx) / t + 360) % 360;
    }
    S.lastPos = [lat, lon];
    if (!walker) {
      walker = htmlMarker('<div class="walker"><div class="ring"></div><div class="ring"></div><div class="heading"></div><div class="body"></div></div>', [lat, lon]);
      walker.getElement().style.zIndex = 10;
    } else walker.setLngLat([lon, lat]);
    const hd = walker.getElement().querySelector('.heading');
    if (COMPASS.on && COMPASS.heading != null) heading = COMPASS.heading;
    hd.hidden = heading == null;
    if (heading != null) hd.style.transform = `rotate(${heading - mapB.getBearing()}deg)`;
    if (S.follow) mapB.easeTo({ center: [lon, lat], duration: 400 });
    const loc = locate(lat, lon);
    S.me = { lat, lon, km: loc.km, off: loc.off };
    // etapestempel, når man når en etapes slutpunkt
    stageBounds().forEach((st, i) => {
      if (!S.stamps.has(i) && loc.km >= st.b - 0.15 && loc.km <= st.b + 1 && loc.off < 300) { S.stamps.add(i); store.set(STAMP_KEY, [...S.stamps]); showStamp(i); setTimeout(() => pubInvite(i), 4200); }
    });
    updatePhotoStrip(loc.km);
    if (!S.walkedKm || Math.abs(S.walkedKm - loc.km) > 0.02) {
      S.walkedKm = loc.km;
      const pts = []; for (let k = 0; k < loc.km; k += 0.05) pts.push(pointAtKm(k)); pts.push(pointAtKm(loc.km));
      setData('walked', pts.length > 1 ? FC([routeF(pts)]) : FC([]));
    }
    updateHud();
    checkDiscoveries(lat, lon);
    if (!$('[data-panel="today"]').hidden) renderToday();
    if (!$('[data-panel="profile"]').hidden) drawProfile();
  }
  function updateHud() {
    const m = S.me; if (!m) return;
    $('#hud').hidden = false;
    const scale = ROUTE.officialKm / S.total;
    $('#hudKm').textContent = fmtKm(m.km * scale);
    $('#hudTotal').textContent = fmtKm(ROUTE.officialKm, 0);
    $('#hudBar').style.width = (100 * m.km / S.total).toFixed(1) + '%';
    const lines = [];
    if (m.off > 200) lines.push(`<b style="color:var(--bracken)">${fmtM(m.off)} m fra ruten</b>`);
    const want = (g) => S.places.find((p) => p.km > m.km + 0.05 && TYPES[p.type].group === g && p.off < 400);
    for (const [g, lbl] of [['sleep', 'Overnatning'], ['food', 'Mad'], ['pub', 'Pub'], ['toilet', 'Toilet/vand']]) {
      const p = want(g); if (p) lines.push(`${lbl}: <b>${fmtKm((p.km - m.km) * scale)} km</b> · ${esc(p.name)}`);
    }
    $('#hudNext').innerHTML = lines.join('<br>');
  }
  function checkDiscoveries(lat, lon) {
    for (const p of S.places) {
      if (!TYPES[p.type].collect || S.dex.has(p.key)) continue;
      if (hav([lat, lon], [p.lat, p.lon]) * 1000 <= (TYPES[p.type].catchM || CATCH_RADIUS_M)) {
        S.dex.add(p.key); store.set(DEX_KEY, [...S.dex]);
        showFoundCard(p);
        drawPlaces();
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* ignorer */ }
      }
    }
  }
  function startGps() {
    if (!('geolocation' in navigator)) { toast('Din browser kan ikke give position.'); return; }
    stopDemo();
    keepAwake(true);
    S.follow = true; $('#btnLocate').classList.add('active');
    mapB.easeTo({ zoom: Math.max(mapB.getZoom(), 15) });
    S.watchId = navigator.geolocation.watchPosition(
      (pos) => updateMe(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, Number.isFinite(pos.coords.heading) ? pos.coords.heading : null),
      (err) => { toast(err.code === 1 ? 'Giv siden adgang til position i browserens indstillinger.' : 'Kunne ikke finde din position.'); stopGps(); },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 25000 }
    );
  }
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* ikke tilladt her */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.watchId != null) keepAwake(true); });
  function stopGps() {
    keepAwake(false);
    if (S.watchId != null) navigator.geolocation.clearWatch(S.watchId);
    S.watchId = null; S.follow = false; $('#btnLocate').classList.remove('active');
  }
  $('#btnLocate').addEventListener('click', () => (S.watchId != null ? stopGps() : startGps()));
  mapB.on('dragstart', () => { if (S.follow) { S.follow = false; toast('Kortet følger dig ikke længere. Tryk på knappen igen.', 2200); } });

  function startDemo() {
    if (!S.line.length) return;
    stopGps();
    S.follow = true; $('#btnDemo').classList.add('active');
    if (S.demoKm >= S.total - 0.1) S.demoKm = 0;
    const p0 = pointAtKm(S.demoKm);
    mapB.easeTo({ center: xy(p0), zoom: 15, pitch: S.on.d3 ? 60 : 0, duration: 800 });
    S.demoTimer = setInterval(() => {
      S.demoKm = Math.min(S.total, S.demoKm + 0.06);
      const p = pointAtKm(S.demoKm);
      updateMe(p[0], p[1], 8, null);
      if (S.on.d3) { const ahead = pointAtKm(S.demoKm + 0.4); mapB.easeTo({ center: xy(p), bearing: (Math.atan2(ahead[1] - p[1], (ahead[0] - p[0]) * 1.8) * 180 / Math.PI), duration: 240, easing: (t) => t }); }
      if (S.demoKm >= S.total) stopDemo();
    }, 250);
  }
  function stopDemo() {
    clearInterval(S.demoTimer); S.demoTimer = null;
    $('#btnDemo').classList.remove('active');
    if (S.watchId == null) S.follow = false;
  }
  $('#btnDemo').addEventListener('click', () => (S.demoTimer ? stopDemo() : startDemo()));
  $('#btnFit').addEventListener('click', () => { if (S.line.length) { mapB.easeTo({ pitch: S.on.d3 ? 45 : 0, bearing: 0, duration: 300 }); fit(S.line); } });

  // ---------- lys, himmel og farver ----------
  const MOODS = {
    dag:   { label: 'Dag', sky: '#7fb2dd', horizon: '#d9e6ee', fog: '#cfdde6', ground: 0.3, horizonFog: 0.55,
             sat: { 'raster-saturation': 0.14, 'raster-contrast': 0.12, 'raster-brightness-min': 0.03, 'raster-brightness-max': 1, 'raster-hue-rotate': 0 }, mask: '#0d1511' },
    aften: { label: 'Aftenlys', sky: '#3d5c8f', horizon: '#f3b27a', fog: '#e9a47b', ground: 0.45, horizonFog: 0.7,
             sat: { 'raster-saturation': 0.08, 'raster-contrast': 0.18, 'raster-brightness-min': 0.0, 'raster-brightness-max': 0.86, 'raster-hue-rotate': -10 }, mask: '#1b1022' },
    graa:  { label: 'Skotsk gråvejr', sky: '#98a3aa', horizon: '#c7ced1', fog: '#b9c2c6', ground: 0.6, horizonFog: 0.85,
             sat: { 'raster-saturation': -0.3, 'raster-contrast': 0.06, 'raster-brightness-min': 0.07, 'raster-brightness-max': 0.9, 'raster-hue-rotate': 0 }, mask: '#1b2226' }
  };
  const MOOD_KEY = 'r-out:mood';
  const LIGHTS = { // 3D-lyset til de faste stemninger (sol: øst, op, syd)
    dag: { sun: [-0.5, 0.95, 0.4], sunColor: '#fff3dc', sunPower: 1.9, hemi: '#eaf2ee', hemiGround: '#59604a', hemiPower: 2.3, cloud: 0.25, night: 0, rain: 0, wind: 0.8, day: 1 },
    aften: { sun: [-0.85, 0.2, 0.3], sunColor: '#ffb066', sunPower: 2.3, hemi: '#f0d3bd', hemiGround: '#4a4438', hemiPower: 1.6, cloud: 0.3, night: 0, rain: 0, wind: 0.5, day: 0.75 },
    graa: { sun: [-0.4, 0.8, 0.4], sunColor: '#eef1f2', sunPower: 0.6, hemi: '#dfe6e8', hemiGround: '#565b50', hemiPower: 2.2, cloud: 0.95, night: 0, rain: 0, wind: 1.3, day: 0.8 }
  };
  // Solens plads på himlen: højde og retning i grader (retning fra nord, med uret)
  function sunPos(lat, lon, date) {
    const rad = Math.PI / 180, d = date.getTime() / 864e5 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * d) * rad, L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = 23.439 * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), H = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * rad - ra, f = lat * rad;
    return { alt: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / rad, az: (Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H)) / rad + 360) % 360 };
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mixHex = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }, clamp01 = (v) => Math.max(0, Math.min(1, v));
  // farver efter solens højde: nat, skumring, solopgang/solnedgang, lav sol, dag
  const SKYS = [[-14, '#0f1a2e', '#22314a', '#8fa6d8', 0.35, 0.5], [-7, '#1f3157', '#56607f', '#93a3cf', 0.4, 0.55], [-1, '#37568c', '#e79a6b', '#ff9a5a', 1.1, 0.72], [4, '#5a86bd', '#f2c08e', '#ffb673', 2.1, 0.86], [12, '#76a9d8', '#dfe3e2', '#ffe3bb', 2.1, 0.96], [28, '#7fb2dd', '#d9e6ee', '#fff3dc', 1.95, 1]];
  const HOUR = { shift: null, now: null }; // now: vejret lige nu; shift: "prøv et andet tidspunkt" (time på døgnet)
  function autoMood() {
    const c = mapB.getCenter(), date = new Date(); if (HOUR.shift != null) date.setTime(date.getTime() + (HOUR.shift - (date.getHours() + date.getMinutes() / 60)) * 3600e3);
    const p = sunPos(c.lat, c.lng, date); let i = 0; while (i < SKYS.length - 2 && p.alt > SKYS[i + 1][0]) i++;
    const A = SKYS[i], B = SKYS[i + 1], t = clamp01((p.alt - A[0]) / (B[0] - A[0])), num = (k) => A[k] + (B[k] - A[k]) * t, day = num(5);
    const w = HOUR.now || {}, cloud = clamp01((w.cloud ?? 35) / 100), fog = w.code >= 45 && w.code <= 48, rain = clamp01((w.rain || 0) / 2.5), grey = cloud ** 2 * 0.8, lum = clamp01(day * 1.15 - 0.15);
    const sky = mixHex(mixHex(A[1], B[1], t), mixHex('#1a222c', '#95a2ab', lum), grey), hor = mixHex(mixHex(A[2], B[2], t), mixHex('#2b343d', '#c4ccd0', lum), grey), a = Math.max(p.alt, 5) * Math.PI / 180, z = p.az * Math.PI / 180, golden = clamp01(1 - Math.abs(p.alt - 3) / 9) * (1 - grey);
    const mood = { label: 'Lige nu', sky, horizon: hor, fog: mixHex(hor, sky, 0.12), ground: fog ? 0.05 : 0.32 + 0.25 * grey, horizonFog: fog ? 1 : 0.55 + 0.3 * grey, mask: day > 0.8 ? '#0d1511' : '#0b1018',
      sat: { 'raster-saturation': 0.12 - 0.34 * grey - 0.25 * (1 - day), 'raster-contrast': 0.12, 'raster-brightness-min': 0.03 * day, 'raster-brightness-max': Math.max(0.5, day - 0.08 * grey), 'raster-hue-rotate': -9 * golden } };
    const night = clamp01((-p.alt - 5) / 8), moon = night > 0.5; // om natten lyser månen svagt og blåt
    const light = { sun: moon ? [0.4, 0.8, 0.45] : [Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)], sunColor: mixHex(A[3], B[3], t), sunPower: num(4) * (1 - 0.8 * grey), hemi: mixHex(sky, '#ffffff', 0.35 + 0.35 * lum), hemiGround: mixHex('#1c2228', '#59604a', lum), hemiPower: 1.35 + 0.95 * lum, cloud, night, rain: rain, wind: 0.4 + Math.min(1.6, (w.wind ?? 15) / 25), day: Math.max(0.3, day) };
    return { mood, light, alt: p.alt };
  }
  async function loadNow() { // vejret lige nu, dér hvor man kigger
    const c = mapB.getCenter(); if (HOUR.at && Date.now() - HOUR.at < 20 * 60e3 && Math.hypot(c.lat - HOUR.la, (c.lng - HOUR.lo) * 0.56) < 0.12) return; HOUR.at = Date.now(); HOUR.la = c.lat; HOUR.lo = c.lng;
    try { const d = (await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lng.toFixed(2)}&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`, {}, 12000)), w = d.current;
      HOUR.now = { code: w.weather_code, cloud: w.cloud_cover, rain: w.precipitation, wind: w.wind_speed_10m, t: w.temperature_2m, snowfall: w.weather_code >= 71 && w.weather_code <= 86 && ![80, 81, 82].includes(w.weather_code), mean: (d.daily.temperature_2m_max[0] + d.daily.temperature_2m_min[0]) / 2, ele: d.elevation }; applyAtmosphere(); updateSnow(); } catch (e) { HOUR.at = Date.now() - 17 * 60e3; }
  }
  S.mood = store.get(MOOD_KEY + '2') === 'auto' || MOODS[store.get(MOOD_KEY + '2')] ? store.get(MOOD_KEY + '2') : 'auto';
  function applyAtmosphere() {
    const A = S.mood === 'auto' ? autoMood() : { mood: MOODS[S.mood], light: LIGHTS[S.mood] }, M = A.mood; TREES.env = { ...A.light, zenith: M.sky, horizon: M.horizon, fog: M.fog };
    for (const [k, v] of Object.entries(M.sat)) mapB.setPaintProperty('sat', k, v);
    for (let k = 0; k < MASK_STEPS.length; k++) if (mapB.getLayer('mask-' + k)) mapB.setPaintProperty('mask-' + k, 'fill-color', M.mask);
    try {
      if (mapB.setSky) mapB.setSky({ 'sky-color': M.sky, 'horizon-color': M.horizon, 'fog-color': M.fog, 'sky-horizon-blend': 0.6,
        'horizon-fog-blend': POV.on ? Math.min(1, M.horizonFog + 0.1) : M.horizonFog, 'fog-ground-blend': POV.on ? Math.max(0.25, M.ground - 0.1) : M.ground, 'atmosphere-blend': 0.8 });
    } catch (e) { /* ældre version */ }
    document.documentElement.dataset.mood = S.mood;
    if (TREES.api) TREES.api.setEnv(TREES.env);
    clearTimeout(TREES.rtt); TREES.rtt = setTimeout(() => { if (mapB.terrain) { mapB.terrain.sourceCache.freeRtt(); mapB.triggerRepaint(); } }, 450); // jorden er gemt som billeder i 3D: tegn dem om, når farverne er skiftet
    updateRain();
  }

  // ---------- 3D ----------
  function set3D(on, animate = true) {
    if (!started) return;
    S.on.d3 = on;
    mapB.setTerrain(on ? { source: 'dem', exaggeration: TERRAIN_EXAGGERATION } : null);
    applyAtmosphere();
    $('#chip3d').setAttribute('aria-pressed', String(on));
    if (animate) mapB.easeTo({ pitch: on ? 60 : 0, bearing: on ? mapB.getBearing() : 0, duration: 900 });
  }

  // ---------- flyvetur over en etape (filmisk kamera langs ruten) ----------
  const FLY = { on: false, raf: null, bearing: null };
  function flyStage(i) {
    if (!started || !S.line.length) return;
    stopFly(); stopDemo(); stopGps(); if (POV.on) exitPov();
    const st = stageBounds()[i];
    const secs = Math.max(30, Math.min(75, st.km * 3.2));
    set3D(true, false);
    FLY.on = true; FLY.bearing = null;
    $('#flyBar').hidden = false;
    $('#flyTitle').textContent = `Flyver over etape ${i + 1}: ${st.from} – ${st.to}`;
    if (!wide()) setSheet('peek'); else if (!PANEL.pinned) setPanel(false);
    const start = performance.now() + 900;
    const p0 = pointAtKm(st.a + 0.3);
    mapB.easeTo({ center: xy(p0), zoom: 14.2, pitch: 64, bearing: bearingAt(st.a + 0.1), duration: 900 });
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const step = (now) => {
      if (!FLY.on) return;
      const t = Math.max(0, (now - start) / (secs * 1000));
      if (now >= start) {
        const km = st.a + (st.b - st.a) * ease(Math.min(1, t));
        const target = pointAtKm(Math.min(S.total, km + 0.35));
        let br = bearingAt(km);
        if (FLY.bearing != null) { const d = ((br - FLY.bearing + 540) % 360) - 180; br = FLY.bearing + d * 0.04; }
        FLY.bearing = br;
        mapB.jumpTo({ center: xy(target), bearing: br, pitch: 64, zoom: 14.2 });
        const scale = ROUTE.officialKm / S.total;
        $('#flyInfo').textContent = `km ${fmtKm(km * scale)} · ${fmtM(eleAt(km))} m o.h.`;
        updatePhotoStrip(km);
      }
      if (t >= 1) { stopFly(); toast(`Ankommet: ${st.to}`, 2500); return; }
      FLY.raf = requestAnimationFrame(step);
    };
    FLY.raf = requestAnimationFrame(step);
  }
  function stopFly() {
    if (!FLY.on) return;
    FLY.on = false; cancelAnimationFrame(FLY.raf);
    setTimeout(() => updatePhotoStrip(null), 0);
    $('#flyBar').hidden = true;
  }
  $('#flyStop').addEventListener('click', stopFly);
  for (const ev of ['mousedown', 'wheel', 'touchstart']) mapB.getCanvasContainer().addEventListener(ev, () => { if (FLY.on) stopFly(); }, { passive: true });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && FLY.on) stopFly(); });

  // ---------- strækning mellem to punkter ----------
  const SEG = { a: null, b: null, mA: null, mB: null };
  const PAUSE_SCORE = { food: 3, pub: 3, toilet: 2, water: 2, viewpoint: 2, attraction: 1.5, memorial: 1, camp: 1, sleep: 1, shop: 1.5 };
  function metersPerPixel() {
    const lat = mapB.getCenter().lat;
    return 40075016 * Math.cos(lat * Math.PI / 180) / (512 * 2 ** mapB.getZoom());
  }
  function walkTime(km, up, down) {
    // Naismith: 4,5 km/t + 1 time pr. 600 m stigning; stejle nedkørsler (>12 %) koster lidt ekstra
    return km / 4.5 + up / 600 + down / 1800;
  }
  const fmtTime = (h) => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} t ${m % 60} min`; };
  function segStats(a, b) {
    const P = S.profile, scale = ROUTE.officialKm / S.total;
    let up = 0, down = 0, minE = Infinity, maxE = -Infinity, steep = { g: 0, km: a };
    const i0 = Math.max(0, Math.floor(a / PROFILE_STEP_KM)), i1 = Math.min(P.length - 1, Math.ceil(b / PROFILE_STEP_KM));
    for (let i = i0; i <= i1; i++) {
      minE = Math.min(minE, P[i].ele); maxE = Math.max(maxE, P[i].ele);
      if (i > i0) { const d = P[i].ele - P[i - 1].ele; if (d > 0) up += d; else down -= d; }
      const g = gradeAt(P[i].d); if (Math.abs(g) > Math.abs(steep.g)) steep = { g, km: P[i].d };
    }
    const km = (b - a) * scale;
    const hours = walkTime(km, up, down);
    const inside = S.places.filter((p) => p.km >= a - 0.1 && p.km <= b + 0.1 && p.off < 400);
    // pauseforslag: et pr. ca. 2 timers gang (mindst ét), valgt blandt steder tæt på målpunktet
    const nPause = Math.max(1, Math.round(hours / 2));
    const used = new Set(), pauses = [];
    for (let k = 1; k <= nPause; k++) {
      const target = a + (b - a) * k / (nPause + 1);
      let best = null, bestScore = -Infinity;
      for (const p of inside) {
        if (used.has(p) || !PAUSE_SCORE[p.type]) continue;
        const dist = Math.abs(p.km - target);
        if (dist > Math.max(3, (b - a) / (nPause + 1))) continue;
        const score = PAUSE_SCORE[p.type] - dist * 0.6 - p.off / 400 + (p.src === 'curated' ? 0.3 : 0);
        if (score > bestScore) { bestScore = score; best = p; }
      }
      if (best) { used.add(best); pauses.push({ p: best, at: walkTime((best.km - a) * scale, 0, 0) + up * ((best.km - a) / (b - a)) / 600 }); }
      else pauses.push({ p: null, km: target, at: hours * k / (nPause + 1) });
    }
    return { a, b, km, up, down, minE, maxE, hours, steep, inside, pauses, scale };
  }
  function setSegPoint(km) {
    if (SEG.a == null || SEG.b != null) { SEG.a = km; SEG.b = null; }
    else { SEG.b = km; if (SEG.b < SEG.a) [SEG.a, SEG.b] = [SEG.b, SEG.a]; if (SEG.b - SEG.a < 0.05) SEG.b = null; }
    const pin = (lbl) => `<div class="seg-pin">${lbl}</div>`;
    if (SEG.mA) SEG.mA.remove(); if (SEG.mB) SEG.mB.remove(); SEG.mA = SEG.mB = null;
    SEG.mA = htmlMarker(pin('A'), pointAtKm(SEG.a), { anchor: 'bottom' });
    SEG.mA.getElement().style.zIndex = 9;
    if (SEG.b != null) {
      SEG.mB = htmlMarker(pin('B'), pointAtKm(SEG.b), { anchor: 'bottom' });
      SEG.mB.getElement().style.zIndex = 9;
      const pts = []; for (let k = SEG.a; k < SEG.b; k += 0.05) pts.push(pointAtKm(k)); pts.push(pointAtKm(SEG.b));
      setData('segment', FC([routeF(pts)]));
      renderSeg(); selectTab('seg');
    } else {
      setData('segment', FC([]));
      toast('Punkt A er sat. Tryk på ruten igen for punkt B.', 2600);
      renderSeg();
    }
  }
  function clearSeg() {
    SEG.a = SEG.b = null;
    if (SEG.mA) SEG.mA.remove(); if (SEG.mB) SEG.mB.remove(); SEG.mA = SEG.mB = null;
    setData('segment', FC([])); renderSeg();
  }
  function placeName(km) { // nærmeste kendte sted eller etape til at navngive et punkt
    const near = S.places.filter((p) => p.src === 'curated' && Math.abs(p.km - km) < 1.2 && p.off < 500).sort((x, y) => Math.abs(x.km - km) - Math.abs(y.km - km))[0];
    return near ? `ved ${near.name}` : '';
  }
  function renderSeg() {
    const el = $('[data-panel="seg"]');
    if (SEG.a == null) {
      el.innerHTML = '<p class="lead">Tryk på to punkter på ruten, så beregnes afstand, højdemeter, gåtid og forslag til pauser mellem dem.</p>';
      return;
    }
    if (SEG.b == null) {
      el.innerHTML = `<p class="lead">Punkt A: km ${fmtKm(SEG.a * ROUTE.officialKm / S.total)} ${esc(placeName(SEG.a))}. Tryk på ruten igen for punkt B.</p><button class="link-btn" id="segClear">Nulstil</button>`;
      $('#segClear').addEventListener('click', clearSeg);
      return;
    }
    const r = segStats(SEG.a, SEG.b);
    const counts = {};
    for (const p of r.inside) { const g = TYPES[p.type].group; counts[g] = (counts[g] || 0) + 1; }
    const facil = GROUPS.filter((g) => counts[g.id]).map((g) => `<span class="chip" aria-pressed="false"><span class="dot" style="background:${g.color}"></span>${g.label}: ${counts[g.id]}</span>`).join('');
    el.innerHTML = `
      <div class="seg-head">
        <div><span class="seg-pin small">A</span> km ${fmtKm(SEG.a * r.scale)} <span class="muted">${esc(placeName(SEG.a))}</span></div>
        <div><span class="seg-pin small">B</span> km ${fmtKm(SEG.b * r.scale)} <span class="muted">${esc(placeName(SEG.b))}</span></div>
      </div>
      <div class="stats stats-4">
        <div class="stat"><b>${fmtKm(r.km)} km</b><span>Vandreafstand</span></div>
        <div class="stat"><b>${fmtTime(r.hours)}</b><span>Gåtid uden pauser</span></div>
        <div class="stat"><b>↑ ${fmtM(r.up)} m</b><span>Stigning</span></div>
        <div class="stat"><b>↓ ${fmtM(r.down)} m</b><span>Nedstigning</span></div>
      </div>
      <canvas id="segProfile" height="110" aria-label="Højdeprofil for strækningen"></canvas>
      <p class="seg-facts">Laveste punkt ${fmtM(r.minE)} m · højeste ${fmtM(r.maxE)} m · stejleste sted ${fmtKm(Math.abs(r.steep.g), 0)} % ${r.steep.g >= 0 ? 'op' : 'ned'} ved km ${fmtKm(r.steep.km * r.scale)}</p>
      <h3 class="section-title">Forslag til pauser</h3>
      <ol class="pause-list">${r.pauses.map((x) => x.p ? `
        <li data-i="${S.places.indexOf(x.p)}"><div class="poi" style="background:${TYPES[x.p.type].color}">${svg(TYPES[x.p.type].icon)}</div>
          <div><div class="p-name">${esc(x.p.name)}</div><div class="p-sub">${TYPES[x.p.type].label} · efter ca. ${fmtTime(x.at)} · km ${fmtKm(x.p.km * r.scale)}${x.p.off >= 30 ? ` · ${fmtM(x.p.off)} m fra ruten` : ''}</div></div></li>` : `
        <li class="no-fac"><div class="poi" style="background:var(--moss-3)">${svg('tent')}</div>
          <div><div class="p-name">Naturpause ved km ${fmtKm(x.km * r.scale)}</div><div class="p-sub">Efter ca. ${fmtTime(x.at)}. Ingen faciliteter i nærheden, så medbring mad og vand.</div></div></li>`).join('')}
      </ol>
      ${facil ? `<h3 class="section-title">På strækningen</h3><div class="chips">${facil}</div>` : '<p class="lead">Ingen kendte faciliteter på strækningen.</p>'}
      <p class="hint">Gåtiden følger Naismiths regel: 4,5 km/t plus 1 time pr. 600 højdemeter. Læg tid til for pauser, vejr og oppakning.</p>
      <div class="seg-actions"><button class="link-btn" id="segZoom">Vis strækningen på kortet</button><button class="link-btn" id="segClear">Nulstil</button></div>`;
    $$('.pause-list li[data-i]').forEach((li) => li.addEventListener('click', () => openPlace(S.places[+li.dataset.i])));
    $('#segClear').addEventListener('click', clearSeg);
    $('#segZoom').addEventListener('click', () => { const pts = []; for (let k = SEG.a; k <= SEG.b; k += 0.25) pts.push(pointAtKm(k)); fit(pts, 15); });
    drawSegProfile(r);
  }
  function drawSegProfile(r) {
    const cv = $('#segProfile'); if (!cv || cv.offsetParent === null) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const pts = S.profile.filter((p) => p.d >= r.a && p.d <= r.b);
    if (pts.length < 2) return;
    const lo = Math.floor((r.minE - 20) / 50) * 50, hi = Math.ceil((r.maxE + 20) / 50) * 50;
    const padL = 40, padB = 18, padT = 6;
    const x = (d) => padL + (d - r.a) / (r.b - r.a) * (W - padL - 6);
    const y = (e) => padT + (1 - (e - lo) / (hi - lo)) * (H - padT - padB);
    c.font = '11px ' + css.getPropertyValue('--font-body'); c.fillStyle = css.getPropertyValue('--mist-2').trim();
    c.textAlign = 'right'; c.fillText(hi + ' m', padL - 4, y(hi) + 9); c.fillText(lo + ' m', padL - 4, y(lo));
    c.textAlign = 'left'; c.fillText(`A`, padL, H - 4); c.textAlign = 'right'; c.fillText('B', W - 6, H - 4);
    for (let i = 1; i < pts.length; i++) {
      c.fillStyle = GRADE_COLORS[gradeClass(gradeAt(pts[i].d))];
      c.beginPath(); c.moveTo(x(pts[i - 1].d), y(lo)); c.lineTo(x(pts[i - 1].d), y(pts[i - 1].ele)); c.lineTo(x(pts[i].d), y(pts[i].ele)); c.lineTo(x(pts[i].d), y(lo)); c.closePath(); c.fill();
    }
    c.fillStyle = css.getPropertyValue('--heather').trim();
    for (const ps of r.pauses) { const d = ps.p ? ps.p.km : ps.km; if (d >= r.a && d <= r.b) { c.beginPath(); c.arc(x(d), y(eleAt(d)), 4, 0, 7); c.fill(); } }
  }
  // tryk tæt på ruten = sæt punkt
  mapB.on('click', (e) => {
    if (!S.simple || POV.on) return;
    const l = locate(e.lngLat.lat, e.lngLat.lng);
    if (l.off <= Math.max(25, metersPerPixel() * (isPhone() ? 34 : 22))) setSegPoint(l.km);
  });

  // ---------- gå-visning (eget perspektiv langs ruten) ----------
  // Kameraet placeres lavt bag et punkt på ruten og kigger fremad i rutens retning over 3D-terrænet.
  const POV = { on: false, km: 0, raf: null, playing: false, speed: 1, view: 1, last: 0, prev3D: false, marker: null };
  const POV_VIEWS = [
    { label: 'Øjenhøjde', pitch: 84, zoom: 17.2, ahead: 0.12 },
    { label: 'Tæt bag', pitch: 79, zoom: 16.2, ahead: 0.25 },
    { label: 'Højt udsyn', pitch: 70, zoom: 14.8, ahead: 0.6 },
    { label: 'Følg vandreren', pitch: 80, zoom: 20.1, ahead: 0.007, ground: 7 }
  ];
  const POV_SPEEDS = [{ label: '1×', kmh: 5 }, { label: '20×', kmh: 100 }, { label: '100×', kmh: 500 }];
  function bearingAt(km) {
    const a = pointAtKm(Math.max(0, km - 0.05)), b = pointAtKm(Math.min(S.total, km + 0.3));
    return (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI + 360) % 360;
  }
  let povBearing = null, povPitch = null;
  function povCamera(animate) {
    const v = POV_VIEWS[POV.view];
    const target = pointAtKm(Math.min(S.total, POV.km + v.ahead));
    let br = bearingAt(POV.km);
    if (povBearing != null) { let d = ((br - povBearing + 540) % 360) - 180; br = povBearing + d * (animate ? 1 : 0.15); }
    povBearing = br;
    let pitch = v.pitch;
    if (v.ground) { // helt nede ved stien: hold kameraet fri af jorden, også når ruten går op eller ned
      const mpp = 40075016.7 * Math.cos(target[0] * Math.PI / 180) / (512 * 2 ** v.zoom), dist = mapB.transform.cameraToCenterDistance * mpp, km = POV.km + v.ahead, at = (k) => eleAt(Math.max(0, Math.min(S.total, k)));
      let rise = 0; for (const f of [0.35, 0.7, 1]) rise = Math.max(rise, (at(km - dist * f / 1000) - at(km)) * 1.15 / f);
      const want = Math.acos(Math.max(0.1, Math.min(0.75, (rise + v.ground) / dist))) * 180 / Math.PI;
      povPitch = povPitch == null || animate ? want : povPitch + (want - povPitch) * 0.08; pitch = povPitch;
    } else povPitch = null;
    const opts = { center: xy(target), bearing: br, pitch, zoom: v.zoom };
    if (!animate) mapB._elevationFreeze = false; // ellers bliver kameraet i den gamle terrænhøjde (fejl i MapLibre 4.7)
    POV.want = v; POV.touched = false; animate ? mapB.easeTo({ ...opts, duration: 900 }) : mapB.jumpTo(opts);
    const here = pointAtKm(POV.km);
    if (!POV.marker) { POV.marker = htmlMarker('<div class="pov-dot"></div>', here); POV.marker.getElement().style.zIndex = 9; }
    else POV.marker.setLngLat(xy(here));
    const scale = ROUTE.officialKm / S.total;
    const near = S.places.find((p) => p.km > POV.km && p.off < 400 && TYPES[p.type].group !== 'toilet');
    updatePhotoStrip(POV.km);
    $('#povInfo').innerHTML = `<b>km ${fmtKm(POV.km * scale)}</b> · ${fmtM(eleAt(POV.km))} m o.h. · ${fmtKm(gradeAt(POV.km), 0)} %` +
      (near ? `<br><span>Næste: ${esc(near.name)} om ${fmtKm((near.km - POV.km) * scale)} km</span>` : '');
    const [la, lo] = here;
    $('#povStreet').href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la.toFixed(6)},${lo.toFixed(6)}&heading=${Math.round(br)}`;
    $('#povMapillary').href = `https://www.mapillary.com/app/?lat=${la.toFixed(6)}&lng=${lo.toFixed(6)}&z=17`;
  }
  function povLoop(t) {
    if (!POV.on || !POV.playing) return;
    const dt = POV.last ? Math.min(0.1, (t - POV.last) / 1000) : 0;
    POV.last = t;
    POV.km = Math.min(S.total, POV.km + POV_SPEEDS[POV.speed].kmh / 3600 * dt);
    povCamera(false);
    if (POV.km >= S.total) return povPlay(false);
    POV.raf = requestAnimationFrame(povLoop);
  }
  // MapLibre 4.7 låser terrænhøjden efter en kamerabevægelse. Lås op, når kortet er i ro, så kameraet ikke ender under jorden.
  mapB.on('moveend', (e) => { if (!e.originalEvent && mapB.getTerrain()) { mapB._elevationFreeze = false; mapB.triggerRepaint(); } });
  // var terrænet ikke hentet endnu, er kameraet blevet skubbet: stil det rigtigt, når alt er på plads
  let povFix = 0, povFixKm = null;
  mapB.on('idle', () => {
    if (!POV.on || POV.playing || !POV.want) return;
    const key = POV.km + POV.want.label; if (povFixKm !== key) { povFixKm = key; povFix = 0; }
    if (Math.abs(mapB.getZoom() - POV.want.zoom) > 0.04 && Math.abs(mapB.getZoom() - POV.want.zoom) < 1.6 && !POV.touched && povFix++ < 3) povCamera(false);
  });
  mapB.on('movestart', (e) => { if (e.originalEvent) POV.touched = true; });
  function povPlay(on) {
    POV.playing = on; POV.last = 0;
    $('#povPlay').textContent = on ? 'Pause' : 'Gå';
    $('#povPlay').setAttribute('aria-pressed', String(on));
    cancelAnimationFrame(POV.raf);
    if (on) POV.raf = requestAnimationFrame(povLoop);
  }
  function enterPov() {
    if (!started || !S.line.length) return;
    stopDemo(); stopGps();
    POV.on = true; POV.prev3D = S.on.d3;
    mapB.setMaxPitch(85);
    // start ved valgt punkt A, ved min position eller ved punktet på ruten nærmest kortets midte
    const c = mapB.getCenter();
    POV.km = SEG.a != null ? SEG.a : S.me ? S.me.km : locate(c.lat, c.lng).km;
    povBearing = null;
    set3D(true, false);
    mapB.setTerrain({ source: 'dem', exaggeration: 1.15 });
    applyAtmosphere();
    mapB.setPaintProperty('route-white', 'line-width', 7); mapB.setPaintProperty('route-line', 'line-width', 4.5);
    document.body.classList.add('pov');
    $('#povBar').hidden = false; $('#chipPov').setAttribute('aria-pressed', 'true');
    if (!wide()) setSheet('peek');
    povCamera(true);
  }
  function exitPov() {
    setTimeout(() => updatePhotoStrip(null), 0);
    POV.on = false; povPlay(false);
    setTimeout(() => mapB.setMaxPitch(65), 950);
    if (POV.marker) { POV.marker.remove(); POV.marker = null; }
    document.body.classList.remove('pov');
    $('#povBar').hidden = true; $('#chipPov').setAttribute('aria-pressed', 'false');
    mapB.setPaintProperty('route-white', 'line-width', ['interpolate', ['linear'], ['zoom'], 7, 7, 12, 6, 15, 3.5, 18, 2.5]);
    mapB.setPaintProperty('route-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 7, 4, 12, 3.5, 15, 2, 18, 1.5]);
    set3D(POV.prev3D, false);
    mapB.easeTo({ pitch: POV.prev3D ? 60 : 0, zoom: 14, duration: 900 });
  }
  $('#chipPov').addEventListener('click', () => (POV.on ? exitPov() : enterPov()));
  $('#povExit').addEventListener('click', exitPov);
  $('#povPlay').addEventListener('click', () => povPlay(!POV.playing));
  $('#povBack').addEventListener('click', () => { POV.km = Math.max(0, POV.km - 0.2); povCamera(true); });
  $('#povFwd').addEventListener('click', () => { POV.km = Math.min(S.total, POV.km + 0.2); povCamera(true); });
  $('#povView').addEventListener('click', (e) => { POV.view = (POV.view + 1) % POV_VIEWS.length; e.currentTarget.textContent = POV_VIEWS[POV.view].label; povCamera(true); });
  $('#povSpeed').addEventListener('click', (e) => { POV.speed = (POV.speed + 1) % POV_SPEEDS.length; e.currentTarget.textContent = 'Fart ' + POV_SPEEDS[POV.speed].label; });
  // tryk på ruten i gå-visning flytter dig derhen
  mapB.on('click', (e) => { if (!POV.on) return; const l = locate(e.lngLat.lat, e.lngLat.lng); if (l.off < 300) { POV.km = l.km; povCamera(true); } });

  // ---------- knapper og kortlag ----------
  $('#chip3d').addEventListener('click', () => set3D(!S.on.d3));
  const chipToggle = (id, key, apply) => {
    const el = $(id);
    el.setAttribute('aria-pressed', String(S.on[key]));
    el.addEventListener('click', () => { S.on[key] = !S.on[key]; el.setAttribute('aria-pressed', String(S.on[key])); apply(); });
  };
  chipToggle('#chipRoads', 'roads', applyRoadVisibility);
  chipToggle('#chipTowns', 'towns', applyVisibility);
  chipToggle('#chipTransport', 'transport', applyTransportVisibility);
  chipToggle('#chipPlaces', 'places', () => {
    drawPlaces();
    if (S.on.places && currentLod() !== 'near') toast('Zoom ind for at se steder.', 2600);
  });

  $('#btnLayers').addEventListener('click', () => { $('#layersPanel').hidden = !$('#layersPanel').hidden; $('#btnLayers').classList.toggle('active'); });
  mapB.on('click', () => { $('#layersPanel').hidden = true; $('#btnLayers').classList.remove('active'); });
  $('#lyPathDetail').addEventListener('change', (e) => {
    S.on.pathdetail = e.target.checked;
    setVis(['omt-shore', 'omt-water-name', 'omt-peaks', ...CX_LINE_LAYERS], S.on.pathdetail);
  });
  function setMood(m, start) {
    S.mood = m; store.set(MOOD_KEY + '2', m); $('#lyMood').value = m; $('#lyHourRow').hidden = m !== 'auto';
    const b = $('#btnDay'), on = m === 'dag'; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); if (!start) applyAtmosphere(); // ved opstart sættes lyset, når kortet er klar
  }
  $('#lyMood').addEventListener('change', (e) => setMood(e.target.value));
  // solknappen: altid dag, eller lys efter klokken og vejret
  $('#btnDay').addEventListener('click', () => { const day = S.mood !== 'dag'; setMood(day ? 'dag' : 'auto'); toast(day ? 'Altid dag' : 'Lys efter klokken og vejret', 1800); if (!day && started && S.on.d3) loadNow(); });
  setMood(S.mood, true);
  $('#lyHourRow').hidden = S.mood !== 'auto';
  $('#lyHour').addEventListener('input', (e) => { const v = +e.target.value; HOUR.shift = v < 0 ? null : v; $('#lyHourV').textContent = v < 0 ? 'nu' : `kl. ${String(Math.floor(v)).padStart(2, '0')}.${v % 1 ? '30' : '00'}`; applyAtmosphere(); });
  setInterval(() => { if (!document.hidden && S.mood === 'auto' && started) { applyAtmosphere(); if (S.on.d3) loadNow(); } }, 5 * 60e3);
  mapB.on('moveend', () => { if (S.on.d3 && started) loadNow(); });
  $('#lyPhotos').addEventListener('change', (e) => { S.on.photos = e.target.checked; visSig = ''; applyVisibility(); });
  $('#lyWeather').addEventListener('change', (e) => { S.on.weather = e.target.checked; visSig = ''; applyVisibility(); });
  $('#lyIllu').addEventListener('change', (e) => { S.on.illu = e.target.checked; setVis(['illu-paper', 'illu-land', 'illu-hill', 'illu-water', 'illu-shore', 'illu-park'], S.on.illu); });
  $('#lyFlow').addEventListener('change', (e) => { S.on.flow = e.target.checked; if (!S.on.flow && mapB.getLayer('route-flow')) mapB.setPaintProperty('route-flow', 'line-dasharray', [0.6, 3.4]); });
  $('#lyDetail').addEventListener('change', (e) => {
    S.on.detail = e.target.checked;
    updateMask();
    setVis(['cx-relief', 'cx-land'], S.on.detail);
  });
  $('#lySlope').addEventListener('change', (e) => { S.on.slope = e.target.checked; drawRoute(); });
  $('#lyWater').addEventListener('change', (e) => { S.on.water = e.target.checked; applyVisibility(); });
  $('#lyEdge').addEventListener('change', (e) => setVis(['corridor-edge'], e.target.checked));
  let corrTimer;
  $('#lyCorridor').addEventListener('input', (e) => {
    S.userCorridor = true;
    S.corridorM = +e.target.value; $('#corrVal').textContent = S.corridorM + ' m';
    clearTimeout(corrTimer); corrTimer = setTimeout(() => { if (S.line.length) { buildCorridor(); ensurePackage(false); } }, 250);
  });
  $('#btnRefresh').addEventListener('click', () => {
    $('#layersPanel').hidden = true;
    try { [ROADS_KEY, TRAIL_KEY, CACHE_KEY].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignorer */ }
    init(true);
  });

  // ---------- opstart ----------
  function applyRoute(line, source, eles, osmPlaces, water) {
    S.line = line; S.cum = cumulative(line); S.total = S.cum[S.cum.length - 1]; S.source = source;
    if (!S.userCorridor) {
      S.corridorM = source === 'fallback' ? 300 : 50;
      $('#lyCorridor').value = S.corridorM; $('#corrVal').textContent = S.corridorM + ' m';
    }
    $('#corrNote').hidden = source !== 'fallback';
    buildCorridor();
    const samples = resample(PROFILE_STEP_KM);
    const e = eles && eles.length === samples.length ? eles : smooth(samples.map((s) => fallbackEle(s.p)), 3);
    S.profile = samples.map((s, i) => ({ d: s.d, lat: s.p[0], lon: s.p[1], ele: e[i] }));
    drawRoute(); drawStages();
    renderRouteTab();
    mergePlaces(osmPlaces || []); S.water = water || [];
    renderTravelTab(); renderToday(true);
    drawPlaces(); drawWater(); renderPlacesTab();
    if (!$('[data-panel="profile"]').hidden) drawProfile();
  }
  async function refineElevation() {
    try {
      const eles = smooth(await fetchElevation(resample(PROFILE_STEP_KM)));
      S.profile.forEach((p, i) => { if (eles[i] != null) p.ele = eles[i]; });
      drawRoute(); renderRouteTab();
      if (!$('[data-panel="profile"]').hidden) drawProfile();
      return eles;
    } catch (e) { console.warn('Højdedata:', e); return null; }
  }
  function decodePolyline(str) { // Google polyline, præcision 5 -> [[lat, lon], ...]
    const pts = []; let i = 0, lat = 0, lng = 0;
    while (i < str.length) {
      for (let k = 0; k < 2; k++) {
        let sh = 0, res = 0, b;
        do { b = str.charCodeAt(i++) - 63; res |= (b & 0x1f) << sh; sh += 5; } while (b >= 0x20);
        const d = (res & 1) ? ~(res >> 1) : (res >> 1);
        if (k === 0) lat += d; else lng += d;
      }
      pts.push([lat / 1e5, lng / 1e5]);
    }
    return pts;
  }
  let started = false;
  async function init(force = false) {
    $('#routeName').textContent = ROUTE.name;
    document.title = `R-OUT · ${ROUTE.name}`;
    setMeta(`${fmtKm(ROUTE.officialKm, 0)} km · ${ROUTE.stages.length} ${ROUTE.stageWord || 'etaper'} · ${ROUTE.country}`);
    await mapsReady;
    if (!started) {
      addOverlays(mapB);
      started = true;
      applyAtmosphere();
      drawTowns(); drawRoads(); drawTransport();
    }
    // 1) foretrukket: den præcise rutelinje, der er bygget ind i rutefilen (fra OpenStreetMap)
    if (ROUTE.track) {
      const line = decodePolyline(ROUTE.track);
      const TRACK_ELE_KEY = `r-out:${ROUTE.id}:track-ele:${line.length}`;
      let ele = force ? null : store.get(TRACK_ELE_KEY);
      if (!ele) { const pe = await prebuilt('ele.json'); if (Array.isArray(pe) && pe.length) { ele = pe; store.set(TRACK_ELE_KEY, ele); } }
      applyRoute(line, 'osm', ele);
      setSource('OSM-rute', 'live');
      fit(S.line, 12);
      snapRoadsAndBuses();
      ensurePackage(true);
      drawWxIcons(); if (!EXPORT) { loadWeather(); loadPhotos(); }
      if (!ele) refineElevation().then((e) => { if (e) store.set(TRACK_ELE_KEY, e); renderRouteTab(); });
      // faciliteter fra OpenStreetMap, hvis tjenesten svarer (ellers bruges de udvalgte steder)
      if (!EXPORT) loadExtras().then(({ places, water }) => { mergePlaces(places); S.water = water; drawPlaces(); drawWater(); renderPlacesTab(); renderTravelTab(); renderRouteTab(); }).catch((e) => console.warn('OSM-steder:', e));
      if (EXPORT) runExport(line);
      return;
    }
    const cached = force ? null : store.get(CACHE_KEY);
    const trail = force ? null : store.get(TRAIL_KEY);
    if (cached?.line?.length) { applyRoute(cached.line, 'osm', cached.eles, cached.places, cached.water); setSource('OSM-rute · gemt', 'live'); }
    else if (trail?.line?.length) { applyRoute(trail.line, 'trail', trail.eles); setSource('Rute tilpasset stier · gemt', 'live'); }
    else { applyRoute(ROUTE.fallbackLine.map((p) => [p[0], p[1]]), 'fallback'); setSource('Indbygget rute · tilnærmet', 'warn'); }
    fit(S.line, 12);
    snapRoadsAndBuses();
    ensurePackage(true);
    drawWxIcons(); loadWeather(); loadPhotos();
    if (cached?.line?.length) return;

    // 1) bedst: hele OSM-ruterelationen
    try {
      const line = await fetchOsmRoute();
      applyRoute(line, 'osm');
      setSource('OSM-rute · henter steder…', 'live');
      const eles = await refineElevation();
      let places = null, water = null;
      try { ({ places, water } = await fetchOsmExtras()); mergePlaces(places); S.water = water; drawPlaces(); drawWater(); renderPlacesTab(); }
      catch (e) { console.warn('OSM-steder:', e); }
      const saved = eles && store.set(CACHE_KEY, { line, source: 'osm', eles, places, water, at: Date.now() });
      setSource(saved ? 'OSM-rute · gemt' : 'OSM-rute', 'live');
      ensurePackage(true);
      store.set(PHOTO_KEY, null); loadPhotos(); loadWeather();
      return;
    } catch (e) { console.warn('OSM-rute:', e); }

    // 2) ellers: tilpas den indbyggede rute til rigtige stier
    if (trail?.line?.length) return;
    try {
      const res = await snapTrail((f) => setSource(`Tilpasser ruten til stier… ${Math.round(f * 100)} %`, 'warn'));
      applyRoute(res.line, 'trail');
      const eles = await refineElevation();
      store.set(TRAIL_KEY, { line: res.line, eles, at: Date.now() });
      setSource('Rute tilpasset stier', 'live');
      toast(`Ruten følger nu stierne (${res.good} af ${res.legs} stykker tilpasset).`, 4500);
      ensurePackage(true);
      indexPhotos(S.photos); loadWeather();
    } catch (e) {
      console.warn(e);
      refineElevation();
      setSource('Indbygget rute · tilnærmet', 'warn');
      toast('Kunne ikke tilpasse ruten til stierne. Viser den tilnærmede rute.', 4500);
    }
  }
  // ---------- fotos langs ruten (Wikimedia Commons, herunder Geograph Britain and Ireland) ----------
  const PHOTO_KEY = `r-out:${ROUTE.id}:photos:v1`;
  S.photos = [];
  const cleanTitle = (t) => t.replace(/^File:/, '').replace(/\.(jpe?g|png|webp)$/i, '').replace(/\s*-\s*geograph\.org\.uk\s*-\s*\d+$/i, '').replace(/_/g, ' ').trim();
  const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.trim(); };
  function indexPhotos(list) {
    for (const ph of list) { const l = locate(ph.la, ph.lo); ph.km = l.km; ph.off = l.off; }
    S.photos = list.filter((ph) => ph.off <= 260).sort((a, b) => a.km - b.km);
    setData('photos', FC(S.photos.map((ph, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [ph.lo, ph.la] }, properties: { i, name: 'Foto: ' + ph.t } }))));
  }
  let photosBusy = false;
  async function loadPhotos() {
    const cached = store.get(PHOTO_KEY);
    if (cached && cached.list && Date.now() - cached.at < 30 * 864e5) { indexPhotos(cached.list); onPhotosChanged(); return; }
    if (photosBusy || !S.line.length) return;
    const pre = await prebuilt('photos.json');
    if (pre && pre.length) { store.set(PHOTO_KEY, { at: Date.now(), list: pre }); indexPhotos(pre); onPhotosChanged(); return; }
    photosBusy = true;
    const pts = []; for (let k = 0; k < S.total; k += 1.3) pts.push(pointAtKm(k));
    const seen = new Map(); let n = 0;
    await (async () => {
      let i = 0;
      const worker = async () => {
        while (i < pts.length) {
          const p = pts[i++];
          const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${p[0].toFixed(5)}%7C${p[1].toFixed(5)}&ggsradius=700&ggsnamespace=6&ggslimit=25&prop=imageinfo%7Ccoordinates&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=640&iiextmetadatafilter=Artist%7CLicenseShortName`;
          try {
            const r = await fetchJson(u, {}, 15000);
            for (const pg of Object.values(r.query?.pages || {})) {
              const ii = pg.imageinfo?.[0], c = pg.coordinates?.[0];
              if (!ii || !c || !ii.thumburl || seen.has(pg.title)) continue;
              if (!/\.(jpe?g)$/i.test(pg.title) || /map|sign|plaque|diagram|logo|notice|board|leaflet|panorama/i.test(pg.title) || (ii.width && ii.width < 400)) continue;
              const m = ii.extmetadata || {};
              seen.set(pg.title, { t: cleanTitle(pg.title), u: ii.thumburl, f: ii.descriptionurl, a: strip(m.Artist?.value).slice(0, 80) || 'Ukendt fotograf', l: m.LicenseShortName?.value || '', la: c.lat, lo: c.lon, g: /geograph/i.test(pg.title) ? 1 : 0 });
            }
          } catch (e) { /* spring over */ }
          if (++n % 15 === 0) { indexPhotos(thin([...seen.values()])); onPhotosChanged(); }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    })();
    const list = thin([...seen.values()]);
    store.set(PHOTO_KEY, { at: Date.now(), list });
    indexPhotos(list); onPhotosChanged(); photosBusy = false;
  }
  // højst 3 fotos pr. 400 m rute, så kortet ikke bliver fyldt op
  function thin(list) {
    for (const ph of list) { const l = locate(ph.la, ph.lo); ph.km = l.km; ph.off = l.off; }
    const buckets = new Map();
    for (const ph of list.filter((x) => x.off <= 260).sort((a, b) => b.g - a.g || a.off - b.off)) {
      const k = Math.floor(ph.km / 0.4); const arr = buckets.get(k) || []; if (arr.length < 3) { arr.push(ph); buckets.set(k, arr); }
    }
    return [...buckets.values()].flat().map(({ km, off, ...rest }) => rest);
  }
  let photoRerender = null;
  function onPhotosChanged() {
    clearTimeout(photoRerender);
    photoRerender = setTimeout(() => { renderRouteTab(); if (!$('[data-panel="dex"]').hidden) renderDex(); maybeIntroImage(); }, 400);
  }
  function choosePhoto(a, b, used) {
    const cand = S.photos.filter((ph) => ph.km >= a && ph.km <= b && !used.has(ph));
    if (!cand.length) return null;
    const sights = S.places.filter((p) => TYPES[p.type].collect && p.type !== 'pub' && p.src === 'curated' && p.km >= a && p.km <= b);
    let best = cand[Math.floor(cand.length / 2)], bd = Infinity;
    for (const ph of cand) for (const p of sights) { const d = hav([ph.la, ph.lo], [p.lat, p.lon]) + (p.type === 'viewpoint' ? -0.2 : 0) - ph.g * 0.05; if (d < bd) { bd = d; best = ph; } }
    used.add(best); return best;
  }
  const bigUrl = (u) => u.replace(/\/(\d+)px-/, '/1280px-');
  let lbIndex = -1;
  function openPhoto(i) {
    const ph = S.photos[i]; if (!ph) return;
    lbIndex = i;
    const scale = ROUTE.officialKm / S.total;
    $('#lbImg').src = ph.u; const big = new Image(); big.onload = () => { if (lbIndex === i) $('#lbImg').src = big.src; }; big.src = bigUrl(ph.u);
    $('#lbImg').alt = ph.t;
    $('#lbTitle').textContent = ph.t;
    $('#lbMeta').textContent = `Km ${fmtKm(ph.km * scale)} · etape ${stageOf(ph.km) + 1}${ph.off > 40 ? ` · ${fmtM(ph.off)} m fra ruten` : ''}`;
    $('#lbCredit').innerHTML = `Foto: ${esc(ph.a)} · ${esc(ph.l)} · <a href="${esc(ph.f)}" target="_blank" rel="noopener">Se på Wikimedia Commons</a>`;
    $('#lightbox').hidden = false;
  }
  function closePhoto() { $('#lightbox').hidden = true; lbIndex = -1; }
  $('#lbClose').addEventListener('click', closePhoto);
  $('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closePhoto(); });
  $('#lbPrev').addEventListener('click', () => openPhoto(Math.max(0, lbIndex - 1)));
  $('#lbNext').addEventListener('click', () => openPhoto(Math.min(S.photos.length - 1, lbIndex + 1)));
  $('#lbMap').addEventListener('click', () => { const ph = S.photos[lbIndex]; closePhoto(); mapB.easeTo({ center: [ph.lo, ph.la], zoom: Math.max(mapB.getZoom(), 15.5), duration: 900 }); });
  window.addEventListener('keydown', (e) => {
    if ($('#lightbox').hidden) return;
    if (e.key === 'Escape') closePhoto(); if (e.key === 'ArrowRight') $('#lbNext').click(); if (e.key === 'ArrowLeft') $('#lbPrev').click();
  });
  // billedstribe med det, der ligger forude (i gå-visning og på flyvetur)
  let stripKm = -1;
  function updatePhotoStrip(km) {
    const el = $('#photoStrip');
    if (km == null || !(POV.on || FLY.on) || !S.photos.length) { el.hidden = true; stripKm = -1; return; }
    if (Math.abs(km - stripKm) < 0.08) return; stripKm = km;
    const scale = ROUTE.officialKm / S.total;
    const next = S.photos.filter((ph) => ph.km > km + 0.02 && ph.km < km + 6).slice(0, 4);
    if (!next.length) { el.hidden = true; return; }
    el.innerHTML = `<span class="ps-lbl">Forude</span>` + next.map((ph) => `<button class="ps-item" data-i="${S.photos.indexOf(ph)}"><img src="${esc(ph.u)}" alt="${esc(ph.t)}"><span>om ${fmtKm((ph.km - km) * scale)} km</span></button>`).join('');
    el.hidden = false;
    $$('.ps-item').forEach((b) => b.addEventListener('click', () => { stopFly(); if (POV.on) povPlay(false); openPhoto(+b.dataset.i); }));
  }

  // ---------- vejret ved etapernes overnatningssteder (Open-Meteo) ----------
  const WX_KEY = `r-out:${ROUTE.id}:weather:v1`;
  S.weather = null;
  const WX = (c) => c === 0 ? ['sun', 'Klart'] : c <= 2 ? ['partly', 'Let skyet'] : c === 3 ? ['cloud', 'Overskyet'] : c <= 48 ? ['fog', 'Tåge'] : c <= 67 ? ['rain', c <= 57 ? 'Støvregn' : 'Regn'] : c <= 77 ? ['snow', 'Sne'] : c <= 82 ? ['rain', 'Byger'] : c <= 86 ? ['snow', 'Snebyger'] : ['storm', 'Torden'];
  const DAY = (iso, k) => k === 0 ? 'I dag' : k === 1 ? 'I morgen' : new Date(iso + 'T12:00').toLocaleDateString('da-DK', { weekday: 'short' });
  const WX_IMG = {};
  function drawWxIcons() {
    const draw = (kind) => {
      const S0 = 64, c = document.createElement('canvas'); c.width = c.height = S0; const g = c.getContext('2d');
      g.fillStyle = 'rgba(22,36,29,0.92)'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
      const sun = (x, y, r) => { g.fillStyle = '#f6c945'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
      const cloud = (x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x - 9, y + 2, 8, 0, 7); g.arc(x, y - 4, 11, 0, 7); g.arc(x + 10, y + 2, 8, 0, 7); g.rect(x - 17, y + 2, 27, 8); g.fill(); };
      if (kind === 'sun') sun(32, 32, 13);
      if (kind === 'partly') { sun(24, 24, 10); cloud(36, 36, '#eef3ee'); }
      if (kind === 'cloud') cloud(32, 30, '#d9e2df');
      if (kind === 'fog') { g.strokeStyle = '#d9e2df'; g.lineWidth = 4; g.lineCap = 'round'; for (const y of [22, 32, 42]) { g.beginPath(); g.moveTo(16, y); g.lineTo(48, y); g.stroke(); } }
      if (kind === 'rain' || kind === 'storm') { cloud(32, 24, '#b9c6c4'); g.strokeStyle = '#6fb7e0'; g.lineWidth = 3; g.lineCap = 'round'; for (const x of [22, 32, 42]) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x - 4, 50); g.stroke(); } }
      if (kind === 'storm') { g.fillStyle = '#f6c945'; g.beginPath(); g.moveTo(34, 36); g.lineTo(26, 48); g.lineTo(32, 48); g.lineTo(28, 58); g.lineTo(40, 44); g.lineTo(34, 44); g.closePath(); g.fill(); }
      if (kind === 'snow') { cloud(32, 24, '#d9e2df'); g.fillStyle = '#ffffff'; for (const [x, y] of [[22, 44], [32, 50], [42, 44]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }
      return c;
    };
    if (!mapB.hasImage('cam')) { // kameramærke til fotos
      const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(24, 25, 21, 0, 7); g.fill();
      g.fillStyle = '#16241d'; g.beginPath(); g.arc(24, 24, 20, 0, 7); g.fill();
      g.fillStyle = '#eef3ee'; g.beginPath(); g.arc(24, 24, 17, 0, 7); g.fill();
      g.fillStyle = '#16241d'; g.beginPath(); g.roundRect ? g.roundRect(13, 17, 22, 15, 3) : g.rect(13, 17, 22, 15); g.fill(); g.fillRect(19, 14, 9, 4);
      g.fillStyle = '#eef3ee'; g.beginPath(); g.arc(24, 24.5, 5, 0, 7); g.fill(); g.fillStyle = '#16241d'; g.beginPath(); g.arc(24, 24.5, 3, 0, 7); g.fill();
      mapB.addImage('cam', g.getImageData(0, 0, 48, 48), { pixelRatio: 2 });
    }
    for (const k of ['sun', 'partly', 'cloud', 'fog', 'rain', 'snow', 'storm']) {
      const c = draw(k); WX_IMG[k] = c.toDataURL();
      if (!mapB.hasImage('wx-' + k)) mapB.addImage('wx-' + k, c.getContext('2d').getImageData(0, 0, 64, 64), { pixelRatio: 2 });
    }
  }
  async function loadWeather() {
    const st = stageBounds();
    const pts = st.map((s) => pointAtKm(s.b));
    const cached = store.get(WX_KEY);
    let data = cached && Date.now() - cached.at < 3600e3 && cached.n === pts.length ? cached.data : null;
    if (!data) {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${pts.map((p) => p[0].toFixed(3)).join(',')}&longitude=${pts.map((p) => p[1].toFixed(3)).join(',')}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=Europe%2FLondon&forecast_days=3`;
        const r = await fetchJson(u, {}, 15000);
        data = (Array.isArray(r) ? r : [r]).map((x) => x.daily);
        store.set(WX_KEY, { at: Date.now(), n: pts.length, data });
      } catch (e) { console.warn('Vejr:', e); return; }
    }
    S.weather = data;
    setData('weather', FC(data.map((d, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: xy(pts[i]) },
      properties: { s: i, icon: 'wx-' + WX(d.weather_code[0])[0], t: `${Math.round(d.temperature_2m_max[0])}°`, name: `${st[i].to}: ${WX(d.weather_code[0])[1]}, ${Math.round(d.temperature_2m_min[0])}–${Math.round(d.temperature_2m_max[0])}°, vind ${Math.round(d.wind_speed_10m_max[0] / 3.6)} m/s` } }))));
    visSig = ''; applyVisibility();
    renderRouteTab(); renderToday(true);
  }
  function weatherHtml(i) {
    const d = S.weather && S.weather[i]; if (!d) return '';
    const st = stageBounds()[i];
    return `<span class="sc-lbl">Vejret i ${esc(st.to)}</span><div class="wx-days">${d.time.map((t, k) => {
      const [ic, lbl] = WX(d.weather_code[k]);
      return `<div class="wx-day" title="${lbl}"><span>${DAY(t, k)}</span><img src="${WX_IMG[ic] || ''}" alt="${lbl}"><b>${Math.round(d.temperature_2m_max[k])}°</b><small>${Math.round(d.temperature_2m_min[k])}° · ${d.precipitation_sum[k] >= 0.5 ? `${Math.round(d.precipitation_sum[k])} mm` : 'tørt'} · ${Math.round(d.wind_speed_10m_max[k] / 3.6)} m/s</small></div>`;
    }).join('')}</div>`;
  }

  // ---------- startside ----------
  const INTRO_KEY = 'r-out:intro-hide';
  let introShown = false;
  function renderIntro(force) {
    if (!force && (introShown || store.get(INTRO_KEY))) return;
    introShown = true;
    const P = S.profile; let up = 0, max = 0;
    for (let i = 1; i < P.length; i++) { const d = P[i].ele - P[i - 1].ele; if (d > 0) up += d; }
    for (const p of P) max = Math.max(max, p.ele);
    const found = dexItems().filter((p) => S.dex.has(p.key)).length;
    $('#intro').innerHTML = `<div class="intro-card">
      <div class="intro-hero" id="introHero"><div class="intro-hero-shade"></div>
        <div class="intro-head"><span class="intro-kicker">Vandrerute · ${esc(ROUTE.country)}</span><h1>${esc(ROUTE.name)}</h1>
        <p>${fmtKm(ROUTE.officialKm, 0)} km ${esc(ROUTE.introText || `fra ${ROUTE.start.name} til ${ROUTE.end.name}.`)}</p></div></div>
      <div class="intro-body">
        <div class="stats"><div class="stat"><b>${ROUTE.stages.length}</b><span>Etaper</span></div><div class="stat"><b>${fmtM(up)} m</b><span>Stigning</span></div><div class="stat"><b>${fmtM(max)} m</b><span>Højeste punkt</span></div></div>
        <div class="intro-progress"><span>Din tur</span><b>${S.stamps.size} af ${ROUTE.stages.length} etaper</b><b>${found} af ${dexItems().length} seværdigheder</b></div>
        <div class="intro-actions"><button class="pov-btn pov-main" id="introGo">Udforsk ruten</button><button class="pov-btn" id="introFly">Flyv over første etape</button></div>
        <label class="intro-hide"><input type="checkbox" id="introHide" ${store.get(INTRO_KEY) ? 'checked' : ''}> Vis ikke ved start</label>
        <p class="intro-credit" id="introCredit"></p>
      </div></div>`;
    $('#intro').hidden = false;
    const close = () => { $('#intro').hidden = true; };
    $('#introGo').addEventListener('click', () => { close(); selectTab('route'); if (wide()) setPanel(true); else if (sheet.dataset.state === 'peek') setSheet('half'); });
    $('#introFly').addEventListener('click', () => { close(); flyStage(0); });
    $('#introHide').addEventListener('change', (e) => store.set(INTRO_KEY, e.target.checked));
    $('#intro').addEventListener('click', (e) => { if (e.target.id === 'intro') close(); });
    maybeIntroImage();
  }
  function maybeIntroImage() {
    const hero = $('#introHero'); if (!hero || $('#intro').hidden) return;
    if (hero.dataset.img) return;
    // helst et foto ved Buachaille Etive Mòr / Kingshouse, ellers et fra Loch Lomond
    const pick = (ROUTE.introPhoto || [/Buachaille|Etive|Kingshouse|Glencoe|Glen Coe/i, /Loch Lomond|Conic/i]).map((re) => S.photos.find((ph) => re.test(ph.t))).find(Boolean) || S.photos[Math.floor(S.photos.length / 2)];
    if (!pick) return;
    hero.dataset.img = '1';
    hero.style.backgroundImage = `url("${bigUrl(pick.u)}"), url("${pick.u}")`;
    $('#introCredit').innerHTML = `Forsidefoto: ${esc(pick.t)} · ${esc(pick.a)} · ${esc(pick.l)}`;
  }
  $('#brandBtn').addEventListener('click', () => (window.RHOME ? window.RHOME.open() : renderIntro(true)));
  window.addEventListener('r-out:start', () => { selectTab('route'); if (wide()) setPanel(true); else if (sheet.dataset.state === 'peek') setSheet('half'); });

  // ---------- korridorpakke: LiDAR-relief + kortdetaljer kun i korridoren ----------
  const CX_LINE_LAYERS = ['cx-path-casing', 'cx-path', 'cx-road', 'cx-bridge', 'cx-stream', 'cx-stream-name'];
  const CX_LAYERS = ['cx-trees', 'cx-land', 'cx-water', 'cx-relief', 'cx-bld', 'cx-bld-line', 'cx-way-casing', 'cx-way', ...CX_LINE_LAYERS];
  let pkgBusy = null, pkgShown = null;
  const pkgId = () => `${ROUTE.id}:${S.source}:${S.corridorM}:${Math.round(S.total * 10)}:v2`;
  function showPackage(id, meta) {
    for (const l of CX_LAYERS) if (mapB.getLayer(l)) mapB.removeLayer(l);
    for (const src of ['cx-trees', 'cx-land', 'cx-water', 'cx-lines', 'cx-bld', 'cx-relief']) if (mapB.getSource(src)) mapB.removeSource(src);
    const v = meta.vectors;
    mapB.addSource('cx-land', { type: 'geojson', data: FC(v.land) });
    mapB.addSource('cx-water', { type: 'geojson', data: FC(v.water) });
    mapB.addSource('cx-lines', { type: 'geojson', data: FC(v.lines) });
    mapB.addSource('cx-bld', { type: 'geojson', data: FC(v.buildings) });
    const lons = S.line.map((p) => p[1]), lats = S.line.map((p) => p[0]);
    mapB.addSource('cx-relief', { type: 'raster', tiles: [meta.remote ? new URL(`${meta.base}rel/{z}/{x}/{y}.${meta.ext || 'webp'}`, location.href).href.replace(/%7B/g, '{').replace(/%7D/g, '}') : `rrel://{z}/{x}/{y}?p=${encodeURIComponent(id)}`], tileSize: 512, minzoom: 14, maxzoom: 16,
      bounds: [Math.min(...lons) - 0.01, Math.min(...lats) - 0.01, Math.max(...lons) + 0.01, Math.max(...lats) + 0.01],
      attribution: `Relief: LiDAR via Mapterhorn (${ROUTE.demSource || 'Scottish Government, OGL'})` });
    if (!mapB.getSource('grain')) { mapB.addSource('grain', { type: 'raster', tiles: ['rgrain://{z}/{x}/{y}'], tileSize: 256, minzoom: 18, maxzoom: 20 }); mapB.addLayer({ id: 'grain', type: 'raster', source: 'grain', minzoom: 17.8, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 17.8, 0, 19, 0.75], 'raster-fade-duration': 0 } }, 'mask-0'); }
    const before = 'mask-0', w = (a, b) => ['interpolate', ['linear'], ['zoom'], 13, a, 18, b];
    const vis = (on) => ({ visibility: on ? 'visible' : 'none' });
    // relief + højdekurver (LiDAR)
    mapB.addLayer({ id: 'cx-relief', type: 'raster', source: 'cx-relief', layout: vis(S.on.detail), paint: { 'raster-opacity': 1, 'raster-fade-duration': 0, 'raster-resampling': 'linear' } }, before);
    // bygninger kun som tynd omrids (satellitbilledet viser tagene)
    mapB.addLayer({ id: 'cx-bld-line', type: 'line', source: 'cx-bld', minzoom: 15, paint: { 'line-color': '#f4ead8', 'line-opacity': 0.6, 'line-width': 0.8 } }, before);
    const lv = vis(S.on.pathdetail);
    mapB.addLayer({ id: 'cx-stream', type: 'line', source: 'cx-lines', filter: ['==', ['get', 'k'], 'water'], layout: { ...lv, 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#7cc8f0', 'line-opacity': 0.85, 'line-width': w(['match', ['get', 'c'], 'river', 1.6, 0.8], ['match', ['get', 'c'], 'river', 4, 2]) } }, before);
    // andre veje: tynde og afdæmpede, så ruten er hovedpersonen
    mapB.addLayer({ id: 'cx-road', type: 'line', source: 'cx-lines', filter: ['all', ['==', ['get', 'k'], 'way'], ['!', ['in', ['get', 'c'], ['literal', ['path', 'track']]]]], layout: { ...lv, 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#e9e2d2', 'line-opacity': 0.55, 'line-width': w(0.8, 2.2) } }, before);
    // stier og spor: fine stiplede linjer
    mapB.addLayer({ id: 'cx-path-casing', type: 'line', source: 'cx-lines', minzoom: 14, filter: ['all', ['==', ['get', 'k'], 'way'], ['in', ['get', 'c'], ['literal', ['path', 'track']]]], layout: { ...lv, 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#1c1710', 'line-opacity': 0.35, 'line-width': w(1.6, 3) } }, before);
    mapB.addLayer({ id: 'cx-path', type: 'line', source: 'cx-lines', minzoom: 14, filter: ['all', ['==', ['get', 'k'], 'way'], ['in', ['get', 'c'], ['literal', ['path', 'track']]]], layout: { ...lv, 'line-cap': 'butt', 'line-join': 'round' },
      paint: { 'line-color': '#f6e8c6', 'line-opacity': 0.9, 'line-width': w(0.8, 1.6), 'line-dasharray': [2, 1.5] } }, before);
    mapB.addLayer({ id: 'cx-bridge', type: 'line', source: 'cx-lines', minzoom: 15, filter: ['==', ['get', 'b'], 1], layout: { ...lv, 'line-cap': 'butt' },
      paint: { 'line-color': '#d9b97e', 'line-width': w(1.5, 4), 'line-gap-width': w(1, 4) } }, before);
    mapB.addLayer({ id: 'cx-stream-name', type: 'symbol', source: 'cx-lines', minzoom: 15, filter: ['all', ['==', ['get', 'k'], 'water'], ['!=', ['get', 'name'], '']],
      layout: { ...lv, 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 11 },
      paint: { 'text-color': '#d6f0ff', 'text-halo-color': '#0d2a3a', 'text-halo-width': 1.3 } });
    pkgShown = id;
    TREES.vectors = v; maybeTrees();
  }
  // ---------- levende natur i 3D: himmel, vand, skovbund, træer og vandrer (hentes først, når 3D bruges tæt på) ----------
  const TREE_KEY = 'r-out:trees', NATURE_KEY = 'r-out:nature';
  if (/[?&]trees\b/.test(location.search)) window.__trees = { T: TREES, map: mapB, pov: POV, enterPov, povCamera, locate, S, HOUR, applyAtmosphere, updateSnow }; // kun til test
  const packState = () => { let k = 'trek'; try { k = JSON.parse(localStorage.getItem('r-out:pack') || '{}').pack || 'trek'; } catch (e) { /* standard */ } const m = new Date().getMonth(), w = HOUR.now; return { pack: k, warm: w ? w.t < 11 : m < 4 || m > 8, rain: !!w && w.rain > 0.2 }; };
  // vandreren står dér, hvor man går i gå-visning, eller på ens rigtige plads med GPS
  let meOld = null, meGone = 0;
  function walkerAt() {
    if (POV.on) { const p = pointAtKm(POV.km); return { lat: p[0], lon: p[1], heading: bearingAt(POV.km), dist: POV.km * 1000 }; }
    if (!S.me || S.me.lat == null) return null;
    if (!meOld || meOld.lat !== S.me.lat || meOld.lon !== S.me.lon) { if (meOld) meGone += Math.hypot((S.me.lat - meOld.lat) * 111320, (S.me.lon - meOld.lon) * 111320 * Math.cos(S.me.lat * Math.PI / 180)); meOld = { lat: S.me.lat, lon: S.me.lon }; }
    return { lat: S.me.lat, lon: S.me.lon, heading: COMPASS.on && COMPASS.heading != null ? COMPASS.heading : bearingAt(S.me.km || 0), dist: meGone };
  }
  async function maybeTrees() {
    if (TREES.busy || TREES.api || !(S.on.trees || S.on.nature) || !TREES.vectors || !S.on.d3 || mapB.getZoom() < 12) return;
    TREES.busy = true;
    try {
      const { createNature } = await import('./nature3d.js');
      const layers = mapB.getStyle().layers; let k = layers.length; while (k > 0 && layers[k - 1].type === 'symbol') k--;
      TREES.api = await createNature({ map: mapB, vectors: TREES.vectors, route: S.line, needles: ROUTE.treeNeedles ?? 0.4, ground: ROUTE.ground || 'heath', beforeId: layers[k] && layers[k].id, level: store.get(TREE_KEY + ':level') || 0, onLevel: (l) => store.set(TREE_KEY + ':level', l),
        trees: S.on.trees, nature: S.on.nature, reduce: reduceMotion, walker: walkerAt, onWalker: (v) => document.body.classList.toggle('walker', v) });
      TREES.api.dress(packState()); applyAtmosphere();
    } catch (e) { console.warn('Natur i 3D:', e); TREES.failed = (TREES.failed || 0) + 1; if (TREES.failed > 2) S.on.trees = S.on.nature = false; }
    finally { TREES.busy = false; }
  }
  mapB.on('zoomend', maybeTrees); mapB.on('terrain', maybeTrees); mapB.on('moveend', maybeTrees);
  for (const [id, key, KEY, fn] of [['#lyTrees', 'trees', TREE_KEY, 'setTrees'], ['#lyNature', 'nature', NATURE_KEY, 'setNature']]) {
    S.on[key] = store.get(KEY) !== false; $(id).checked = S.on[key];
    $(id).addEventListener('change', (e) => { S.on[key] = e.target.checked; store.set(KEY, S.on[key]); TREES.failed = 0; if (S.on[key]) { store.set(TREE_KEY + ':level', 0); if (TREES.api) TREES.api.setLevel(0); } if (TREES.api) TREES.api[fn](S.on[key]); else maybeTrees(); updateRain(); updateSnow(); });
  }
  function updateRain() { // regn eller sne hen over 3D-kortet
    const w = S.mood === 'auto' && HOUR.shift == null ? HOUR.now : null, on = !!w && S.on.nature && S.on.d3 && mapB.getZoom() > 13.5 && (w.rain > 0.1 || w.snowfall), el = $('#rain');
    el.className = on ? (w.snowfall ? 'on snow' : w.rain > 1.5 ? 'on heavy' : 'on') : ''; if (TREES.api) TREES.api.dress(packState());
  }
  mapB.on('zoomend', updateRain);
  // sne på toppene: snegrænsen regnes ud fra døgnets temperatur (0,65° koldere pr. 100 m)
  maplibregl.addProtocol('rsnow', async (params) => {
    const [z, x, y] = params.url.replace(/^rsnow:\/\/|\?.*$/g, '').split('/').map(Number), lim = +params.url.split('l=')[1], N = 256, h = await heightsAt(z, x, y).catch(() => null) || await awsHeights(z, x, y), M = DEM_SIZE, st = M / N, img = new ImageData(N, N), d = img.data, px = 40075016.7 * Math.cos(tile2lat(y + 0.5, z) * Math.PI / 180) / 2 ** z / M;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.min(M - 2, i * st), b = Math.min(M - 2, j * st), e = h[b * M + a], sl = Math.hypot(h[b * M + a + 1] - e, h[(b + 1) * M + a] - e) / px, n = Math.sin((x * N + i) * 0.13) * Math.cos((y * N + j) * 0.11) * 45 + Math.sin((x * N + i) * 0.047 + (y * N + j) * 0.031) * 60, k = Math.max(0, Math.min(1, (e + n - lim) / 260)) * Math.max(0.12, 1 - Math.max(0, sl - 0.55) * 1.6), q = (j * N + i) * 4; d[q] = 238; d[q + 1] = 243; d[q + 2] = 248; d[q + 3] = k * 235; }
    const c = new OffscreenCanvas(N, N); c.getContext('2d').putImageData(img, 0, 0); return { data: await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer() };
  });
  let snowAt = null;
  function updateSnow() {
    const w = HOUR.now, m = new Date().getMonth(), line = w && S.on.nature && (m >= 10 || m <= 3) ? Math.max(150, Math.round(((w.ele || 0) + (w.mean + 0.5) / 0.0065) / 50) * 50) : null, use = line != null && line < 1250 ? line : null; if (use === snowAt) return; snowAt = use;
    if (mapB.getLayer('snow')) mapB.removeLayer('snow'); if (mapB.getSource('snow')) mapB.removeSource('snow'); if (use == null) return;
    mapB.addSource('snow', { type: 'raster', tiles: [`rsnow://{z}/{x}/{y}?l=${use}`], tileSize: 256, minzoom: 9, maxzoom: 13 });
    mapB.addLayer({ id: 'snow', type: 'raster', source: 'snow', minzoom: 9.5, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 9.5, 0, 10.5, 0.95], 'raster-fade-duration': 0 } }, mapB.getLayer('mask-0') ? 'mask-0' : undefined);
  }
  // fine korn oven på satellitfotoet, så jorden ikke er sløret helt tæt på
  maplibregl.addProtocol('rgrain', async () => {
    if (!TREES.grain) TREES.grain = (async () => { const N = 256, c = new OffscreenCanvas(N, N), g = c.getContext('2d'); let q = 77; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5200; i++) { const s = 0.7 + r() * r() * 5, X = r() * N, Y = r() * N, v = r(); g.fillStyle = v < 0.55 ? `rgba(16,22,8,${0.10 + r() * 0.2})` : v < 0.8 ? `rgba(196,190,132,${0.06 + r() * 0.15})` : `rgba(96,120,48,${0.08 + r() * 0.18})`; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (X + ox < -9 || X + ox > N + 9 || Y + oy < -9 || Y + oy > N + 9) continue; g.beginPath(); g.ellipse(X + ox, Y + oy, s, s * (0.35 + r() * 0.1), i, 0, 7); g.fill(); } } return (await c.convertToBlob({ type: 'image/png' })).arrayBuffer(); })();
    return { data: (await TREES.grain).slice(0) };
  });
  const PKG_OK_KEY = 'r-out:pkg-ok';
  const isPhone = () => (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) && Math.min(window.innerWidth, window.innerHeight) < 600;
  function showPkgPrompt() {
    const el = $('#pkgPrompt');
    el.innerHTML = `<b>Detaljeret korridorkort</b><span>LiDAR-relief, stier og skarpe satellitbilleder langs ruten. Ca. 100 MB, så brug gerne wifi.</span>
      <div class="pp-actions"><button class="pov-btn pov-main" id="ppYes">Hent nu</button><button class="pov-btn" id="ppNo">Senere</button></div>`;
    el.hidden = false;
    $('#ppYes').addEventListener('click', () => { store.set(PKG_OK_KEY, true); el.hidden = true; ensurePackage('user'); });
    $('#ppNo').addEventListener('click', () => { el.hidden = true; toast('Du kan hente korridorkortet senere under Kortlag.', 3500); });
  }
  // ---------- eksport: GitHub bygger korridorkortet og de faste data én gang (tools/export-corridor.mjs) ----------
  async function runExport(line) {
    const out = (path, data, b64) => window.__rexport(path, data, !!b64);
    const blobB64 = (b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(b); });
    try {
      if (/[?&]part=vectors/.test(location.search)) { // kun skov, vand, stier og huse – resten af pakken røres ikke
        const tj = await fetchJson('https://tiles.openfreemap.org/planet', {}, 20000), v = await RoutCorridor.vectorsOnly(S.line, S.corridor, tj.tiles[0], (d, n) => d % 100 === 0 && console.log('progress', d, 'af', n));
        await out('vectors.json', JSON.stringify(v)); window.__exportDone = { ok: v.land.length > 0, tiles: 1, land: v.land.length, water: v.water.length, lines: v.lines.length }; return;
      }
      const ele = await refineElevation();
      if (ele) await out('ele.json', JSON.stringify(ele));
      const extras = await fetchOsmExtras().catch((e) => { console.warn('Overpass:', e); return null; });
      if (extras) await out('places.json', JSON.stringify({ places: extras.places, water: extras.water, at: Date.now() }));
      store.set(PHOTO_KEY, null); photosBusy = false; await loadPhotos();
      if (S.photos.length) await out('photos.json', JSON.stringify(S.photos));
      const tj = await fetchJson('https://tiles.openfreemap.org/planet', {}, 20000);
      const keys = []; let ext = 'webp'; const pending = [];
      const meta = await RoutCorridor.exportBuild({ pkg: 'x', routeId: ROUTE.id, line: S.line, corridor: S.corridor, tileUrl: tj.tiles[0] },
        (key, blob) => { const k = key.replace(/^x\//, ''); if (blob.type === 'image/png') ext = 'png'; keys.push(k); pending.push(blobB64(blob).then((b) => out(`rel/${k}.${blob.type === 'image/png' ? 'png' : 'webp'}`, b, true))); },
        (m) => { if (m.type === 'progress') console.log('progress', m.label, Math.round(m.f * 100)); });
      await Promise.all(pending);
      await out('vectors.json', JSON.stringify(meta.vectors));
      await out('manifest.json', JSON.stringify({ routeId: ROUTE.id, corridorM: S.corridorM, total: S.total, tiles: keys.length, ext, keys, vectors: 'vectors.json', builtAt: new Date().toISOString() }));
      window.__exportDone = { ok: true, tiles: keys.length, photos: S.photos.length, places: extras ? extras.places.length : 0 };
    } catch (e) { window.__exportDone = { ok: false, error: String(e && e.message || e) }; }
  }
  async function ensurePackage(force) {
    if (EXPORT || !started || !window.RoutCorridor) return;
    if (S.source === 'fallback') { $('#pkgStatus').textContent = 'Korridorkortet bygges, når ruten er tilpasset stierne.'; return; }
    const id = pkgId();
    if (pkgShown === id) return;
    if (pkgBusy) { if (pkgBusy === id) return; }
    const SAT_KEY = `${ROUTE.id}:sat:${S.corridorM}`;
    RoutCorridor.loadSat(SAT_KEY).catch(() => null);
    const remote = EXPORT ? null : await RoutCorridor.loadRemote(PKG_BASE).catch(() => null);
    if (remote && remote.corridorM === S.corridorM) {
      try { showPackage(id, remote); } catch (e) { console.warn('Visning af korridorkort:', e); }
      S.remotePkg = remote;
      $('#pkgStatus').textContent = `Korridorkort hentes færdigt fra appens adresse (${remote.tiles} relieffliser). Brug "Gør klar til turen" for at gemme det offline.`;
      return;
    }
    const meta = await RoutCorridor.load(id).catch(() => null);
    if (meta) { try { showPackage(id, meta); } catch (e) { console.warn('Visning af korridorkort:', e); toast('Korridorkortet kunne ikke vises: ' + e.message, 8000); } $('#pkgStatus').textContent = `Korridorkort gemt på enheden: ${meta.tiles} relieffliser, ${(meta.sat || []).length} satellitfliser.`; return; }
    if (!force) { $('#pkgStatus').textContent = 'Korridoren er ændret. Tryk "Byg korridorkort" for at opdatere.'; return; }
    if (force === true && isPhone() && !store.get(PKG_OK_KEY)) { showPkgPrompt(); $('#pkgStatus').textContent = 'Korridorkortet er ikke hentet endnu.'; return; }
    pkgBusy = id;
    const chip = $('#sourceChip').textContent;
    toast('Bygger korridorkort første gang i baggrunden (typisk 10–15 minutter). Relief og detaljer vises, så snart de er klar.', 7000);
    try {
      const tj = await fetchJson('https://tiles.openfreemap.org/planet', {}, 20000);
      const meta2 = await RoutCorridor.build({ pkg: id, routeId: ROUTE.id, line: S.line, corridor: S.corridor, tileUrl: tj.tiles[0] }, (m) => {
        if (m.type === 'progress') { setSource(`Korridorkort: ${m.label} ${Math.round(m.f * 100)} %`, 'warn'); $('#pkgStatus').textContent = `${m.label}: ${Math.round(m.f * 100)} %`; }
        if (m.type === 'ready' && pkgId() === id) { try { showPackage(id, m.meta); } catch (e) { console.warn(e); } toast('Relief og kortdetaljer er klar. Satellitbilleder gemmes stadig i baggrunden.', 4500); }
      });
      if (pkgId() === id && pkgShown !== id) showPackage(id, meta2);
      if (meta2.memOnly) toast('Korridorkortet kan ikke gemmes i denne browser, når filen åbnes direkte. Det virker nu, men bygges igen næste gang. Brug en webadresse for at gemme det.', 9000);
      setSource(chip, 'live');
      $('#pkgStatus').textContent = `Korridorkort gemt på enheden: ${meta2.tiles} relieffliser, ${(meta2.sat || []).length} satellitfliser.`;
      toast('Korridorkortet er færdigt og gemt på enheden.', 3500);
    } catch (e) {
      console.warn('Korridorpakke:', e);
      setSource(chip, 'live');
      $('#pkgStatus').textContent = 'Kunne ikke bygge korridorkortet: ' + e.message;
      toast('Korridorkortet kunne ikke bygges: ' + e.message, 8000);
    } finally { pkgBusy = null; }
  }
  $('#btnPkg').addEventListener('click', () => { $('#layersPanel').hidden = true; pkgShown = null; store.set(PKG_OK_KEY, true); ensurePackage('user'); });

  // ---------- panelet: åbnes ved hover over "Rute-info", kan fastgøres ----------
  const PIN_KEY = 'r-out:panel-pinned';
  const PANEL = { pinned: !!store.get(PIN_KEY), timer: null };
  function setPanel(open) {
    document.body.classList.toggle('panel-open', open);
    $('#btnInfo').setAttribute('aria-expanded', String(open));
    if (open && !$('[data-panel="profile"]').hidden) setTimeout(drawProfile, 250);
  }
  const panelIsOpen = () => document.body.classList.contains('panel-open');
  function closeSoon() { clearTimeout(PANEL.timer); if (!PANEL.pinned && wide()) PANEL.timer = setTimeout(() => setPanel(false), 450); }
  function keepOpen() { clearTimeout(PANEL.timer); }
  $('#btnInfo').addEventListener('mouseenter', () => { keepOpen(); setPanel(true); });
  $('#btnInfo').addEventListener('mouseleave', closeSoon);
  $('#btnInfo').addEventListener('click', () => { keepOpen(); setPanel(!panelIsOpen() || PANEL.pinned); });
  sheet.addEventListener('mouseenter', keepOpen);
  sheet.addEventListener('mouseleave', closeSoon);
  sheet.addEventListener('focusin', () => { keepOpen(); if (wide()) setPanel(true); });
  $('#btnPin').setAttribute('aria-pressed', String(PANEL.pinned));
  $('#btnPin').addEventListener('click', () => {
    PANEL.pinned = !PANEL.pinned; store.set(PIN_KEY, PANEL.pinned);
    $('#btnPin').setAttribute('aria-pressed', String(PANEL.pinned));
    $('#btnPin').title = PANEL.pinned ? 'Løsn panelet' : 'Fastgør panelet';
    if (PANEL.pinned) setPanel(true);
  });
  // åbnes panelet af appen selv (fx strækning eller logistik), lukker det igen, når man klikker på kortet
  mapB.on('mousedown', () => { if (!PANEL.pinned && wide() && !sheet.matches(':hover')) setPanel(false); });
  setPanel(!wide() || PANEL.pinned);
  setSheet(wide() ? 'half' : 'peek');
  init().catch((e) => { console.error(e); setMeta('Fejl ved indlæsning: ' + e.message); });
})();

// Offline-skal: kun når appen ligger på en webadresse (fx GitHub Pages), ikke som lokal fil.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/[?&]export/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {});
