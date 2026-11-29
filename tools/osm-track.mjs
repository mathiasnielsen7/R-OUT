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
if ((process.env.MODE || 'list') === 'list') {
  const j = await q(`[out:json][timeout:120];rel["name"~"${NAME}",i];out tags bb;rel(r)["name"~"${NAME}",i];out tags bb;`);
  const rows = j.elements.map((e) => ({ id: e.id, tags: e.tags, bounds: e.bounds }));
  // medlemmer (antal veje og underrelationer)
  const ids = rows.map((r) => r.id).join(',');
  const m = await q(`[out:json][timeout:120];rel(id:${ids});out body;`);
  for (const e of m.elements) { const r = rows.find((x) => x.id === e.id); r.ways = e.members.filter((x) => x.type === 'way').length; r.rels = e.members.filter((x) => x.type === 'relation').map((x) => x.ref); }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1)); console.log(JSON.stringify(rows.map((r) => [r.id, r.tags.name, r.tags.route, r.tags.type, r.ways, r.rels, r.tags.distance]), null, 0));
} else {
  const rels = process.env.RELS.split(',').map(Number);
  const j = await q(`[out:json][timeout:300];rel(id:${rels.join(',')});(._;>>;);out geom;`);
  const relById = new Map(j.elements.filter((e) => e.type === 'relation').map((e) => [e.id, e]));
  const wayById = new Map(j.elements.filter((e) => e.type === 'way').map((e) => [e.id, e]));
  // vejene i relationernes rækkefølge (underrelationer foldes ud)
  const seq = [];
  const walk = (id) => { const r = relById.get(id); if (!r) return; for (const m of r.members) { if (m.type === 'way' && wayById.has(m.ref) && !['alternative', 'excursion', 'approach', 'connection'].includes(m.role)) seq.push(m.ref); else if (m.type === 'relation') walk(m.ref); } };
  rels.forEach(walk);
  const d = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
  const used = new Set(), parts = [];
  let line = [];
  for (const id of seq) {
    if (used.has(id)) continue; used.add(id);
    let g = wayById.get(id).geometry.map((p) => [p.lat, p.lon]);
    if (!line.length) { line = g; continue; }
    const end = line[line.length - 1], start = line[0];
    const opts = [[d(end, g[0]), 'a'], [d(end, g[g.length - 1]), 'b'], [d(start, g[0]), 'c'], [d(start, g[g.length - 1]), 'e']].sort((x, y) => x[0] - y[0]);
    const [gap, k] = opts[0];
    if (line.length < 3 && (k === 'c' || k === 'e')) line.reverse();
    if (k === 'b' || k === 'e') g = g.reverse();
    if ((k === 'a' || k === 'b' || line.length < 3)) { if (gap > 60) parts.push({ at: line.length, gap: Math.round(gap) }); line = line.concat(g.slice(gap < 5 ? 1 : 0)); }
    else { if (gap > 60) parts.push({ at: 0, gap: Math.round(gap) }); line = g.concat(line); }
  }
  // forenkling (~3 m) og polyline
  function simplify(pts, tol) { if (pts.length < 3) return pts; let dmax = 0, idx = 0; const a = pts[0], b = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i]; const x0 = (p[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y0 = (p[0] - a[0]) * 111320, x1 = (b[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180), y1 = (b[0] - a[0]) * 111320; const L = Math.hypot(x1, y1) || 1; const dd = Math.abs(x1 * y0 - y1 * x0) / L; if (dd > dmax) { dmax = dd; idx = i; } }
    return dmax > tol ? simplify(pts.slice(0, idx + 1), tol).slice(0, -1).concat(simplify(pts.slice(idx), tol)) : [a, b]; }
  const s = simplify(line, 3);
  function enc(pts) { let o = '', pl = 0, pn = 0; const e = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let r = ''; while (v >= 0x20) { r += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
    for (const [la, lo] of pts) { const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); o += e(a - pl) + e(b - pn); pl = a; pn = b; } return o; }
  let km = 0; for (let i = 1; i < line.length; i++) km += d(line[i - 1], line[i]) / 1000;
  const res = { rels, ways: seq.length, points: s.length, km: +km.toFixed(1), start: line[0], end: line[line.length - 1], gaps: parts, polyline: enc(s) };
  fs.writeFileSync(OUT, JSON.stringify(res)); console.log(JSON.stringify({ ...res, polyline: res.polyline.length + ' tegn' }));
}
