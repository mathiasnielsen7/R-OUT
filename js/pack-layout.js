// R-OUT: pakker tingene, som man gør i virkeligheden. Hver ting lægges ned, til den hviler på det, der ligger under
// (et højdekort over rygsækkens bund, 1 cm felter). Bløde ting kan trykkes sammen eller folde sig ud; hårde beholder deres mål.
// Resultat pr. ting: { zone, c: midtpunkt, d: [bredde, højde, dybde], soft }

// bløde ting: form og foretrukne mål ud fra rumfang V (m3), bredde bw og dybde bd i rygsækken
const cyl = (V, w) => { const q = Math.sqrt(V / w / 0.785); return [w, q, q]; };
export const SOFT = {
  bag: { shape: 'sack', loft: 1.2, dims: (V, bw, bd) => [bw, V / (0.82 * bw * bd), bd] },
  tent: { shape: 'cyl', loft: 1.05, dims: (V, bw) => { const [w, q] = cyl(V, Math.min(0.34, bw)); return [w, q * 1.15, q * 0.87]; } },
  airmat: { shape: 'cyl', dims: (V) => cyl(V, 0.23) },
  pillow: { shape: 'cyl', dims: (V) => cyl(V, 0.13) }, liner: { shape: 'cyl', dims: (V) => cyl(V, 0.14) }, cover: { shape: 'cyl', dims: (V) => cyl(V, 0.11) },
  towel: { shape: 'cyl', dims: (V) => cyl(V, 0.19) },
  spare: { shape: 'box', dims: (V, bw, bd) => [bw * 0.5, V / (0.85 * bw * 0.5 * bd * 0.98), bd * 0.98] },
  camp: { shape: 'box', dims: (V, bw, bd) => [bw * 0.49, V / (0.85 * bw * 0.49 * bd * 0.98), bd * 0.98] },
  fleece: { shape: 'box', loft: 2.4, dims: (V, bw, bd) => [bw * 0.96, V / (0.9 * bw * 0.96 * bd * 0.92), bd * 0.92] },
  puffy: { shape: 'box', loft: 2, dims: (V, bw, bd) => [bw * 0.98, V / (0.9 * bw * bd * 0.95), bd * 0.95] },
  jacket: { shape: 'box', dims: (V, bw) => [Math.min(0.2, bw), 0.05, V / 0.05 / Math.min(0.2, bw)] },
  rainpants: { shape: 'box', dims: (V, bw) => [Math.min(0.17, bw), 0.024, V / 0.024 / Math.min(0.17, bw)] },
  gaiters: { shape: 'box', dims: () => [0.15, 0.035, 0.11] },
  toilet: { shape: 'box', dims: (V) => [0.17, 0.075, V / 0.17 / 0.075] },
  firstaid: { shape: 'box', dims: (V) => [0.15, 0.058, V / 0.15 / 0.058] },
  hat: { shape: 'box', dims: () => [0.12, 0.045, 0.1] },
  bladder: { shape: 'box', dims: (V, bw) => [Math.min(0.18, bw), 0.3, 0.036] }
};
// rækkefølge i midten: teltet nederst, så gryde og brænder, og det tunge (maden) øverst i skulderbladshøjde
const RANK = { bag: 0, spare: 2, camp: 1, tent: 0, airmat: 1, pot: 2, stove: 3, towel: 4, food: 5, fleece: 0, puffy: 1, toilet: 2, lunch: 3, power: 4, filter: 5, jacket: 0, firstaid: 1, hat: 2, map: 3 };
const ROUND = new Set(['pot', 'stove', 'bottle1', 'bottle2']); // står op og er runde
const C = 0.01;

class Bed { // højdekort
  constructor(x0, x1, z0, z1, y0) { Object.assign(this, { x0, x1, z0, z1, nx: Math.max(1, Math.round((x1 - x0) / C)), nz: Math.max(1, Math.round((z1 - z0) / C)), y0 }); this.h = new Float32Array(this.nx * this.nz).fill(y0); }
  // hvor lavt kan tingen ligge med venstre/bageste felt i (i,k)?
  rest(it, i, k, w, h, d) {
    const nw = Math.max(1, Math.round(w / C)), nd = Math.max(1, Math.round(d / C)); let m = -1, sum = 0, n = 0;
    for (let b = 0; b < nd; b++) for (let a = 0; a < nw; a++) {
      const u = Math.abs((a + 0.5) / nw * 2 - 1), v = Math.abs((b + 0.5) / nd * 2 - 1); if (it.round && u * u + v * v > 1) continue;
      const y = this.h[(k + b) * this.nx + i + a] - lift(it, u, v, w, d) * h; if (y > m) m = y; sum += y; n++;
    }
    return it.soft ? m * 0.55 + Math.max(this.y0, sum / n) * 0.45 : m;
  }
  put(it, i, k, y, w, h, d) {
    const nw = Math.max(1, Math.round(w / C)), nd = Math.max(1, Math.round(d / C));
    for (let b = 0; b < nd; b++) for (let a = 0; a < nw; a++) {
      const u = Math.abs((a + 0.5) / nw * 2 - 1), v = Math.abs((b + 0.5) / nd * 2 - 1); if (it.round && u * u + v * v > 1) continue;
      const q = (k + b) * this.nx + i + a, t = y + h * (1 - lift(it, u, v, w, d)); if (t > this.h[q]) this.h[q] = t;
    }
  }
  drop(it, { zw = 0, zt = 0, yawed = true, bal } = {}) {
    let best = null; const W = this.x1 - this.x0, D = this.z1 - this.z0, opts = [[it.w, it.d]]; if (yawed && !it.round && Math.abs(it.w - it.d) > 0.02) opts.push([it.d, it.w]);
    for (const [w0, d0] of opts) {
      if (best && (w0 > W + 0.012 || d0 > D + 0.012)) continue;
      const w = Math.min(w0, W), d = Math.min(d0, D), ni = Math.max(0, this.nx - Math.max(1, Math.round(w / C))), nk = Math.max(0, this.nz - Math.max(1, Math.round(d / C)));
      for (let k = 0; k <= nk; k++) for (let i = 0; i <= ni; i++) {
        const y = this.rest(it, i, k, w, it.h, d), x = this.x0 + (ni ? i / ni : 0.5) * (W - w) + w / 2, z = this.z0 + (nk ? k / nk : 0.5) * (D - d) + d / 2;
        const cost = y + it.h + zw * Math.abs(z - lerp(this.z0 + d / 2, this.z1 - d / 2, zt)) + 0.04 * (W / 2 - w / 2 - Math.abs(x)) + (bal ? Math.max(-1, Math.min(1, bal.m / 200)) * x * 0.22 : 0); // op mod siden, så pladsen bruges
        if (!best || cost < best.cost - 1e-5) best = { cost, i, k, y, x, z, w, d, yaw: w0 !== it.w };
      }
    }
    if (bal) bal.m += best.x * (it.g || 0); // vægten fordeles ligeligt mellem højre og venstre
    if (it.soft && it.shape !== 'cyl' && it.drape) this.drape(it, best); else this.put(it, best.i, best.k, best.y, best.w, it.h, best.d);
    return best;
  }
  // en blød ting lægger sig ned over det, der er under den: undersiden følger en udglattet udgave af underlaget
  drape(it, b) {
    const nw = Math.max(1, Math.round(b.w / C)), nd = Math.max(1, Math.round(b.d / C)), at = (i, k) => this.h[(b.k + Math.min(nd - 1, Math.max(0, k))) * this.nx + b.i + Math.min(nw - 1, Math.max(0, i))]; let s = new Float32Array(nw * nd), m = -1;
    for (let k = 0; k < nd; k++) for (let i = 0; i < nw; i++) { const y = at(i, k); s[k * nw + i] = y; if (y > m) m = y; }
    const low = s.map((y) => Math.max(y, m - 0.095)); s = low.slice();
    for (let pass = 0; pass < 9; pass++) { const o = s.slice(), g = (i, k) => o[Math.min(nd - 1, Math.max(0, k)) * nw + Math.min(nw - 1, Math.max(0, i))]; for (let k = 0; k < nd; k++) for (let i = 0; i < nw; i++) { let a = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) a += g(i + r, k + q); s[k * nw + i] = Math.max(a / 9, low[k * nw + i] - 0.012); } }
    let sum = 0; for (const y of s) sum += y; b.y = sum / s.length; b.sag = { nw, nd, y: s.map((y) => y - b.y) };
    for (let k = 0; k < nd; k++) for (let i = 0; i < nw; i++) { const u = Math.abs((i + 0.5) / nw * 2 - 1), v = Math.abs((k + 0.5) / nd * 2 - 1), q = (b.k + k) * this.nx + b.i + i, t = s[k * nw + i] + it.h * (1 - lift(it, u, v)); if (t > this.h[q]) this.h[q] = t; }
  }
  top() { let m = this.y0; for (const v of this.h) if (v > m) m = v; return m; }
}
const lerp = (a, b, t) => a + (b - a) * t;
const lift = (it, u, v, w, d) => { // hvor meget undersiden (og oversiden) runder af, som brøkdel af højden
  if (it.shape === 'cyl') { const t = w >= d ? v : u; return 0.5 * (1 - Math.sqrt(Math.max(0, 1 - t * t))); }
  if (it.shape === 'sack') return 0.5 * (1 - Math.pow(Math.max(0, 1 - Math.pow(v, 2.8)), 1 / 2.8));
  return it.soft ? 0.18 * Math.pow(Math.max(u, v), 5) : 0;
};

// P: rygsækken · byZone: { zone: [ting] } · size(id): hårde tings rigtige mål [b,h,d]
export function layout(P, byZone, size) {
  const { W, H, D } = P, pos = {}, bw = W - 0.036, z0 = 0.016, z1 = D - 0.004;
  const item = (it, k = 1) => {
    const s = SOFT[it.id];
    if (s) { const [w, h, d] = s.dims(it.L / 1000, bw, z1 - z0); return { it, id: it.id, w, h: h * Math.min(k, s.loft || 1.45), d, soft: true, shape: s.shape }; }
    const [w, h, d] = size(it); return { it, id: it.id, w, h, d, soft: false, shape: 'box', round: ROUND.has(it.id) };
  };
  const rk = (it) => (it.id === 'food' && D < 0.24 ? 1.5 : RANK[it.id] ?? 9); // i en flad rygsæk ligger maden fladt på teltet, og gryden ovenpå
  const rank = (a, b) => rk(a) - rk(b) || b.L - a.L;
  const save = (z, o, r) => { pos[o.id] = { zone: z, c: [r.x, r.y + o.h / 2, r.z], d: [r.w, o.h, r.d], soft: o.soft, round: o.round, sag: r.sag }; };

  // ---- hovedrummet: samme stak for bund, midte og top ----
  const start = (byZone.side || []).length % 2 ? -(W / 2 + 0.043) * Math.min(...byZone.side.map((it) => it.g)) : 0, bal = { m: start };
  const main = ['bottom', 'core', 'mid', 'top'], sleeve = byZone.sleeve || [];
  const back = sleeve.length ? 0.036 : 0, run = (k, keep) => {
    const bed = new Bed(-bw / 2, bw / 2, z0 + back, z1, 0.014); bal.m = start;
    for (const z of main) for (const it of [...(byZone[z] || [])].sort(rank)) {
      const o = item(it, k); o.drape = true; o.g = it.g; o.d = Math.min(o.d, z1 - z0 - back);
      const r = bed.drop(o, z === 'core' ? { zw: it.id === 'food' ? 1 : it.id === 'pot' || it.id === 'stove' ? 0.15 : 0.5, zt: 0, bal } : z === 'mid' ? { zw: 0.25, zt: 1, bal } : { zw: 0.05, zt: 0.5, bal }); if (keep) save(z, o, r);
    }
    return bed.top();
  };
  const full = H * (P.toppocket ? 0.93 : 0.95), n = main.reduce((a, z) => a + (byZone[z] || []).length, 0);
  if (n) {
    let lo = 0.72, hi = 1.55, k; // hvor meget skal de bløde ting fylde, for at rygsækken er pakket helt ud?
    if (run(hi) <= full) k = hi; else if (run(lo) >= full) k = lo; else { for (let i = 0; i < 6; i++) { k = (lo + hi) / 2; if (run(k) > full) hi = k; else lo = k; } k = lo; }
    const top = run(k, true), s = Math.min(1, (full - 0.014) / (top - 0.014));
    if (s < 1) for (const z of main) for (const it of byZone[z] || []) { const p = pos[it.id]; p.c[1] = 0.014 + (p.c[1] - 0.014) * s; p.d[1] *= s; if (p.sag) p.sag.y = p.sag.y.map((y) => y * s); } // for meget: presses sammen
  }
  sleeve.forEach((it) => { const o = item(it); pos[it.id] = { zone: 'sleeve', c: [0, H * 0.45 + o.h / 2, 0.014 + Math.min(0.036, o.d) / 2], d: [o.w, o.h, Math.min(0.036, o.d)], soft: o.soft }; });

  // ---- låget: et fladt rum, hvor tingene ligger side om side ----
  if (byZone.lid && P.lid) {
    const y0 = H + 0.022, bed = new Bed(-W * 0.43, W * 0.43, 0.0, D + 0.02, y0), ids = [];
    for (const it of [...byZone.lid].sort((a, b) => b.L - a.L)) { const o = item(it); o.drape = true; o.g = it.g; save('lid', o, bed.drop(o, { zw: 0.02, zt: 0, bal })); ids.push(it.id); }
    const s = Math.min(1, 0.082 / (bed.top() - y0)); for (const id of ids) { const p = pos[id]; p.c[1] = y0 + (p.c[1] - y0) * s; p.d[1] *= s; }
  }
  // ---- flade lommer på fronten: tingene står på højkant ----
  const upright = (z, x, y0, zc, dep, hmax) => {
    const its = byZone[z]; if (!its) return; const beds = [new Bed(-x, x, 0, C, y0), new Bed(-x, x, 0, C, y0)], ids = [];
    for (const it of [...its].sort((a, b) => b.L - a.L)) {
      const o = item(it), t = it.id === 'trowel' ? 2 : o.h <= o.d && o.h <= o.w ? 1 : o.d <= o.w ? 2 : 0; // den tynde led vender ud mod lommen
      const [a, b, c] = t === 1 ? [o.w, o.d, o.h] : t === 2 ? [o.w, o.h, o.d] : [o.d, o.h, o.w], q = { id: o.id, soft: false, shape: 'box', w: a, h: b, d: C }, bk = o.soft && its.length > 1 ? 1 : 0, r = beds[bk].drop(q, { yawed: false }); // fladt tøj bagest, småting foran
      pos[o.id] = { zone: z, c: [r.x, r.y + b / 2, zc + (its.length > 1 ? (bk ? -dep * 0.32 : dep * 0.26) : 0)], d: [Math.min(a, 2 * x), b, Math.min(c, its.length > 1 ? dep * (bk ? 0.36 : 0.62) : dep)], soft: o.soft, up: t }; ids.push(o.id);
    }
    const s = Math.min(1, hmax / (Math.max(beds[0].top(), beds[1].top()) - y0)); for (const id of ids) { const p = pos[id]; p.c[1] = y0 + (p.c[1] - y0) * s; p.d[1] *= s; }
  };
  upright('front', W * 0.27, H * 0.17, D + 0.032, 0.042, H * (P.lid ? 0.56 : 0.6));
  if (P.toppocket) upright('lid', W * 0.28, H * 0.69, D + 0.026, 0.03, H * 0.2);

  // ---- sidelommer: flasker står op, én i hver side ----
  (byZone.side || []).sort((a, b) => b.g - a.g).forEach((it, i, all) => {
    const o = item(it), k = i % 2 ? 1 : -1, below = all.filter((_, j) => j < i && j % 2 === i % 2).reduce((a, q) => a + pos[q.id].d[1], 0), d = [Math.min(o.w, 0.088), o.h, Math.min(o.d, D * 0.8)];
    pos[it.id] = { zone: 'side', c: [k * (W / 2 + 0.043), 0.032 + below + d[1] / 2, D * (D < 0.24 ? 0.56 : 0.46)], d, soft: o.soft };
  });
  // ---- udvendigt: underlaget (eller teltet) i remmene under bunden, resten oven på ----
  let under = 0;
  [...(byZone.outside || [])].sort((a, b) => (b.id === 'mat') - (a.id === 'mat') || b.L - a.L).forEach((it) => {
    const o = item(it); if (it.id === 'bag') { o.d = 0.2; o.h = it.L / 1000 / (0.82 * o.w * o.d); }
    if (!under) { under = it.id === 'mat' ? 0.15 : Math.min(0.15, Math.max(o.h, 0.05)); pos[it.id] = { zone: 'outside', c: [0, -0.01 - under / 2, D / 2], d: it.id === 'mat' ? [0.55, 0.15, 0.15] : [o.w, Math.min(o.h, 0.15), Math.min(o.d, 0.17)], soft: o.soft }; } else {
      pos._top = pos._top || H + (P.lid ? 0.106 : P.toppocket ? 0.006 : 0.034); pos[it.id] = { zone: 'outside', c: [0, pos._top + o.h / 2, D * 0.5], d: [o.w, o.h, o.d], soft: o.soft, tie: true }; pos._top += o.h;
    }
  });
  delete pos._top; return { pos, under };
}
