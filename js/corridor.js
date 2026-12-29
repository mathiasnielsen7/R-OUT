/* R-OUT korridorpakke
 * Bygges én gang pr. rute og gemmes på enheden (IndexedDB), i en baggrundstråd (web worker),
 * så kortet ikke hakker imens:
 *  - LiDAR-relief + højdekurver som billedfliser (z14–16), skåret til korridoren med blød kant
 *  - Stier, bække, broer, terræntyper, bygninger og træer fra OpenStreetMap, klippet til korridoren
 *  - Satellitbilleder (Esri Clarity, z15–17) for korridoren
 * Pakken er også grundlaget for brug uden net.
 */
function corridorCore(post) {
  'use strict';
  const DB_NAME = 'r-out', DB_VER = 1;
  const RELIEF_Z = 16, VEC_Z = 14, SIZE = 512, CONC = 2; // få samtidige, så computeren har kræfter til kortet imens
  // Baggrundstråden gemmer ikke selv (det må den ikke altid, fx når filen åbnes direkte).
  // Den sender fliser og metadata til hovedprogrammet, som gemmer dem.
  const local = new Map();
  async function idbPut(store, key, val) {
    if (store === 'tiles') { if (!key.includes('/sat/')) local.set(key, val); post({ type: 'tile', key, blob: val }); }
    else post({ type: 'meta', key, val });
  }
  async function idbGet(store, key) { return local.get(key); }
  async function idbClearPrefix(prefix) { post({ type: 'clear', prefix }); }

  // ---------- fliser og koordinater ----------
  const lon2x = (lon, z) => (lon + 180) / 360 * 2 ** z;
  const lat2y = (lat, z) => (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z;
  const x2lon = (x, z) => x / 2 ** z * 360 - 180;
  const y2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(Math.sinh(n)); };
  const tileBbox = (z, x, y) => [x2lon(x, z), y2lat(y + 1, z), x2lon(x + 1, z), y2lat(y, z)];
  function tilesAlong(line, z, meters) { // line: [[lat,lon],...]
    const set = new Map();
    const add = (la, lo) => { const x = Math.floor(lon2x(lo, z)), y = Math.floor(lat2y(la, z)); set.set(x + '/' + y, [z, x, y]); };
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      const dkm = Math.hypot((b[0] - a[0]) * 111.3, (b[1] - a[1]) * 111.3 * Math.cos(a[0] * Math.PI / 180));
      if (dkm > 5) continue; // spring i ruten (færge/bus) – ingen korridor over vandet
      const k = Math.max(1, Math.ceil(dkm / 0.015));
      for (let j = 0; j <= k; j++) {
        const la = a[0] + (b[0] - a[0]) * j / k, lo = a[1] + (b[1] - a[1]) * j / k;
        const dla = meters / 111320, dlo = meters / (111320 * Math.cos(la * Math.PI / 180));
        for (const s of [-1, 0, 1]) for (const t of [-1, 0, 1]) add(la + s * dla, lo + t * dlo);
      }
    }
    return [...set.values()];
  }
  async function pool(items, n, fn, onStep) {
    let i = 0, done = 0;
    const worker = async () => { while (i < items.length) { const it = items[i++]; try { await fn(it); } catch (e) { console.warn('Korridor:', e); } done++; onStep && onStep(done, items.length); } };
    await Promise.all(Array.from({ length: n }, worker));
  }
  const clipTo = (corr, bbox) => { try { const c = turf.bboxClip(corr, bbox), g = c.geometry; if (g.type === 'MultiPolygon') g.coordinates = g.coordinates.filter((p) => p.length && p[0].length > 3); return g.coordinates.length ? c : null; /* en delt korridor (færger) giver tomme stykker, som skal væk */ } catch (e) { return null; } };

  // ---------- vektor: Mapbox Vector Tile-dekoder (lille, uden afhængigheder) ----------
  function decodeMVT(buf, z, x, y, wanted) {
    const b = new Uint8Array(buf), dv = new DataView(buf), td = new TextDecoder(); let p = 0;
    const varint = () => { let r = 0, s = 0, c; do { c = b[p++]; r += (c & 0x7f) * 2 ** s; s += 7; } while (c & 0x80); return r; };
    const zz = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);
    const skip = (t) => { if (t === 0) varint(); else if (t === 1) p += 8; else if (t === 2) p += varint(); else if (t === 5) p += 4; };
    const n2 = 2 ** z, layers = {};
    while (p < b.length) {
      const tag = varint(), f = tag >> 3, t = tag & 7;
      if (f !== 3 || t !== 2) { skip(t); continue; }
      const len = varint(), end = p + len;
      const L = { name: '', keys: [], values: [], extent: 4096, feats: [] };
      while (p < end) {
        const tg = varint(), ff = tg >> 3, tt = tg & 7;
        if (ff === 1) { const l = varint(); L.name = td.decode(b.subarray(p, p + l)); p += l; }
        else if (ff === 2) {
          const l = varint(), fe = p + l, F = { type: 0, tags: [], geom: [] };
          while (p < fe) { const t2 = varint(), f3 = t2 >> 3;
            if (f3 === 2 || f3 === 4) { const l2 = varint(), e2 = p + l2, arr = f3 === 2 ? F.tags : F.geom; while (p < e2) arr.push(varint()); }
            else if (f3 === 3) F.type = varint(); else skip(t2 & 7); }
          L.feats.push(F);
        } else if (ff === 3) { const l = varint(); L.keys.push(td.decode(b.subarray(p, p + l))); p += l; }
        else if (ff === 4) {
          const l = varint(), ve = p + l; let v = null;
          while (p < ve) { const t2 = varint(), f3 = t2 >> 3;
            if (f3 === 1) { const l2 = varint(); v = td.decode(b.subarray(p, p + l2)); p += l2; }
            else if (f3 === 2) { v = dv.getFloat32(p, true); p += 4; } else if (f3 === 3) { v = dv.getFloat64(p, true); p += 8; }
            else if (f3 === 4 || f3 === 5) v = varint(); else if (f3 === 6) v = zz(varint()); else if (f3 === 7) v = !!varint(); else skip(t2 & 7); }
          L.values.push(v);
        } else if (ff === 5) L.extent = varint(); else skip(tt);
      }
      p = end;
      if (!wanted.includes(L.name)) continue;
      const toLL = (px, py) => { const X = (x + px / L.extent) / n2, Y = (y + py / L.extent) / n2; return [X * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI]; };
      const out = [];
      for (const F of L.feats) {
        const props = {}; for (let i = 0; i < F.tags.length; i += 2) props[L.keys[F.tags[i]]] = L.values[F.tags[i + 1]];
        const rings = []; let cur = null, cx = 0, cy = 0, i = 0;
        while (i < F.geom.length) {
          const cmd = F.geom[i] & 7, cnt = F.geom[i] >> 3; i++;
          if (cmd === 7) { if (cur && cur.length) cur.push(cur[0]); continue; }
          for (let k = 0; k < cnt; k++) { cx += zz(F.geom[i++]); cy += zz(F.geom[i++]); if (cmd === 1) { cur = []; rings.push(cur); } cur.push(toLL(cx, cy)); }
        }
        let geometry = null;
        if (F.type === 2) geometry = rings.length === 1 ? { type: 'LineString', coordinates: rings[0] } : { type: 'MultiLineString', coordinates: rings };
        else if (F.type === 3) {
          const polys = [];
          for (const r of rings) {
            if (r.length < 4) continue;
            let a = 0; for (let j = 0, k = r.length - 1; j < r.length; k = j++) a += (r[k][0] - r[j][0]) * (r[k][1] + r[j][1]);
            if (a > 0 || !polys.length) polys.push([r]); else polys[polys.length - 1].push(r); // ydre ringe er mod uret i lon/lat
          }
          if (polys.length) geometry = polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys };
        }
        if (geometry) out.push({ type: 'Feature', properties: props, geometry });
      }
      layers[L.name] = out;
    }
    return layers;
  }

  // linjer klippes til korridoren; kanten findes ved halvering af det krydsende stykke
  function clipLine(coords, poly) {
    const inside = (c) => turf.booleanPointInPolygon(c, poly);
    const edge = (a, b) => { let lo = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; const c = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (inside(c)) lo = m; else hi = m; } const m = lo; return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; };
    const out = []; let cur = null, prevIn = inside(coords[0]);
    if (prevIn) cur = [coords[0]];
    for (let i = 1; i < coords.length; i++) {
      const a = coords[i - 1], c = coords[i], ci = inside(c);
      if (ci && prevIn) cur.push(c);
      else if (ci && !prevIn) cur = [edge(c, a), c];
      else if (!ci && prevIn) { cur.push(edge(a, c)); if (cur.length > 1) out.push(cur); cur = null; }
      else { // begge ude: krydser stykket gennem korridoren?
        const dm = Math.hypot((c[0] - a[0]) * 62000, (c[1] - a[1]) * 111000), steps = Math.ceil(dm / 8);
        for (let s = 1; s < steps; s++) { const m = s / steps, q = [a[0] + (c[0] - a[0]) * m, a[1] + (c[1] - a[1]) * m];
          if (inside(q)) { out.push([edge(q, a), q, edge(q, c)]); break; } }
      }
      prevIn = ci;
    }
    if (cur && cur.length > 1) out.push(cur);
    return out;
  }

  const LAND = { wood: 'wood', forest: 'wood', scrub: 'scrub', heath: 'heath', grassland: 'grass', grass: 'grass', meadow: 'grass', fell: 'heath',
    wetland: 'bog', bog: 'bog', marsh: 'bog', swamp: 'bog', wet_meadow: 'bog', rock: 'rock', bare_rock: 'rock', scree: 'rock', sand: 'sand', beach: 'sand',
    farmland: 'farm', residential: 'town', cemetery: 'grass', park: 'grass' };
  const ROADISH = ['path', 'track', 'service', 'minor', 'tertiary', 'secondary', 'primary', 'trunk', 'rail'];

  async function buildVectors(line, corridor, tileUrl, onStep) {
    const out = { land: [], water: [], lines: [], buildings: [] };
    const tiles = tilesAlong(line, VEC_Z, 400);
    await pool(tiles, 4, async ([z, x, y]) => {
      const bbox = tileBbox(z, x, y), clip = clipTo(corridor, bbox);
      if (!clip) return;
      const r = await fetch(tileUrl.replace('{z}', z).replace('{x}', x).replace('{y}', y));
      if (!r.ok) return;
      const L = decodeMVT(await r.arrayBuffer(), z, x, y, ['landcover', 'landuse', 'water', 'waterway', 'transportation', 'building']);
      const cb = turf.bbox(clip);
      const overlaps = (f) => { const b = turf.bbox(f); return !(b[2] < cb[0] || b[0] > cb[2] || b[3] < cb[1] || b[1] > cb[3]); };
      const poly = (f, kind, props) => {
        if (!overlaps(f)) return;
        let g = null; try { g = turf.intersect(turf.bboxClip(f, bbox), clip); } catch (e) { g = null; }
        if (g) { g.properties = props; out[kind].push(g); }
      };
      const lines = (f, props) => {
        if (!overlaps(f)) return;
        const parts = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
        for (const pt of parts) {
          const inTile = pt.filter((c) => c[0] >= bbox[0] - 1e-4 && c[0] <= bbox[2] + 1e-4 && c[1] >= bbox[1] - 1e-4 && c[1] <= bbox[3] + 1e-4);
          if (inTile.length < 2 && pt.length >= 2) { /* stykket kan stadig krydse flisen */ }
          for (const seg of clipLine(pt, clip)) out.lines.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: seg } });
        }
      };
      for (const f of [...(L.landcover || []), ...(L.landuse || [])]) {
        const k = LAND[f.properties.subclass] || LAND[f.properties.class];
        if (k) poly(f, 'land', { k });
      }
      for (const f of L.water || []) poly(f, 'water', { c: f.properties.class || 'lake' });
      for (const f of L.building || []) poly(f, 'buildings', {});
      for (const f of L.waterway || []) lines(f, { k: 'water', c: f.properties.class, name: f.properties['name:en'] || f.properties.name || '' });
      for (const f of L.transportation || []) {
        const c = f.properties.class; if (!ROADISH.includes(c)) continue;
        lines(f, { k: 'way', c, b: f.properties.brunnel === 'bridge' ? 1 : 0 });
      }
    }, onStep);
    out.trees = [];
    return out;
  }

  // træer: punkter spredt i skov og krat (deterministisk, så de står samme sted hver gang)
  function scatterTrees(land) {
    const pts = [], MAX = 45000;
    let seed = 1234567; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const f of land) {
      const k = f.properties.k; if (k !== 'wood' && k !== 'scrub') continue;
      const bb = turf.bbox(f), lat = (bb[1] + bb[3]) / 2;
      const step = k === 'wood' ? 9 : 16; // meter mellem træer
      const dLat = step / 111320, dLon = step / (111320 * Math.cos(lat * Math.PI / 180));
      for (let la = bb[1]; la < bb[3]; la += dLat) for (let lo = bb[0]; lo < bb[2]; lo += dLon) {
        const p = [lo + (rnd() - 0.5) * dLon * 0.9, la + (rnd() - 0.5) * dLat * 0.9];
        if (!turf.booleanPointInPolygon(p, f)) continue;
        pts.push({ type: 'Feature', properties: { v: k === 'scrub' ? 2 : (rnd() < 0.6 ? 0 : 1), s: +(0.75 + rnd() * 0.55).toFixed(2) }, geometry: { type: 'Point', coordinates: [+p[0].toFixed(6), +p[1].toFixed(6)] } });
        if (pts.length >= MAX) return pts;
      }
    }
    return pts;
  }

  // ---------- LiDAR-relief + højdekurver ----------
  function renderRelief(h, z, x, y, corridor) {
    const N = SIZE, img = new ImageData(N, N), d = img.data;
    const latMid = y2lat(y + 0.5, z);
    const px = 40075016.7 * Math.cos(latMid * Math.PI / 180) / 2 ** z / N; // meter pr. pixel
    // let udglattede højder til kurverne (LiDAR er meget detaljeret og ellers bliver kurverne takkede)
    const sm = new Float32Array(N * N), tmp = new Float32Array(N * N), R = 3;
    for (let j = 0; j < N; j++) { let acc = 0; for (let i = -R; i <= R; i++) acc += h[j * N + Math.min(N - 1, Math.max(0, i))];
      for (let i = 0; i < N; i++) { tmp[j * N + i] = acc / (2 * R + 1); acc += h[j * N + Math.min(N - 1, i + R + 1)] - h[j * N + Math.max(0, i - R)]; } }
    for (let i = 0; i < N; i++) { let acc = 0; for (let j = -R; j <= R; j++) acc += tmp[Math.min(N - 1, Math.max(0, j)) * N + i];
      for (let j = 0; j < N; j++) { sm[j * N + i] = acc / (2 * R + 1); acc += tmp[Math.min(N - 1, j + R + 1) * N + i] - tmp[Math.max(0, j - R) * N + i]; } }
    // lys fra nordvest, 45° over horisonten (klassisk kortrelief)
    const zen = 45 * Math.PI / 180, azm = (360 - 315 + 90) * Math.PI / 180, flat = Math.cos(zen);
    const H = (i, j) => h[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = H(i - 1, j - 1), b = H(i, j - 1), c = H(i + 1, j - 1), dd = H(i - 1, j), f = H(i + 1, j), g = H(i - 1, j + 1), hh = H(i, j + 1), ii = H(i + 1, j + 1);
      const dzdx = ((c + 2 * f + ii) - (a + 2 * dd + g)) / (8 * px), dzdy = ((g + 2 * hh + ii) - (a + 2 * b + c)) / (8 * px);
      const slope = Math.atan(1.8 * Math.hypot(dzdx, dzdy)), aspect = Math.atan2(dzdy, -dzdx);
      const s = Math.cos(zen) * Math.cos(slope) + Math.sin(zen) * Math.sin(slope) * Math.cos(azm - aspect);
      const o = (j * N + i) * 4;
      if (s < flat) { const k = Math.min(1, (flat - s) / flat); d[o] = 20; d[o + 1] = 24; d[o + 2] = 34; d[o + 3] = Math.round(255 * Math.pow(k, 0.75) * 0.6); }
      else { const k = Math.min(1, (s - flat) / (1 - flat)); d[o] = 255; d[o + 1] = 246; d[o + 2] = 225; d[o + 3] = Math.round(255 * k * 0.18); }
      // højdekurver hver 10 m (hver 50 m kraftigere)
      const v = sm[j * N + i], vr = sm[j * N + Math.min(N - 1, i + 1)], vd = sm[Math.min(N - 1, j + 1) * N + i];
      const c10 = Math.floor(v / 10);
      if (c10 !== Math.floor(vr / 10) || c10 !== Math.floor(vd / 10)) {
        const top = Math.max(v, vr, vd), idx = Math.floor(top / 50) * 50 > Math.min(v, vr, vd);
        d[o] = 92; d[o + 1] = 58; d[o + 2] = 24; d[o + 3] = idx ? 235 : 150;
      }
    }
    const cv = new OffscreenCanvas(N, N), g = cv.getContext('2d');
    g.putImageData(img, 0, 0);
    // skær til korridoren
    const bb = tileBbox(z, x, y), pad = (bb[2] - bb[0]) * 0.02;
    const clip = clipTo(corridor, [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad]);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = '#000';
    try { g.filter = 'blur(7px)'; } catch (e) { /* ikke understøttet: hård kant */ }
    if (clip) {
      const path = new Path2D();
      const polys = clip.geometry.type === 'Polygon' ? [clip.geometry.coordinates] : clip.geometry.coordinates;
      for (const pl of polys) for (const ring of pl) ring.forEach((c, k) => { const X = (lon2x(c[0], z) - x) * N, Y = (lat2y(c[1], z) - y) * N; k ? path.lineTo(X, Y) : path.moveTo(X, Y); });
      g.fill(path, 'evenodd');
    } else g.fillRect(0, 0, 0, 0);
    return cv;
  }
  async function toBlob(cv) {
    let b = await cv.convertToBlob({ type: 'image/webp', quality: 0.82 });
    if (b.type !== 'image/webp') b = await cv.convertToBlob({ type: 'image/png' });
    return b;
  }

  async function buildRelief(pkg, line, corridor, heightsAt, onStep) {
    const tiles = tilesAlong(line, RELIEF_Z, 120).filter(([z, x, y]) => clipTo(corridor, tileBbox(z, x, y)));
    const have = new Set();
    await pool(tiles, CONC, async ([z, x, y]) => {
      const h = await heightsAt(z, x, y);
      if (!h) return;
      const cv = renderRelief(h, z, x, y, corridor);
      await idbPut('tiles', `${pkg}/${z}/${x}/${y}`, await toBlob(cv));
      have.add(`${z}/${x}/${y}`);
      await new Promise((r) => setTimeout(r, 40));
    }, onStep);
    // pyramide: z15 og z14 sammensat af børnene
    for (let z = RELIEF_Z - 1; z >= 14; z--) {
      const parents = new Map();
      for (const k of have) { const [zz, x, y] = k.split('/').map(Number); if (zz === z + 1) parents.set(`${z}/${x >> 1}/${y >> 1}`, [z, x >> 1, y >> 1]); }
      for (const [k, [pz, px, py]] of parents) {
        const cv = new OffscreenCanvas(SIZE, SIZE), g = cv.getContext('2d');
        for (const dx of [0, 1]) for (const dy of [0, 1]) {
          const blob = await idbGet('tiles', `${pkg}/${pz + 1}/${px * 2 + dx}/${py * 2 + dy}`);
          if (blob) g.drawImage(await createImageBitmap(blob), dx * SIZE / 2, dy * SIZE / 2, SIZE / 2, SIZE / 2);
        }
        await idbPut('tiles', `${pkg}/${k}`, await toBlob(cv));
        have.add(k);
      }
    }
    return have.size;
  }


  // ---------- højdedata (Mapterhorn LiDAR med fald-tilbage) ----------
  const MTH = (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`;
  const AWS = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  async function decodeT(blob) {
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(SIZE, SIZE), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false; g.drawImage(bmp, 0, 0, SIZE, SIZE);
    const d = g.getImageData(0, 0, SIZE, SIZE).data, h = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
    return h;
  }
  function upQuad(h, qx, qy) {
    const N = SIZE, out = new Float32Array(N * N), ox = qx * N / 2, oy = qy * N / 2;
    for (let j = 0; j < N; j++) { const sy = oy + j / 2, y0 = Math.min(N - 1, Math.floor(sy)), y1 = Math.min(N - 1, y0 + 1), fy = sy - y0;
      for (let i = 0; i < N; i++) { const sx = ox + i / 2, x0 = Math.min(N - 1, Math.floor(sx)), x1 = Math.min(N - 1, x0 + 1), fx = sx - x0;
        out[j * N + i] = (h[y0 * N + x0] * (1 - fx) + h[y0 * N + x1] * fx) * (1 - fy) + (h[y1 * N + x0] * (1 - fx) + h[y1 * N + x1] * fx) * fy; } }
    return out;
  }
  const parentCache = new Map();
  async function heightsAt(z, x, y) {
    const k = `${z}/${x}/${y}`;
    if (z < 16 && parentCache.has(k)) return parentCache.get(k);
    let h = null;
    try { const r = await fetch(MTH(z, x, y)); if (r.ok) h = await decodeT(await r.blob()); } catch (e) { h = null; }
    if (!h && z > 9) { const p = await heightsAt(z - 1, x >> 1, y >> 1); if (p) h = upQuad(p, x & 1, y & 1); }
    if (!h && z <= 15) { try { const r = await fetch(AWS(Math.min(z, 15), x, y)); if (r.ok) h = await decodeT(await r.blob()); } catch (e) { h = null; } }
    if (z < 16 && h) { parentCache.set(k, h); if (parentCache.size > 12) parentCache.delete(parentCache.keys().next().value); }
    return h;
  }

  // ---------- satellitbilleder til korridoren (så de ikke skal hentes, mens man kigger) ----------
  const SAT = (z, x, y) => `https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  async function buildSat(pkg, line, corridor, onStep) {
    const keys = [];
    let tiles = [];
    for (const z of [15, 16, 17]) tiles = tiles.concat(tilesAlong(line, z, 70).filter(([zz, x, y]) => clipTo(corridor, tileBbox(zz, x, y))));
    await pool(tiles, 3, async ([z, x, y]) => {
      const r = await fetch(SAT(z, x, y)); if (!r.ok) return;
      await idbPut('tiles', `${pkg}/sat/${z}/${x}/${y}`, await r.blob());
      keys.push(`${z}/${x}/${y}`);
    }, onStep);
    return keys;
  }

  async function build({ pkg, routeId, line, corridor, tileUrl, skipSat, onlySat }) {
    if (onlySat) {
      const sat = await buildSat(pkg, line, corridor, (d, nn) => post({ type: 'progress', f: d / nn, label: 'Gemmer satellitbilleder' }));
      const meta = { done: true, at: Date.now(), sat, satOnly: true };
      await idbPut('meta', pkg, meta);
      post({ type: 'progress', f: 1, label: 'Færdig' });
      return meta;
    }
    await idbClearPrefix(routeId + ':');
    post({ type: 'progress', f: 0, label: 'Henter kortdetaljer' });
    const vectors = await buildVectors(line, corridor, tileUrl, (d, n) => post({ type: 'progress', f: 0.2 * d / n, label: 'Henter kortdetaljer' }));
    const n = await buildRelief(pkg, line, corridor, heightsAt, (d, nn) => post({ type: 'progress', f: 0.2 + 0.5 * d / nn, label: 'Beregner LiDAR-relief' }));
    let meta = { done: true, at: Date.now(), vectors, tiles: n, sat: [] };
    await idbPut('meta', pkg, meta);
    local.clear();
    post({ type: 'ready', meta });
    if (skipSat) return meta;
    const sat = await buildSat(pkg, line, corridor, (d, nn) => post({ type: 'progress', f: 0.7 + 0.3 * d / nn, label: 'Gemmer satellitbilleder' }));
    meta = { ...meta, sat };
    await idbPut('meta', pkg, meta);
    post({ type: 'progress', f: 1, label: 'Færdig' });
    return meta;
  }
  return { build, buildVectors };
}

window.RoutCorridor = (() => {
  'use strict';
  const TURF_URL = 'https://unpkg.com/@turf/turf@6.5.0/turf.min.js';
  // lager: IndexedDB på enheden, ellers i hukommelsen (så længe siden er åben)
  let dbp = null, memOnly = false;
  const mem = new Map();
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open('r-out', 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('tiles')) d.createObjectStore('tiles'); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB blokeret'));
      setTimeout(() => rej(new Error('IndexedDB svarer ikke')), 4000);
    }).catch((e) => { console.warn('Gemmer i hukommelsen:', e); memOnly = true; return null; });
    return dbp;
  }
  async function sGet(store, key) {
    const d = await db();
    if (!d) return mem.get(store + '|' + key);
    return new Promise((res) => { try { const q = d.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch (e) { res(undefined); } });
  }
  async function sPut(store, key, val) {
    const d = await db();
    if (!d) { mem.set(store + '|' + key, val); return; }
    return new Promise((res) => { try { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(val, key); t.oncomplete = res; t.onerror = () => { mem.set(store + '|' + key, val); res(); }; } catch (e) { mem.set(store + '|' + key, val); res(); } });
  }
  async function sClear(prefix) {
    for (const k of [...mem.keys()]) if (k.split('|')[1].startsWith(prefix)) mem.delete(k);
    const d = await db(); if (!d) return;
    await new Promise((res) => {
      try {
        const t = d.transaction(['tiles', 'meta'], 'readwrite');
        for (const st of ['tiles', 'meta']) t.objectStore(st).openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) return; if (String(c.key).startsWith(prefix)) c.delete(); c.continue(); };
        t.oncomplete = res; t.onerror = res;
      } catch (e) { res(); }
    });
  }
  const EMPTY = (() => { const c = new OffscreenCanvas(1, 1); c.getContext('2d'); return c.convertToBlob({ type: 'image/png' }).then((b) => b.arrayBuffer()); })();
  let active = null, satKeys = new Set(), satPkg = null;
  maplibregl.addProtocol('rrel', async (params) => {
    const [path, q] = params.url.replace('rrel://', '').split('?p=');
    const pkg = q ? decodeURIComponent(q) : active;
    const blob = pkg ? await sGet('tiles', `${pkg}/${path}`) : null;
    return { data: blob ? await blob.arrayBuffer() : (await EMPTY).slice(0) };
  });
  // satellit: gemt kopi i korridoren, ellers Esri Clarity, ellers Esri World Imagery,
  // ellers et udsnit af en grovere flise (forstørret), så der aldrig står et sort hul
  const SAT_SRC = [
    (z, x, y) => `https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
    (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
  ];
  const satMiss = new Set(); // fliser, som Esri ikke har (404), så vi ikke spørger igen
  // de senest hentede fliser i hukommelsen: bruges som øjeblikkelig, forstørret reserve,
  // mens en skarpere flise hentes eller hvis den ikke kan hentes
  const satMem = new Map(), SAT_MEM_MAX = 500;
  function memPut(k, b) { satMem.delete(k); satMem.set(k, b); if (satMem.size > SAT_MEM_MAX) satMem.delete(satMem.keys().next().value); }
  function memGet(k) { const b = satMem.get(k); if (b) { satMem.delete(k); satMem.set(k, b); } return b; }
  async function fetchT(url, signal, ms) { // fetch med tidsgrænse, så en hængende forbindelse ikke blokerer kortet
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    const off = () => c.abort(); if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener('abort', off, { once: true }); }
    try { return await fetch(url, { signal: c.signal }); }
    finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', off); }
  }
  // kilder, der lige har svigtet, sættes bagerst i 60 sek., så vi ikke venter på dem igen og igen
  const satBad = [0, 0];
  async function tryOne(s, z, x, y, signal, ms) { // ArrayBuffer | null (findes ikke) | undefined (netfejl)
    const id = `${s}/${z}/${x}/${y}`; if (satMiss.has(id)) return null;
    try {
      const r = await fetchT(SAT_SRC[s](z, x, y), signal, ms);
      if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 1200) { satBad[s] = 0; return b; } satMiss.add(id); return null; }
      if (r.status === 404 || r.status === 400) { satMiss.add(id); return null; }
    } catch (e) { if (signal && signal.aborted) return undefined; }
    satBad[s] = Date.now() + 60000; return undefined;
  }
  async function satFetch(z, x, y, signal, rounds = 2) {
    const key = `${z}/${x}/${y}`, hit = memGet(key); if (hit) return hit;
    let res;
    for (let round = 0; round < rounds; round++) {
      const now = Date.now(), order = [0, 1].sort((a, b) => (satBad[a] > now) - (satBad[b] > now));
      const ms = round ? 9000 : 6000;
      // spørg den bedste kilde; svarer den ikke inden 2,5 sek. (eller fejler), spørges den anden samtidig
      const ctl = new AbortController(), off = () => ctl.abort();
      if (signal) signal.addEventListener('abort', off, { once: true });
      res = await new Promise((done) => {
        let pending = 0, net = false, fin = false, second = false, t = null;
        const settle = (b) => {
          if (fin) return;
          if (b) { fin = true; clearTimeout(t); return done(b); }
          if (b === undefined) net = true;
          if (!second) start(1);
          if (--pending === 0) { fin = true; done(net ? undefined : null); }
        };
        const start = (i) => {
          if (i === 1) { if (second) return; second = true; clearTimeout(t); }
          pending++; tryOne(order[i], z, x, y, ctl.signal, satBad[order[i]] > now ? 3000 : ms).then(settle, () => settle(undefined));
        };
        start(0);
        t = setTimeout(() => { satBad[order[0]] = Date.now() + 60000; start(1); }, 2500); // første kilde er langsom
      });
      ctl.abort(); if (signal) signal.removeEventListener('abort', off);
      if (signal && signal.aborted) throw new DOMException('aborted', 'AbortError');
      if (res) { memPut(key, res); return res; }
      if (res === null) return null;
      await new Promise((r) => setTimeout(r, 700));
    }
    return res;
  }
  async function cropParent(buf, up, x, y) {
    const bmp = await createImageBitmap(new Blob([buf]));
    const n = 2 ** up, sz = bmp.width / n, sx = (x % n) * sz, sy = (y % n) * sz;
    const c = new OffscreenCanvas(256, 256), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(bmp, sx, sy, sz, sz, 0, 0, 256, 256);
    return (await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer();
  }
  function memParent(z, x, y) { for (let up = 1; up <= 8 && z - up >= 0; up++) { const p = memGet(`${z - up}/${x >> up}/${y >> up}`); if (p) return [p, up]; } return null; }
  maplibregl.addProtocol('rsat', async (params, abort) => {
    const [z, x, y] = params.url.replace('rsat://', '').split('/').map(Number);
    const key = `${z}/${x}/${y}`, signal = abort && abort.signal;
    if (satPkg && satKeys.has(key)) {
      const blob = await sGet('tiles', `${satPkg}/sat/${key}`);
      if (blob) return { data: await blob.arrayBuffer() };
    }
    const mp = memParent(z, x, y);
    const own = await satFetch(z, x, y, signal, mp ? 1 : 2); // har vi en reserve klar, prøver vi kun én runde
    if (own) return { data: own.slice(0) };
    // reserve 1: en grovere flise, vi allerede har i hukommelsen (ingen ventetid)
    if (mp) return { data: await cropParent(mp[0], mp[1], x, y) };
    // reserve 2: hent en grovere flise
    let anyNet = own === undefined;
    for (let up = 1; up <= 4 && z - up >= 0; up++) {
      const p = await satFetch(z - up, x >> up, y >> up, signal, 1);
      if (p) return { data: await cropParent(p, up, x, y) };
      if (p === undefined) anyNet = true;
    }
    if (anyNet) throw new Error('Satellit: intet net');
    return { data: (await EMPTY).slice(0) }; // gennemsigtig: kortet under satellitten vises
  });

  function activate(pkg, meta) { active = pkg; if ((meta.sat || []).length) { satPkg = pkg; satKeys = new Set(meta.sat); } }
  async function load(pkg) {
    const meta = await sGet('meta', pkg);
    if (meta && meta.done && !meta.satOnly) { activate(pkg, meta); return meta; }
    return null;
  }
  // færdigbygget korridorkort, der ligger ved siden af appen (bygget af GitHub, se tools/export-corridor.mjs)
  async function loadRemote(base) {
    const r = await fetch(base + 'manifest.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    const man = await r.json();
    const vr = await fetch(base + man.vectors);
    if (!vr.ok) return null;
    return { ...man, done: true, remote: true, base, vectors: await vr.json() };
  }
  // dine egne satellitfliser til korridoren (gemmes kun på din enhed)
  async function loadSat(key) {
    const meta = await sGet('meta', key);
    if (meta && meta.sat && meta.sat.length) { satPkg = key; satKeys = new Set(meta.sat); return meta; }
    return null;
  }
  // bygger uden at gemme: hver flise sendes til onTile (bruges, når GitHub bygger korridorkortet)
  const vectorsOnly = (line, corridor, tileUrl, onStep) => corridorCore(() => {}).buildVectors(line, corridor, tileUrl, onStep);
  function exportBuild(params, onTile, onMsg) {
    const core = corridorCore((m) => { if (m.type === 'tile') onTile(m.key, m.blob); else if (onMsg) onMsg(m); });
    return core.build({ ...params, skipSat: true });
  }
  const kv = { get: (k) => sGet('meta', 'kv:' + k), put: (k, v) => sPut('meta', 'kv:' + k, v) };
  // bygger i en web worker; virker det ikke, bygges der i hovedtråden
  function build(params, onMsg) {
    return new Promise((resolve, reject) => {
      let queue = Promise.resolve(), finished = false, inline = false, w = null;
      const enqueue = (fn) => { queue = queue.then(fn).catch((e) => console.warn('Lager:', e)); return queue; };
      const handle = (m) => {
        if (finished) return;
        if (m.type === 'clear') { enqueue(() => sClear(m.prefix)); return; }
        if (m.type === 'tile') { enqueue(() => sPut('tiles', m.key, m.blob)); return; }
        if (m.type === 'meta') { enqueue(() => sPut('meta', m.key, m.val)); return; }
        if (m.type === 'ready') { enqueue(() => { activate(params.pkg, m.meta); onMsg({ ...m, memOnly }); }); return; }
        if (m.type === 'done') { finished = true; enqueue(() => { activate(params.pkg, m.meta); resolve({ ...m.meta, memOnly }); }); return; }
        if (m.type === 'error') {
          if (!inline) { console.warn('Baggrundstråd fejlede, bygger i hovedtråden:', m.message); runInline(); return; }
          finished = true; reject(new Error(m.message)); return;
        }
        onMsg(m);
      };
      function runInline() {
        if (inline) return; inline = true;
        if (w) try { w.terminate(); } catch (e) { /* ignorer */ }
        onMsg({ type: 'progress', f: 0, label: 'Bygger i hovedtråden' });
        let core;
        try { core = corridorCore(handle); } catch (e) { finished = true; reject(e); return; }
        core.build(params).then((meta) => handle({ type: 'done', meta })).catch((err) => handle({ type: 'error', message: String(err && err.message || err) }));
      }
      try {
        const code = `importScripts(${JSON.stringify(TURF_URL)});\nconst core = (${corridorCore.toString()})((m) => postMessage(m));\n` +
          `onmessage = (e) => core.build(e.data).then((meta) => postMessage({ type: 'done', meta })).catch((err) => postMessage({ type: 'error', message: String(err && err.message || err) }));`;
        w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
        w.onmessage = (e) => handle(e.data);
        w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); handle({ type: 'error', message: 'worker: ' + (e.message || 'ukendt fejl') }); };
        w.postMessage(params);
      } catch (e) { runInline(); }
    });
  }
  return { vectorsOnly, load, loadRemote, loadSat, build, exportBuild, kv, isMemOnly: () => memOnly };
})();
