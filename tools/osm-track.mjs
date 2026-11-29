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
