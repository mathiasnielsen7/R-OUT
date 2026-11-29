// Henter en vandrerutes linje fra OpenStreetMap og laver den til én sammenhængende polyline.
// MODE=list: viser hvilke relationer der matcher navnet. MODE=build: bygger linjen af RELS (komma-separerede id'er).
import fs from 'node:fs';
const OV = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const UA = { 'User-Agent': 'R-OUT/1.0 (https://github.com/mathiasnielsen7/R-OUT)' };
async function q(ql) {
  for (let t = 0; t < 6; t++) {
    try { const r = await fetch(OV[t % 2], { method: 'POST', body: 'data=' + encodeURIComponent(ql), headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' } }); if (r.ok) return r.json(); console.log('overpass', r.status); } catch (e) { console.log('overpass fejl', e.message); }
    await new Promise((r) => setTimeout(r, 5000 * (t + 1)));
  }
  throw new Error('Overpass svarer ikke');
}
const NAME = process.env.NAME || 'Øhavsstien', OUT = process.env.OUT || 'tools/osm-track.json';
if (process.env.MODE === 'ferries') {
  // Alle færgeruter (route=ferry) i et område: navn, operatør, endepunkter, længde og forenklet linje.
  const [s_, w_, n_, e_] = (process.env.BBOX || '54.70,9.80,55.35,11.20').split(',');
  const j = await q(`[out:json][timeout:180];(way["route"="ferry"](${s_},${w_},${n_},${e_});rel["route"="ferry"](${s_},${w_},${n_},${e_}););out geom;`);
  const d = (a, b) => Math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * Math.cos(a[0] * Math.PI / 180));
  const enc = (pts) => { let o = '', pl = 0, pn = 0; const e = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let r = ''; while (v >= 0x20) { r += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
    for (const [la, lo] of pts) { const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); o += e(a - pl) + e(b - pn); pl = a; pn = b; } return o; };
  const out = [];
  for (const el of j.elements) {
    const parts = el.type === 'way' ? [el.geometry.map((p) => [p.lat, p.lon])] : (el.members || []).filter((m) => m.type === 'way' && m.geometry).map((m) => m.geometry.map((p) => [p.lat, p.lon]));
    if (!parts.length) continue;
    let km = 0; for (const pt of parts) for (let i = 1; i < pt.length; i++) km += d(pt[i - 1], pt[i]);
    const t = el.tags || {};
    out.push({ type: el.type, id: el.id, name: t.name || '', from: t.from || '', to: t.to || '', operator: t.operator || '', duration: t.duration || '', km: +km.toFixed(1),
      a: parts[0][0], b: parts.at(-1).at(-1), parts: parts.map((pt) => enc(pt.filter((_, i) => i % 2 === 0 || i === pt.length - 1))) });
  }
  out.sort((x, y) => x.name.localeCompare(y.name));
  for (const r of out) console.log(r.type, r.id, '|', r.name, '|', r.operator, '|', r.km, 'km |', r.a.map((x) => x.toFixed(3)).join(','), '->', r.b.map((x) => x.toFixed(3)).join(','));
  fs.writeFileSync(OUT, JSON.stringify(out));
} else if (process.env.MODE === 'geo') {
  // Slår stednavne op i OpenStreetMap (Nominatim), afgrænset til et område. QUERIES: ["navn", ...], BOX: "vest,nord,øst,syd"
  const qs = JSON.parse(process.env.QUERIES), out = {};
  for (const name of qs) {
    const u = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q: name, format: 'jsonv2', limit: '3', countrycodes: 'dk', viewbox: process.env.BOX || '9.9,55.25,11.1,54.75', bounded: '1' });
    try { const r = await fetch(u, { headers: UA }); const j = await r.json(); out[name] = j.map((x) => ({ lat: +(+x.lat).toFixed(5), lon: +(+x.lon).toFixed(5), cls: x.category + '/' + x.type, dn: x.display_name.split(',').slice(0, 3).join(',') })); }
    catch (e) { out[name] = []; }
    console.log(name, JSON.stringify(out[name][0] || null));
    await new Promise((r) => setTimeout(r, 1100));
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
} else if (process.env.MODE === 'path') {
  // Korteste sti langs rutens egne veje mellem to endepunkter (sidegrene og alternativer kommer ikke med).
  // STAGES: [{ rel, a:[lat,lon], b:[lat,lon], spurs?: { navn: [lat,lon] } }]
  const stages = JSON.parse(process.env.STAGES);
  const ids = [...new Set(stages.map((x) => x.rel))];
  const j = await q(`[out:json][timeout:300];rel(id:${ids.join(',')});(._;>>;);out geom;`);
  const relById = new Map(j.elements.filter((e) => e.type === 'relation').map((e) => [e.id, e]));
  const wayById = new Map(j.elements.filter((e) => e.type === 'way').map((e) => [e.id, e]));
  const d = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
  function simplify(pts, tol) { if (pts.length < 3) return pts; let dmax = 0, idx = 0; const a = pts[0], b = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i]; const x0 = (p[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y0 = (p[0] - a[0]) * 111320, x1 = (b[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y1 = (b[0] - a[0]) * 111320; const L = Math.hypot(x1, y1) || 1; const dd = Math.abs(x1 * y0 - y1 * x0) / L; if (dd > dmax) { dmax = dd; idx = i; } }
    return dmax > tol ? simplify(pts.slice(0, idx + 1), tol).slice(0, -1).concat(simplify(pts.slice(idx), tol)) : [a, b]; }
  function enc(pts) { let o = '', pl = 0, pn = 0; const e = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let r = ''; while (v >= 0x20) { r += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
    for (const [la, lo] of pts) { const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); o += e(a - pl) + e(b - pn); pl = a; pn = b; } return o; }
  const out = [];
  for (const st of stages) {
    const r = relById.get(st.rel);
    const ways = r.members.filter((m) => m.type === 'way' && wayById.has(m.ref) && !['alternative', 'excursion'].includes(m.role)).map((m) => wayById.get(m.ref).geometry.map((p) => [p.lat, p.lon]));
    // graf: knuder = koordinater (delte OSM-punkter har samme koordinat)
    const key = (p) => p[0].toFixed(7) + ',' + p[1].toFixed(7), nodes = new Map(), adj = new Map();
    const nid = (p) => { const k = key(p); if (!nodes.has(k)) { nodes.set(k, p); adj.set(k, []); } return k; };
    for (const w of ways) for (let i = 1; i < w.length; i++) { const a = nid(w[i - 1]), b = nid(w[i]); const len = d(w[i - 1], w[i]); adj.get(a).push([b, len]); adj.get(b).push([a, len]); }
    // små brud i OSM (op til 300 m) bygges over, men det koster ekstra, så rigtige stier altid foretrækkes
    const ends = [...adj.keys()].filter((k) => adj.get(k).length === 1);
    for (const a of ends) for (const b of ends) if (a < b) { const m = d(nodes.get(a), nodes.get(b)); if (m < 300) { adj.get(a).push([b, m * 3]); adj.get(b).push([a, m * 3]); } }
    const nearestEnd = (p, pool) => pool.reduce((best, k) => (d(nodes.get(k), p) < d(nodes.get(best), p) ? k : best));
    const all = [...adj.keys()];
    function dijkstra(src) {
      const dist = new Map([[src, 0]]), prev = new Map(), done = new Set(); const pq = [[0, src]];
      while (pq.length) { pq.sort((x, y) => x[0] - y[0]); const [dd, u] = pq.shift(); if (done.has(u)) continue; done.add(u);
        for (const [v, w] of adj.get(u)) { const nd = dd + w; if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); pq.push([nd, v]); } } }
      return { dist, prev };
    }
    const path = (prev, t) => { const p = []; let u = t; while (u) { p.push(nodes.get(u)); u = prev.get(u); } return p.reverse(); };
    const A = nearestEnd(st.a, ends.length ? ends : all), B = nearestEnd(st.b, ends.length ? ends : all);
    const { dist, prev } = dijkstra(A);
    if (!dist.has(B)) { console.log(st.rel, 'INGEN FORBINDELSE mellem endepunkterne'); continue; }
    const line = path(prev, B);
    let km = 0, jumps = []; for (let i = 1; i < line.length; i++) { const m = d(line[i - 1], line[i]); km += m / 1000; if (m > 60) jumps.push(Math.round(m)); }
    const res = { rel: st.rel, name: r.tags.name, km: +km.toFixed(2), start: line[0], end: line[line.length - 1], jumps, polyline: enc(simplify(line, 3)), spurs: {} };
    // sidegrene: fra et endepunkt (fx Faaborg) til nærmeste punkt på hovedstien
    for (const [nm, p] of Object.entries(st.spurs || {})) {
      const S0 = nearestEnd(p, ends); const r2 = dijkstra(S0); const onMain = new Set(line.map(key));
      let best = null; for (const k of onMain) if (r2.dist.has(k) && (!best || r2.dist.get(k) < r2.dist.get(best))) best = k;
      if (best) { const sp = path(r2.prev, best); let sk = 0; for (let i = 1; i < sp.length; i++) sk += d(sp[i - 1], sp[i]) / 1000; res.spurs[nm] = { km: +sk.toFixed(2), from: sp[0], join: sp[sp.length - 1], polyline: enc(simplify(sp, 3)) }; }
    }
    out.push(res);
    console.log(st.rel, r.tags.name, res.km, 'km', 'start', res.start.map((x) => x.toFixed(4)).join(','), 'slut', res.end.map((x) => x.toFixed(4)).join(','), 'brud', JSON.stringify(jumps), 'grene', JSON.stringify(Object.fromEntries(Object.entries(res.spurs).map(([k, v]) => [k, v.km]))));
  }
  fs.writeFileSync(OUT, JSON.stringify(out));
} else if ((process.env.MODE || 'list') === 'list') {
  const j = await q(`[out:json][timeout:120];rel["name"~"${NAME}",i];out tags bb;rel(r)["name"~"${NAME}",i];out tags bb;`);
  const rows = j.elements.map((e) => ({ id: e.id, tags: e.tags, bounds: e.bounds }));
  // medlemmer (antal veje og underrelationer)
  const ids = rows.map((r) => r.id).join(',');
  const m = await q(`[out:json][timeout:120];rel(id:${ids});out body;`);
  for (const e of m.elements) { const r = rows.find((x) => x.id === e.id); r.ways = e.members.filter((x) => x.type === 'way').length; r.rels = e.members.filter((x) => x.type === 'relation').map((x) => x.ref); }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1)); console.log(JSON.stringify(rows.map((r) => [r.id, r.tags.name, r.tags.route, r.tags.type, r.ways, r.rels, r.tags.distance]), null, 0));
} else {
  const relsAll = process.env.RELS.split(',').map(Number);
  const j = await q(`[out:json][timeout:300];rel(id:${relsAll.join(',')});(._;>>;);out geom;`);
  const relById = new Map(j.elements.filter((e) => e.type === 'relation').map((e) => [e.id, e]));
  const wayById = new Map(j.elements.filter((e) => e.type === 'way').map((e) => [e.id, e]));
  const d = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
  function simplify(pts, tol) { if (pts.length < 3) return pts; let dmax = 0, idx = 0; const a = pts[0], b = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i]; const x0 = (p[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y0 = (p[0] - a[0]) * 111320, x1 = (b[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y1 = (b[0] - a[0]) * 111320; const L = Math.hypot(x1, y1) || 1; const dd = Math.abs(x1 * y0 - y1 * x0) / L; if (dd > dmax) { dmax = dd; idx = i; } }
    return dmax > tol ? simplify(pts.slice(0, idx + 1), tol).slice(0, -1).concat(simplify(pts.slice(idx), tol)) : [a, b]; }
  function enc(pts) { let o = '', pl = 0, pn = 0; const e = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let r = ''; while (v >= 0x20) { r += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
    for (const [la, lo] of pts) { const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); o += e(a - pl) + e(b - pn); pl = a; pn = b; } return o; }
  const out = [];
  for (const rid of relsAll) {
    const r = relById.get(rid); const ways = r.members.filter((m) => m.type === 'way' && wayById.has(m.ref));
    // kæd vejene sammen: start med første vej, sæt hele tiden den nærmeste ubrugte vej på enden
    const segs = ways.map((m) => ({ id: m.ref, role: m.role, g: wayById.get(m.ref).geometry.map((p) => [p.lat, p.lon]) }));
    const used = new Set([0]); let line = segs[0].g.slice(); const gaps = [];
    // vend første vej, hvis den anden vej hænger på dens start
    if (segs[1]) { const s1 = segs[1].g; if (Math.min(d(line[0], s1[0]), d(line[0], s1[s1.length - 1])) < Math.min(d(line[line.length - 1], s1[0]), d(line[line.length - 1], s1[s1.length - 1]))) line.reverse(); }
    while (used.size < segs.length) {
      const end = line[line.length - 1]; let best = null;
      segs.forEach((s, k) => { if (used.has(k)) return; const a = d(end, s.g[0]), b = d(end, s.g[s.g.length - 1]); const m = Math.min(a, b); if (!best || m < best.m) best = { k, m, rev: b < a }; });
      used.add(best.k); const g = segs[best.k].g.slice(); if (best.rev) g.reverse();
      if (best.m > 40) gaps.push({ at: line.length, m: Math.round(best.m), role: segs[best.k].role, to: g[0] });
      line = line.concat(g.slice(best.m < 5 ? 1 : 0));
    }
    let km = 0; for (let i = 1; i < line.length; i++) km += d(line[i - 1], line[i]) / 1000;
    const s = simplify(line, 3);
    out.push({ rel: rid, name: r.tags.name, ways: segs.length, roles: [...new Set(segs.map((x) => x.role))], km: +km.toFixed(2), start: line[0], end: line[line.length - 1], gaps, polyline: enc(s) });
    console.log(rid, r.tags.name, segs.length, 'veje', km.toFixed(1), 'km', 'huller:', JSON.stringify(gaps.map((x) => [x.at, x.m, x.role])));
  }
  fs.writeFileSync(OUT, JSON.stringify(out));
}
