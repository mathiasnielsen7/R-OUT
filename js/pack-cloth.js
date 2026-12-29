// R-OUT: værktøj til stof i 3D (bruges af rygsækkene i pack-bags.js og tingene i pack-items.js).
// Fladen beskrives i "stof-koordinater": s = meter rundt om rygsækken (0 = midt på fronten, + mod højre),
// h = meter op ad stoffet. Remme, sømme, lommer og spænder lægges på samme flade, så intet svæver.
import * as THREE from './vendor/three.module.min.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const { PI, sin, cos, abs, exp, min, max, sqrt } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y) { // blød støj 0..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
// bløde læg med smalle dale, som stof der er strammet
const ridge = (x, y) => { const n = abs(2 * noise(x, y) - 1); return 1 - n * n * (3 - 2 * n); };
// lange, skrå trækfolder i to retninger, der afløser hinanden hen over stoffet
export const crease = (x, y) => { const m = ss(0.35, 0.65, noise(x * 0.35 + 31, y * 0.3 + 5)), w = noise(x * 0.5, y * 0.5 + 60) * 1.2, a = ridge((x + y) * 0.22, (y - x * 0.8) * 0.75 + w), b = ridge((x - y) * 0.22 + 40, (y + x * 0.8) * 0.75 + w); return lerp(a, b, m); };

// ---------- teksturer ----------
const cache = new Map();
function tex(key, n, px, srgb) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = px(x, y), k = (y * n + x) * 4; im.data[k] = p[0]; im.data[k + 1] = p[1]; im.data[k + 2] = p[2]; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t); return t;
}
const normalFrom = (key, n, H, k) => tex(key, n, (x, y) => {
  const dx = (H((x + 1) % n, y) - H((x + n - 1) % n, y)) * k, dy = (H(x, (y + 1) % n) - H(x, (y + n - 1) % n)) * k, l = 127 / Math.hypot(dx, dy, 1);
  return [128 - dx * l, 128 + dy * l, 128 + l];
});
const N = 256, T = N / 32; // 32 tråde pr. flise
const weaveH = (x, y) => { // lærredsvævning med ripstop-tråd for hver 16. tråd
  const i = Math.floor(x / T), j = Math.floor(y / T), u = (x % T) / T, v = (y % T) / T, over = (i + j) % 2, rib = i % 16 === 0 || j % 16 === 0 ? 0.55 : 0;
  return (over ? sin(PI * u) * (0.65 + 0.35 * sin(PI * v)) : sin(PI * v) * (0.65 + 0.35 * sin(PI * u))) + rib + hash(i * 3 + over, j * 5) * 0.2;
};
export const weaveN = () => normalFrom('weaveN', N, weaveH, 0.55);
export const weaveC = () => tex('weaveC', N, (x, y) => { const v = 196 + weaveH(x, y) * 34; return [v, v, v]; }, true);
const knitH = (x, y) => { const u = (x % 16) / 16, v = (y % 16) / 16, a = abs(u - 0.5) * 2; return sin(PI * ((v + a * 0.5) % 1)) * (0.5 + 0.5 * sin(PI * ((u * 2) % 1))); };
export const knitN = () => normalFrom('knitN', N, knitH, 0.8);
export const knitC = () => tex('knitC', N, (x, y) => { const v = 168 + knitH(x, y) * 70; return [v, v, v]; }, true);
const airH = (x, y) => { const u = (x % 32) / 32 - 0.5, v = ((y + (Math.floor(x / 32) % 2) * 16) % 32) / 32 - 0.5; return clamp((sqrt(u * u + v * v) - 0.2) * 5); };
export const airN = () => normalFrom('airN', N, airH, 1.4);
export const airC = () => tex('airC', N, (x, y) => { const v = 110 + airH(x, y) * 110; return [v, v, v]; }, true);
const webH = (x, y) => { const k = (x + (Math.floor(y / 32) % 2 ? y : 256 - y)) % 16; return sin(PI * k / 16) * (y < 20 || y > 236 ? 1.5 : 1); };
export const webN = () => normalFrom('webN', N, webH, 0.7);
export const webC = () => tex('webC', N, (x, y) => { const v = (y > 22 && y < 32) || (y > 224 && y < 234) ? 235 : 165 + webH(x, y) * 45; return [v, v, v]; }, true);
const zipH = (x, y) => { const m = y / N; if (m < 0.34 || m > 0.66) return 0.25; const t = (x % 32) / 32; return (m < 0.5 ? t < 0.5 : t >= 0.5) ? 1 : 0.1; };
export const zipN = () => normalFrom('zipN', N, zipH, 1.5);
export const zipC = () => tex('zipC', N, (x, y) => { const v = y / N > 0.34 && y / N < 0.66 ? 60 + zipH(x, y) * 95 : 34; return [v, v, v + 3]; }, true);
export function textTex(text, color, bg) {
  const k = `t|${text}|${color}|${bg}`; if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = color; g.globalAlpha = 0.45; g.setLineDash([12, 8]); g.lineWidth = 4; g.strokeRect(12, 12, 488, 136); g.globalAlpha = 1; }
  g.fillStyle = color; g.font = 'bold 104px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 84, 450);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(k, t); return t;
}

// ---------- fladen ----------
// afrundet rektangel (halve mål a,b, hjørneradius r), rullet op i højden h med afrundet bund (rb) og top (rt)
export class Cloth {
  constructor({ a, b, r, height, rb, rt, field, shape, at = [0, 0, 0] }) {
    Object.assign(this, { a, b, r, height, rb, rt, field, shape, at, A: a - r, B: b - r, C: PI * r / 2 });
    this.half = 2 * (this.A + this.B + this.C); this.len = height - rb - rt + (rb + rt) * PI / 2;
    this.side = this.A + this.C; // her begynder den flade side
  }
  h(y) { return y - this.rb + this.rb * PI / 2; } // højde i meter -> stofhøjde (på det lige stykke)
  p(s, h, off = 0, raw = false) {
    const { a, b, r, A, B, C, rb, rt } = this, sg = s < 0 ? -1 : 1, t = abs(s); let x, z, nx, nz, q;
    if (t < A) { x = t; z = b; nx = 0; nz = 1; }
    else if (t < A + C) { q = (t - A) / r; nx = sin(q); nz = cos(q); x = A + r * nx; z = B + r * nz; }
    else if (t < A + C + 2 * B) { x = a; z = B - (t - A - C); nx = 1; nz = 0; }
    else if (t < A + 2 * C + 2 * B) { q = (t - A - C - 2 * B) / r; nx = cos(q); nz = -sin(q); x = A + r * nx; z = -B + r * nz; }
    else { x = A - (t - A - 2 * C - 2 * B); z = -b; nx = 0; nz = -1; }
    const Lb = rb * PI / 2, Lt = this.len - rt * PI / 2; let inset = 0, y, k = 1, ny = 0;
    if (h < Lb) { const f = h / rb; inset = rb * (1 - sin(f)); y = rb * (1 - cos(f)); k = sin(f); ny = -cos(f); }
    else if (h > Lt) { const f = (h - Lt) / rt; inset = rt * (1 - cos(f)); y = this.height - rt + rt * sin(f); k = cos(f); ny = sin(f); }
    else y = rb + h - Lb;
    const d = off + (raw || !this.field ? 0 : this.field(s, h)), m = d * k - inset;
    const P = V3(sg * (x + nx * m), y + ny * d, z + nz * m + b);
    if (this.shape) this.shape(P);
    P.x += this.at[0]; P.y += this.at[1]; P.z += this.at[2]; return P;
  }
  frame(s, h, off = 0) { // punkt + udadvendt normal (udglattet, så remme ligger roligt)
    const e = 0.008, a = this.p(s + e, h, off).sub(this.p(s - e, h, off)), b = this.p(s, h + e, off).sub(this.p(s, h - e, off));
    return { p: this.p(s, h, off), n: a.cross(b).normalize() };
  }
  // gitter over et område; lo/hi kan være funktioner af s; off(u,v,s,h) løfter stoffet (lommer)
  patch(s0, s1, lo, hi, nu, nv, { off, ao, tile = 0.032, unit = false } = {}) {
    const f = (g, s) => (typeof g === 'function' ? g(s) : g), U = nu + 3, P = [], D = [];
    for (let j = -1; j <= nv + 1; j++) for (let i = -1; i <= nu + 1; i++) {
      const u = i / nu, v = j / nv, s = lerp(s0, s1, u), h = lerp(f(lo, s), f(hi, s), v), o = off ? off(clamp(u), clamp(v), s, h) : 0;
      P.push(this.p(s, h, o)); D.push((this.field ? this.field(s, h) : 0) + o);
    }
    const pos = [], nor = [], uv = [], col = [], idx = [], at = (i, j) => (j + 1) * U + i + 1, du = V3(), dv = V3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, s = lerp(s0, s1, u), h = lerp(f(lo, s), f(hi, s), v), q = P[at(i, j)];
      du.subVectors(P[at(i + 1, j)], P[at(i - 1, j)]); dv.subVectors(P[at(i, j + 1)], P[at(i, j - 1)]); du.cross(dv).normalize();
      pos.push(q.x, q.y, q.z); nor.push(du.x, du.y, du.z); uv.push(unit ? u : s / tile, unit ? v : h / tile);
      // skygge i folder: punktet i forhold til stoffet omkring
      let m = 0, c = 0; for (const [x, y] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const ii = i + x, jj = j + y; if (ii >= 0 && ii <= nu && jj >= 0 && jj <= nv) { m += D[at(ii, jj)]; c++; } }
      let w = clamp(1 + (D[at(i, j)] - (c ? m / c : D[at(i, j)])) * 130, 0.45, 1.1) * (0.95 + 0.1 * noise(s * 17 + 3, h * 13)); if (ao) w *= ao(s, h, u, v);
      col.push(w, w, w);
      if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    }
    return geom(pos, nor, uv, idx, col);
  }
  // låg på rullen (top eller bund)
  cap(top, nu, nr, { dome = 0, bump, tile = 0.032 } = {}) {
    const h = top ? this.len : 0, c = this.p(0, h).add(this.p(this.half, h)).multiplyScalar(0.5), pos = [], uv = [], idx = [], col = []; c.x = this.at[0];
    const f0 = this.p(0, h), f1 = this.p(this.half, h), flat = (z) => lerp(f0.y, f1.y, (z - f0.z) / (f1.z - f0.z)); // kantens buler dør ud ind mod midten
    for (let j = 0; j <= nr; j++) for (let i = 0; i <= nu; i++) {
      const e = this.p(lerp(-this.half, this.half, i / nu), h), r = 1 - j / nr, x = lerp(c.x, e.x, r), z = lerp(c.z, e.z, r);
      pos.push(x, flat(z) + (e.y - flat(e.z)) * r ** 8 + (dome * (1 - r * r) + (bump ? bump(x, z) * (1 - r ** 6) : 0)) * (top ? 1 : -1), z); uv.push(x / tile, -z / tile);
      const w = 0.96 + 0.08 * noise(x * 20, z * 20); col.push(w, w, w);
      if (i < nu && j < nr) { const k = j * (nu + 1) + i, q = [k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1]; idx.push(...(top ? q : q.reverse())); }
    }
    const g = geom(pos, null, uv, idx, col); return g;
  }
}
export function geom(pos, nor, uv, idx, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g;
}

// ---------- remme og polstring: et tværsnit ført langs en række {p,n} ----------
export function resample(fr, n) {
  const c = new THREE.CatmullRomCurve3(fr.map((f) => f.p), false, 'centripetal'), L = c.getLengths(200), tot = L[200], cum = [0];
  for (let i = 1; i < fr.length; i++) cum.push(cum[i - 1] + fr[i].p.distanceTo(fr[i - 1].p));
  const out = [], end = cum[cum.length - 1];
  for (let i = 0, k = 0; i <= n; i++) {
    const u = i / n, d = u * end; while (k < fr.length - 2 && cum[k + 1] < d) k++;
    out.push({ p: c.getPointAt(u), t: c.getTangentAt(u), n: fr[k].n.clone().lerp(fr[k + 1].n, clamp((d - cum[k]) / (cum[k + 1] - cum[k] || 1))).normalize(), u, d: u * tot });
  }
  return out;
}
export function sweep(fr, w, t, { n = 48, pow = 0.3, k = 14, caps = false } = {}) { // w,t: tal eller funktion af u
  const R = resample(fr, n), pos = [], uv = [], idx = [], f = (g, u) => (typeof g === 'function' ? g(u) : g), sp = (x) => Math.sign(x) * Math.pow(abs(x), pow), W = V3(), M = V3();
  R.forEach((q) => {
    W.crossVectors(q.t, q.n).normalize(); M.crossVectors(W, q.t).normalize(); let e = 1; if (caps) e = sqrt(clamp(min(q.d, R[n].d - q.d) / 0.012, 0.02, 1));
    for (let i = 0; i <= k; i++) { const a = i / k * PI * 2, x = sp(cos(a)) * f(w, q.u) / 2 * e, y = sin(a) * f(t, q.u) / 2 * e; pos.push(q.p.x + W.x * x + M.x * y, q.p.y + W.y * x + M.y * y, q.p.z + W.z * x + M.z * y); uv.push(q.d / 0.024, 0.5 + sp(cos(a)) * 0.5); }
  });
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; idx.push(a, a + k + 2, a + 1, a, a + k + 1, a + k + 2); }
  const g = geom(pos, null, uv, idx); // sy sømmen i normalerne sammen
  const no = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (k + 1), b = a + k; const v = V3(no.getX(a) + no.getX(b), no.getY(a) + no.getY(b), no.getZ(a) + no.getZ(b)).normalize(); no.setXYZ(a, v.x, v.y, v.z); no.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
export function plate(w, h, d, r, holes = []) { // plastdel med huller
  const rr = (P, x, y, a, b, q) => { P.moveTo(x - a / 2 + q, y - b / 2); P.lineTo(x + a / 2 - q, y - b / 2); P.quadraticCurveTo(x + a / 2, y - b / 2, x + a / 2, y - b / 2 + q); P.lineTo(x + a / 2, y + b / 2 - q); P.quadraticCurveTo(x + a / 2, y + b / 2, x + a / 2 - q, y + b / 2); P.lineTo(x - a / 2 + q, y + b / 2); P.quadraticCurveTo(x - a / 2, y + b / 2, x - a / 2, y + b / 2 - q); P.lineTo(x - a / 2, y - b / 2 + q); P.quadraticCurveTo(x - a / 2, y - b / 2, x - a / 2 + q, y - b / 2); return P; };
  const e = min(0.0014, d / 3), S = rr(new THREE.Shape(), 0, 0, w - 2 * e, h - 2 * e, r); for (const [x, y, a, b] of holes) S.holes.push(rr(new THREE.Path(), x, y, a + 2 * e, b + 2 * e, 0.001));
  const g = new THREE.ExtrudeGeometry(S, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -d / 2 + e); return g;
}


// fri flade P(u,v): u rundt (lukket), v på langs. fn returnerer {p, d}, hvor d er buler/folder (bruges til skygge)
export function blob(fn, nu, nv, { tileU = 1, tileV = 1, unit = false } = {}) {
  const pos = [], uv = [], idx = [], col = [], D = [], U = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i === nu ? 0 : i / nu, j / nv); pos.push(q.p.x, q.p.y, q.p.z); D.push(q.d || 0); uv.push(unit ? i / nu : i / nu * tileU, unit ? j / nv : j / nv * tileV); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    let m = 0, c = 0; for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const jj = j + y; if (jj >= 0 && jj <= nv) { m += D[jj * U + ((i + x + nu) % nu)]; c++; } }
    const w = clamp(1 + (D[j * U + i] - m / c) * 170, 0.5, 1.1); col.push(w, w, w);
    if (i < nu && j < nv) { const a = j * U + i; idx.push(a, a + U + 1, a + 1, a, a + U, a + U + 1); }
  }
  const g = geom(pos, null, uv, idx, col), n = g.attributes.normal, v = V3();
  for (let j = 0; j <= nv; j++) { const a = j * U, b = a + nu; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
