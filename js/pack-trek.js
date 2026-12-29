// R-OUT: trekkingrygsækken – syet stof bygget over én fælles flade.
// Fladen beskrives i "stof-koordinater": s = meter rundt om rygsækken (0 = midt på fronten, + mod højre),
// h = meter op ad stoffet. Remme, sømme, lommer og spænder lægges på samme flade, så intet svæver.
import * as THREE from './vendor/three.module.min.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const { PI, sin, cos, abs, exp, min, max, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function noise(x, y) { // blød støj 0..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
// bløde læg med smalle dale, som stof der er strammet
const ridge = (x, y) => { const n = abs(2 * noise(x, y) - 1); return 1 - n * n * (3 - 2 * n); };
// lange, skrå trækfolder i to retninger, der afløser hinanden hen over stoffet
const crease = (x, y) => { const m = ss(0.35, 0.65, noise(x * 0.35 + 31, y * 0.3 + 5)), w = noise(x * 0.5, y * 0.5 + 60) * 1.2, a = ridge((x + y) * 0.22, (y - x * 0.8) * 0.75 + w), b = ridge((x - y) * 0.22 + 40, (y + x * 0.8) * 0.75 + w); return lerp(a, b, m); };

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
const weaveN = () => normalFrom('weaveN', N, weaveH, 0.55);
const weaveC = () => tex('weaveC', N, (x, y) => { const v = 196 + weaveH(x, y) * 34; return [v, v, v]; }, true);
const knitH = (x, y) => { const u = (x % 16) / 16, v = (y % 16) / 16, a = abs(u - 0.5) * 2; return sin(PI * ((v + a * 0.5) % 1)) * (0.5 + 0.5 * sin(PI * ((u * 2) % 1))); };
const knitN = () => normalFrom('knitN', N, knitH, 0.8);
const knitC = () => tex('knitC', N, (x, y) => { const v = 168 + knitH(x, y) * 70; return [v, v, v]; }, true);
const airH = (x, y) => { const u = (x % 32) / 32 - 0.5, v = ((y + (Math.floor(x / 32) % 2) * 16) % 32) / 32 - 0.5; return clamp((sqrt(u * u + v * v) - 0.2) * 5); };
const airN = () => normalFrom('airN', N, airH, 1.4);
const airC = () => tex('airC', N, (x, y) => { const v = 110 + airH(x, y) * 110; return [v, v, v]; }, true);
const webH = (x, y) => { const k = (x + (Math.floor(y / 32) % 2 ? y : 256 - y)) % 16; return sin(PI * k / 16) * (y < 20 || y > 236 ? 1.5 : 1); };
const webN = () => normalFrom('webN', N, webH, 0.7);
const webC = () => tex('webC', N, (x, y) => { const v = (y > 22 && y < 32) || (y > 224 && y < 234) ? 235 : 165 + webH(x, y) * 45; return [v, v, v]; }, true);
const zipH = (x, y) => { const m = y / N; if (m < 0.34 || m > 0.66) return 0.25; const t = (x % 32) / 32; return (m < 0.5 ? t < 0.5 : t >= 0.5) ? 1 : 0.1; };
const zipN = () => normalFrom('zipN', N, zipH, 1.5);
const zipC = () => tex('zipC', N, (x, y) => { const v = y / N > 0.34 && y / N < 0.66 ? 60 + zipH(x, y) * 95 : 34; return [v, v, v + 3]; }, true);
function textTex(text, color, bg) {
  const k = `t|${text}|${color}|${bg}`; if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = color; g.globalAlpha = 0.45; g.setLineDash([12, 8]); g.lineWidth = 4; g.strokeRect(12, 12, 488, 136); g.globalAlpha = 1; }
  g.fillStyle = color; g.font = 'bold 104px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 84, 450);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(k, t); return t;
}

// ---------- fladen ----------
// afrundet rektangel (halve mål a,b, hjørneradius r), rullet op i højden h med afrundet bund (rb) og top (rt)
class Cloth {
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
function geom(pos, nor, uv, idx, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g;
}

// ---------- remme og polstring: et tværsnit ført langs en række {p,n} ----------
function resample(fr, n) {
  const c = new THREE.CatmullRomCurve3(fr.map((f) => f.p), false, 'centripetal'), L = c.getLengths(200), tot = L[200], cum = [0];
  for (let i = 1; i < fr.length; i++) cum.push(cum[i - 1] + fr[i].p.distanceTo(fr[i - 1].p));
  const out = [], end = cum[cum.length - 1];
  for (let i = 0, k = 0; i <= n; i++) {
    const u = i / n, d = u * end; while (k < fr.length - 2 && cum[k + 1] < d) k++;
    out.push({ p: c.getPointAt(u), t: c.getTangentAt(u), n: fr[k].n.clone().lerp(fr[k + 1].n, clamp((d - cum[k]) / (cum[k + 1] - cum[k] || 1))).normalize(), u, d: u * tot });
  }
  return out;
}
function sweep(fr, w, t, { n = 48, pow = 0.3, k = 14, caps = false } = {}) { // w,t: tal eller funktion af u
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
function plate(w, h, d, r, holes = []) { // plastdel med huller
  const rr = (P, x, y, a, b, q) => { P.moveTo(x - a / 2 + q, y - b / 2); P.lineTo(x + a / 2 - q, y - b / 2); P.quadraticCurveTo(x + a / 2, y - b / 2, x + a / 2, y - b / 2 + q); P.lineTo(x + a / 2, y + b / 2 - q); P.quadraticCurveTo(x + a / 2, y + b / 2, x + a / 2 - q, y + b / 2); P.lineTo(x - a / 2 + q, y + b / 2); P.quadraticCurveTo(x - a / 2, y + b / 2, x - a / 2, y + b / 2 - q); P.lineTo(x - a / 2, y - b / 2 + q); P.quadraticCurveTo(x - a / 2, y - b / 2, x - a / 2 + q, y - b / 2); return P; };
  const e = min(0.0014, d / 3), S = rr(new THREE.Shape(), 0, 0, w - 2 * e, h - 2 * e, r); for (const [x, y, a, b] of holes) S.holes.push(rr(new THREE.Path(), x, y, a + 2 * e, b + 2 * e, 0.001));
  const g = new THREE.ExtrudeGeometry(S, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -d / 2 + e); return g;
}

export function makeTrekPack(P) {
  const { W, H, D } = P, g = new THREE.Group(), mats = [];
  const reg = (m, o = 1) => { m.userData.o = o; if (o < 1) m.userData.t = 1; m.transparent = o < 1; mats.push(m); return m; };
  const add = (geo, mat, parent = g) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const main = new THREE.Color(P.color), ORANGE = 0xf0883a;
  const cloth = (c, { map = weaveC(), nm = weaveN(), ns = 0.55, rough = 0.68, sheen = 0.25, vc = true, side = THREE.FrontSide } = {}) => reg(new THREE.MeshPhysicalMaterial({ color: c, map, normalMap: nm, normalScale: new THREE.Vector2(ns, ns), roughness: rough, sheen, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.3), vertexColors: vc, side }));
  const blue = cloth(main.clone().lerp(new THREE.Color(0x3d5468), 0.22)), blue2 = cloth(main.clone().lerp(new THREE.Color(0x141c26), 0.72)), coal = cloth(0x30363c, { rough: 0.8 });
  const stretch = cloth(main.clone().lerp(new THREE.Color(0x343d45), 0.8), { map: knitC(), nm: knitN(), rough: 0.88, sheen: 0.4, side: THREE.DoubleSide });
  const coalP = cloth(0x23282d, { rough: 0.8, vc: false }), air = cloth(0x4a5359, { map: airC(), nm: airN(), ns: 0.9, rough: 0.92, vc: false });
  const web = cloth(0x2a2f34, { map: webC(), nm: webN(), ns: 0.8, rough: 0.8, sheen: 0.15, vc: false }), webO = cloth(ORANGE, { map: webC(), nm: webN(), ns: 0.8, rough: 0.75, vc: false });
  const zipM = reg(new THREE.MeshStandardMaterial({ map: zipC(), normalMap: zipN(), roughness: 0.55 }));
  const plastic = reg(new THREE.MeshPhysicalMaterial({ color: 0x17191c, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 })), metal = reg(new THREE.MeshStandardMaterial({ color: 0xaab0b5, roughness: 0.3, metalness: 0.95 }));
  const orange = reg(new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.6 }));
  const lining = reg(new THREE.MeshStandardMaterial({ color: 0xd9d2bb, roughness: 0.9, side: THREE.BackSide })), divider = reg(new THREE.MeshStandardMaterial({ color: 0xd9d2bb, roughness: 0.9, side: THREE.DoubleSide }));

  // ---- hovedrummet ----
  const R = 0.07, seam = W / 2 - R + 0.062, yLow = H * 0.5, yHigh = H * 0.79, xLid = 0.082, yAnch = H * 0.735; // søm, sideremme, lågremme
  let body; const sideOn = (t) => ss(body.side - 0.05, body.side + 0.01, t) * (1 - ss(body.half - body.side - 0.02, body.half - body.side + 0.05, t));
  const field = (s, h) => {
    const t = abs(s), y = h - 0.055 * (PI / 2 - 1), v = y / H, back = ss(body.half - body.side - 0.03, body.half - body.side + 0.05, t); if (back > 0.99) return 0;
    const so = sideOn(t); let d = 0;
    d += (1 - so) * 0.02 * sin(PI * clamp(v * 0.95 + 0.04)) * (1 - ss(0.05, 0.2, t) * 0.6) + so * 0.013 * sin(PI * clamp(v)); // fyldt rygsæk
    d += (noise(s * 9 + 20, h * 8) - 0.5) * 0.011;                        // buler fra indholdet
    let f = 1; if (y > H * 0.57) f = ss(0.008, 0.024, abs(t - xLid)) * ss(0.006, 0.02, t); for (const yy of [yLow, yHigh]) f = min(f, 1 - so * (1 - ss(0.009, 0.024, abs(y - yy)))); // glat under remmene
    d += (crease(s * 13 + h * 7, h * 21 - s * 5) - 0.5) * 0.0036 * f;         // skrå læg
    d += (crease(s * 30 + 5, h * 34 + 2) - 0.5) * 0.0011 * f;
    for (const yy of [yLow, yHigh]) { const q = y - yy; if (abs(q) < 0.16) { d -= so * 0.009 * exp(-q * q / 0.0011); d += so * 0.0028 * sin(s * 120 + 5 * noise(s * 20, h * 9)) * exp(-abs(q) / 0.035) * ss(0.004, 0.02, abs(q)); } }
    { const dx = t - xLid, dy = y - yAnch, r = Math.hypot(dx, dy); if (r < 0.15) d += 0.004 * cos(Math.atan2(dy, dx) * 6 + 1 + s * 9) * exp(-r / 0.045) * ss(0.006, 0.022, r) * f - 0.004 * exp(-r * r / 0.0007); }
    const q = t - seam; if (abs(q) < 0.05) { d -= 0.0045 * exp(-q * q / 0.00006); d += 0.0014 * sin(h * 260 + 4 * noise(h * 30, 7)) * exp(-q * q / 0.0003); }
    { const w = ss(H * 0.86, H * 0.97, y); if (w) d += w * (0.0045 * sin(s * 95 + 7 * noise(s * 16, 3)) - 0.02); } // samlet krave under låget
    return d * (1 - back);
  };
  body = new Cloth({ a: W / 2, b: D / 2, r: R, height: H * 1.0, rb: 0.055, rt: 0.05, field, shape: (q) => { const v = q.y / H; q.x *= 1.015 - 0.055 * v * v - 0.03 * (1 - ss(0, 0.3, v)); q.z *= 1.01 - 0.03 * v; } });
  const hb = body.h(H * 0.12), top = body.len, back = body.half - body.side - 0.004;
  const aoB = (s, h) => { const y = h - 0.055 * (PI / 2 - 1), q = abs(s) - seam; return (1 - 0.6 * ss(H * 0.8, H * 0.93, y)) * (1 - 0.3 * exp(-q * q / 0.0001)); };
  // buet farveskift: mørk, kraftig bund; blå front; mørkeblå sider
  const cut = (s) => hb + 0.03 * ss(0, 0.2, abs(s)) ;
  const panel = (s0, s1, lo, hi, nu, nv, m) => add(body.patch(s0, s1, lo, hi, nu, nv, { ao: aoB }), m);
  panel(-seam, seam, cut, top, 80, 150, blue);
  for (const k of [-1, 1]) { const a = k * seam, b = k * back; panel(min(a, b), max(a, b), cut, top, 60, 150, blue2); }
  panel(-back, back, 0, cut, 190, 34, coal); add(body.cap(false, 90, 8), coal); add(body.cap(true, 90, 6, { dome: 0.01 }), coal);
  panel(back, body.half, 0, top, 30, 60, coal); panel(-body.half, -back, 0, top, 30, 60, coal);
  add(body.patch(-body.half, body.half, 0, top, 120, 60), lining); add(body.cap(false, 90, 4), lining);
  { const dv = body.patch(-body.half, body.half, body.h(H * 0.29), body.h(H * 0.29) + 0.001, 90, 1), p = dv.attributes.position; dv.dispose(); const S = new THREE.Shape(); for (let i = 0; i <= 90; i++) S[i ? 'lineTo' : 'moveTo'](p.getX(i) * 0.985, p.getZ(i) * 0.985); const f = new THREE.ShapeGeometry(S); f.rotateX(PI / 2); add(f, divider).position.y = H * 0.29; }

  // ---- syede detaljer ----
  const on = (c, pts, off) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.009)); for (let j = i ? 1 : 0; j <= n; j++) o.push(c.frame(lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), off)); } return o; };
  const lineOn = (c, f, n, off) => Array.from({ length: n + 1 }, (_, i) => c.frame(...f(i / n), off));
  const strap = (fr, w = 0.02, m = web, t = 0.0024) => add(sweep(fr, w, t, { n: max(10, fr.length), k: 12, pow: 0.25 }), m);
  const pipe = (fr, r = 0.0026, m = coalP) => add(sweep(fr, r * 2, r * 2, { n: max(12, fr.length), k: 7, pow: 1 }), m);
  const place = (f, t, lift = 0) => { const o = new THREE.Group(), n = f.n.clone(), y = t.clone().addScaledVector(n, -t.dot(n)).normalize(), x = V3().crossVectors(y, n); o.matrixAutoUpdate = true; o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n)); o.position.copy(f.p).addScaledVector(n, lift); g.add(o); return o; };
  const buckle = (f, t, w = 0.02) => { // klikspænde: han- og hundel, med remmens lås
    const o = place(f, t, 0.0065), W1 = w * 1.45;
    add(plate(W1, w * 1.05, 0.0095, 0.0035, [[-W1 * 0.42, 0, w * 0.1, w * 0.5], [W1 * 0.42, 0, w * 0.1, w * 0.5]]), plastic, o).position.y = -w * 0.35;
    add(plate(w * 0.62, w * 0.7, 0.0065, 0.002), plastic, o).position.y = w * 0.35;
    add(plate(W1 * 0.96, w * 0.62, 0.006, 0.0025, [[0, 0, w * 1.02, w * 0.16]]), plastic, o).position.y = w * 0.82;
    add(plate(W1 * 0.96, w * 0.42, 0.006, 0.0025), plastic, o).position.y = -w * 1.05; return o;
  };
  const slider = (f, t, w = 0.02) => { const o = place(f, t, 0.003); add(plate(w * 1.4, w * 1.05, 0.0055, 0.003, [[0, w * 0.24, w * 1.02, w * 0.16], [0, -w * 0.24, w * 1.02, w * 0.16]]), plastic, o); return o; };
  const puller = (f, t) => { const o = place(f, t, 0.003); add(plate(0.0085, 0.011, 0.005, 0.002), metal, o); add(sweep([[0, -0.004], [-0.0035, -0.014], [-0.0025, -0.028], [0, -0.031], [0.0025, -0.028], [0.0035, -0.014], [0, -0.004]].map(([x, y]) => ({ p: V3(x, y, 0.002), n: V3(0, 0, 1) })), 0.0024, 0.0024, { n: 26, k: 6, pow: 1 }), orange, o); return o; };
  const zip = (fr, at = 0.85) => { strap(fr, 0.0135, zipM, 0.002); const i = Math.round((fr.length - 1) * at), a = fr[i], b = fr[max(0, i - 1)]; puller({ p: a.p, n: a.n }, V3(0, 1, 0).addScaledVector(a.p.clone().sub(b.p).normalize(), 0.25)); };
  const label = (c, s0, s1, h0, h1, t, off = 0.0012) => { const m = reg(new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, transparent: true }), 0.999); m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; add(c.patch(s0, s1, h0, h1, 20, 8, { off: () => off, unit: true }), m); };

  for (const k of [-1, 1]) pipe(lineOn(body, (u) => [k * seam, lerp(cut(seam), body.h(H * 0.93), u)], 90, 0.0005)); // kantsnor i sidesømmene
  pipe(lineOn(body, (u) => { const s = lerp(-back, back, u); return [s, cut(s)]; }, 130, 0.0003), 0.0022);
  for (const e of [-0.006, 0.006]) pipe(lineOn(body, (u) => { const s = lerp(-seam, seam, u); return [s, cut(s) + 0.009 + e * 0]; }, 60, e > 0 ? 0.0002 : -0.001), 0.0007, coalP);
  { const h0 = body.h(H * 0.075); zip(lineOn(body, (u) => { const s = lerp(-0.13, 0.13, u); return [s, h0 + 0.012 * ss(0.05, 0.14, abs(s))]; }, 40, 0.001), 0.93); } // soveposerum

  // ---- frontlomme i stræk ----
  const fs = 0.112, fLo = body.h(H * 0.13), fHi = (s) => body.h(H * 0.615) + 0.03 * ss(0.02, fs, abs(s));
  const fOff = (u, v, s, h) => { const e = Math.pow(sin(PI * clamp(u, 0.0001, 0.9999)), 0.42), q = e * sqrt(ss(-0.02, 0.12, v)) * lerp(1, 0.78, ss(0.6, 1, v)); return 0.003 + 0.05 * q + 0.0016 * sin(s * 150 + 4 * noise(s * 25, 5)) * ss(0.86, 1, v) * e + 0.0035 * (noise(s * 16, h * 15 + 40) - 0.5) * q + 0.002 * (crease(s * 16 + h * 10, h * 18) - 0.5) * q; };
  add(body.patch(-fs, fs, fLo, fHi, 70, 80, { off: fOff, ao: (s, h, u, v) => 0.62 + 0.38 * ss(0, 0.16, min(u, 1 - u)) * ss(0, 0.1, v), tile: 0.05 }), stretch);
  const pf = (f, u, v) => { const s = lerp(-fs, fs, u), h = lerp(fLo, fHi(s), v), o = f(u, v, s, h), e = 0.01; const a = body.p(s + e, h, f(clamp(u + e / fs / 2), v, s + e, h)).sub(body.p(s - e, h, f(clamp(u - e / fs / 2), v, s - e, h))), b = body.p(s, h + 0.004, o).sub(body.p(s, h - 0.004, o)); return { p: body.p(s, h, o), n: a.cross(b).normalize() }; };
  strap(Array.from({ length: 49 }, (_, i) => pf(fOff, i / 48, 0.985)), 0.014, coalP, 0.004); // elastisk kant
  for (const u of [0, 1]) pipe(Array.from({ length: 40 }, (_, i) => body.frame(u ? fs : -fs, lerp(fLo, fHi(fs), i / 39), 0.003)), 0.003);
  pipe(Array.from({ length: 40 }, (_, i) => body.frame(lerp(-fs, fs, i / 39), fLo, 0.003)), 0.003);
  { // vævet mærke og en strop midt på lommen
    const m = reg(new THREE.MeshStandardMaterial({ map: textTex('R-OUT', '#f0883a', '#1d2227'), roughness: 0.8 })), s0 = 0.03;
    add(body.patch(-s0, s0, (s) => lerp(fLo, fHi(s), 0.84), (s) => lerp(fLo, fHi(s), 0.84) + 0.02, 16, 6, { off: (u, v, s, h) => fOff((s + fs) / 2 / fs, clamp((h - fLo) / (fHi(s) - fLo)), s, h) + 0.0018, unit: true }), m);
  }

  // ---- sidelommer i stræk med skrå kant ----
  const sA = body.A + body.C * 0.62, sB = body.half - body.side + 0.012, pLo = 0.03, ph = min(0.28, H * 0.5);
  for (const k of [-1, 1]) {
    const T01 = (s) => clamp((abs(s) - sA) / (sB - sA)), pHi = (s) => body.h(lerp(ph * 0.58, ph * 0.9, ss(0, 1, T01(s))));
    const off = (u, v, s, h) => { const w = T01(s), e = Math.pow(sin(PI * clamp(w, 0.0001, 0.9999)), 0.6), q = e * sqrt(ss(-0.03, 0.2, v)) * lerp(1, 0.95, ss(0.7, 1, v)); return 0.003 + 0.08 * q + 0.0018 * sin(s * 170) * ss(0.84, 1, v) * e + 0.004 * (noise(s * 18, h * 14 + 9) - 0.5) * q + 0.0026 * (crease(s * 14 - h * 9, h * 20) - 0.5) * q; };
    const a = k > 0 ? sA : -sB, b = k > 0 ? sB : -sA;
    add(body.patch(a, b, pLo, pHi, 54, 50, { off, ao: (s, h, u, v) => 0.6 + 0.4 * ss(0, 0.18, min(u, 1 - u)) * ss(0, 0.14, v), tile: 0.05 }), stretch);
    const fr = (u, v) => { const s = lerp(a, b, u), h = lerp(pLo, pHi(s), v), e = 0.006, q = (x) => { const S = lerp(a, b, x), hh = lerp(pLo, pHi(S), v); return body.p(S, hh, off(x, v, S, hh)); }; const o = off(u, v, s, h), A = q(u + e).sub(q(u - e)), B = body.p(s, h + 0.004, o).sub(body.p(s, h - 0.004, o)); return { p: q(u), n: A.cross(B).normalize() }; };
    strap(Array.from({ length: 43 }, (_, i) => fr(lerp(0.01, 0.99, i / 42), 0.985)), 0.013, coalP, 0.004);
    pipe(Array.from({ length: 34 }, (_, i) => body.frame(k * sA, lerp(pLo, pHi(k * sA), i / 33), 0.003)), 0.003);
    pipe(Array.from({ length: 34 }, (_, i) => body.frame(lerp(a, b, i / 33), pLo, 0.003)), 0.003);

    // sideremme: syet i ryggen, strammet om hjørnet og låst på fronten
    for (const yy of [yLow, yHigh]) {
      const h = body.h(yy), end = yy === yLow ? fs + 0.004 : 0.115, L = on(body, [[k * (back - 0.004), h + 0.012], [k * (body.side + 0.05), h + 0.004], [k * end, h]], 0.0036);
      strap(L, 0.02); const f = L[Math.round(L.length * 0.42)], f2 = L[Math.round(L.length * 0.42) + 1]; buckle(f, f.p.clone().sub(f2.p));
      const e = L[L.length - 1]; place(e, V3(0, 1, 0), 0.001).add(new THREE.Mesh(plate(0.012, 0.024, 0.003, 0.001), coalP));
      // løs ende, der hænger fra spændet
      const i0 = Math.round(L.length * 0.42) - 2, t0 = L[max(0, i0)], n = t0.n; strap([0, 0.012, 0.03, 0.055, 0.08].map((q, i) => ({ p: t0.p.clone().addScaledVector(n, 0.007 + 0.006 * sin(i * 0.8)).add(V3(0, -q, 0.002 * i)), n: n.clone().add(V3(0, 0.15 * cos(i), 0)).normalize() })), 0.018);
    }
    label(body, k > 0 ? body.side + 0.03 : -body.side - 0.1, k > 0 ? body.side + 0.1 : -body.side - 0.03, body.h(H * 0.625), body.h(H * 0.625) + 0.022, textTex('R-OUT 60', '#dfe7ea'));
    // stavstrop forneden
    const lp = body.frame(k * 0.122, body.h(H * 0.075), 0.002); strap([[-0.013, 0], [-0.012, 0.008], [0, 0.0135], [0.012, 0.008], [0.013, 0]].map(([x, z]) => ({ p: lp.p.clone().add(V3(x, 0, 0)).addScaledVector(lp.n, z), n: V3(x * 60, 0, 0).addScaledVector(lp.n, 0.6).normalize() })), 0.012, webO);
  }

  // ---- toplåg ----
  const la = W * 0.515, lD = D + 0.066, lH = 0.128, lr = 0.078;
  const lidF = (s, h) => {
    const t = abs(s); let d = 0; d += (noise(s * 10 + 50, h * 14) - 0.5) * 0.009 + (crease(s * 15, h * 26 + 7) - 0.5) * 0.004;
    d += 0.003 * sin(s * 130 + 6 * noise(s * 18, 2)) * exp(-h / 0.022) - 0.008 * exp(-h / 0.018);          // elastik i kanten
    const dx = t - xLid; d -= 0.005 * exp(-dx * dx / 0.0002) * (1 - ss(0.05, 0.1, h)) * (t < 0.12 ? 1 : 0); // remmene trækker ned
    const q = h - 0.108; d -= 0.0035 * exp(-q * q / 0.00005); d += 0.0011 * sin(s * 250) * exp(-q * q / 0.0002); return d;
  };
  const lid = new Cloth({ a: la, b: lD / 2, r: lr, height: lH, rb: 0.022, rt: 0.045, field: lidF, shape: (q) => { const u = clamp(q.y / lH); q.y -= (q.z / lD - 0.5) * 0.034; q.x *= 1 - 0.05 * u * u; q.z += 0.01 * u * u * (0.5 - q.z / lD); }, at: [0, H - 0.026, -0.022] });
  const aoL = (s, h) => 0.55 + 0.45 * ss(0, 0.035, h) - 0.3 * exp(-((h - 0.108) ** 2) / 0.00006), lb = lid.half, hS = 0.108;
  add(lid.patch(-lb, lb, 0, hS, 200, 40, { ao: aoL }), blue); add(lid.patch(-lb, lb, hS, lid.len, 170, 14, { ao: aoL }), blue2);
  add(lid.cap(true, 170, 26, { dome: 0.012, bump: (x, z) => (crease(x * 17 + z * 6, z * 15) - 0.5) * 0.006 + (noise(x * 12, z * 12 + 5) - 0.5) * 0.014 }), blue2); add(lid.cap(false, 90, 6), coal);
  add(lid.patch(-lb, lb, 0, lid.len, 100, 24), lining); add(lid.cap(true, 90, 6, { dome: 0.008 }), lining);
  pipe(lineOn(lid, (u) => [lerp(-lb, lb, u), hS], 200, 0.001), 0.0025);
  pipe(lineOn(lid, (u) => [lerp(-lb, lb, u), 0.008], 200, 0.001), 0.003);
  { const z = lid.side + 0.03; zip(lineOn(lid, (u) => [lerp(-z, z, u), 0.083], 90, 0.0012), 0.8); }
  label(lid, -0.036, 0.036, 0.042, 0.0645, textTex('R-OUT', '#f3efe4'));
  // lågremme: fra lågets kant, ud over spalten og ned på fronten
  for (const k of [-1, 1]) {
    const s = k * xLid, a = on(lid, [[s, 0.066], [s, 0.012]], 0.002), y1 = lid.p(s, 0.004).y, b = on(body, [[s, body.h(y1 - 0.055)], [s, body.h(yAnch - 0.03)]], 0.0042);
    strap([...a, ...b], 0.02); const f = b[Math.round(b.length * 0.35)]; buckle(f, V3(0, 1, 0));
    strap(on(body, [[s, body.h(yAnch - 0.02)], [s, body.h(H * 0.6)]], 0.0034), 0.02);
    const e = b[b.length - 1]; strap([0, 0.012, 0.03, 0.05, 0.066].map((q, i) => ({ p: e.p.clone().addScaledVector(e.n, 0.004 + 0.008 * sin(i * 0.75)).add(V3(k * 0.002 * i, 0.006 - q, 0)), n: e.n })), 0.018);
    place(a[0], V3(0, 1, 0), 0.0008).add(new THREE.Mesh(plate(0.024, 0.014, 0.003, 0.001), coalP));
  }
  { // materialestrop midt på fronten med elastik til vandrestave
    const h0 = body.h(H * 0.645), h1 = body.h(H * 0.86); strap(on(body, [[0, h0], [0, h1]], 0.003), 0.014);
    for (let i = 0; i < 4; i++) { const f = body.frame(0, lerp(h0, h1, 0.1 + i * 0.2), 0.004), U = V3(0, 1, 0); strap([[-0.011, 0], [-0.007, 0.0065], [0, 0.008], [0.007, 0.0065], [0.011, 0]].map(([y, z]) => ({ p: f.p.clone().addScaledVector(U, y).addScaledVector(f.n, z), n: f.n.clone().addScaledVector(U, y * 70).normalize() })), 0.014, i === 0 ? webO : web); }
  }

  // ---- bæresystem ----
  const bp = new Cloth({ a: W * 0.4, b: 0.014, r: 0.0135, height: H * 0.9, rb: 0.013, rt: 0.013, at: [0, H * 0.04, -0.031] });
  add(bp.patch(-bp.half, bp.half, 0, bp.len, 60, 20), coal); add(bp.cap(true, 40, 2), coal); add(bp.cap(false, 40, 2), coal);
  const pad = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { const hh = h / n, yy = y - h / 2 + hh * (i + 0.5); add(sweep([[-1, 0.012], [-0.8, 0.005], [-0.5, 0], [0, -0.001], [0.5, 0], [0.8, 0.005], [1, 0.012]].map(([u, z]) => ({ p: V3(x + u * w / 2, yy, -0.034 + z), n: V3(0, 0, -1) })), hh * 0.9, 0.024, { n: 26, k: 18, pow: 0.7, caps: true }), air); } };
  for (const k of [-1, 1]) pad(k * W * 0.2, H * 0.62, W * 0.28, H * 0.44, 5); pad(0, H * 0.19, W * 0.62, H * 0.2, 2);
  const cfr = (pts, nor) => { const c = new THREE.CatmullRomCurve3(pts); return Array.from({ length: 41 }, (_, i) => { const u = i / 40, p = c.getPoint(u); return { p, n: nor(p, c.getTangent(u), u) }; }); };
  for (const k of [-1, 1]) {
    const outN = (p, t) => V3(1, 0, 0).cross(t).normalize().multiplyScalar(-1); // væk fra kroppen
    const fr = cfr([V3(k * 0.05, H * 0.84, -0.035), V3(k * 0.07, H * 0.95, -0.085), V3(k * 0.095, H * 0.925, -0.175), V3(k * 0.112, H * 0.77, -0.236), V3(k * 0.108, H * 0.6, -0.246), V3(k * 0.122, H * 0.43, -0.215), V3(k * 0.142, H * 0.31, -0.16)], outN);
    const wF = (u) => lerp(0.07, 0.052, ss(0.45, 1, u)) - 0.012 * (1 - ss(0, 0.12, u));
    add(sweep(fr, wF, 0.017, { n: 70, k: 18, pow: 0.45, caps: true }), air);
    add(sweep(fr.map((f) => ({ p: f.p.clone().addScaledVector(f.n, 0.004), n: f.n })), (u) => wF(u) - 0.004, 0.0125, { n: 70, k: 18, pow: 0.4, caps: true }), coalP);
    const RR = resample(fr, 60); for (const e of [-1, 1]) pipe(RR.slice(2, 59).map((q) => ({ p: q.p.clone().addScaledVector(V3().crossVectors(q.t, q.n).normalize(), e * wF(q.u) / 2), n: q.n })), 0.0035);
    const web1 = resample(fr.map((f) => ({ p: f.p.clone().addScaledVector(f.n, 0.0115), n: f.n })), 40); strap(web1.slice(15, 41), 0.02);
    slider(web1[37], web1[37].t.clone().negate(), 0.022);
    // justeringsrem ned til bunden, med løs ende
    const e = web1[39]; strap(cfr([e.p.clone(), V3(k * 0.155, H * 0.23, -0.1), V3(k * (W / 2 - 0.012), H * 0.13, -0.006)], () => e.n.clone()), 0.02);
    strap([0, 0.02, 0.05, 0.085, 0.12].map((q, i) => ({ p: web1[37].p.clone().addScaledVector(web1[37].n, 0.006 + 0.004 * sin(i)).add(V3(k * 0.004 * i, -q, -0.004 * i)), n: web1[37].n })), 0.018);
    // topstrammer fra rygsækkens top ned til skulderremmen
    const q = web1[13]; strap(cfr([body.p(k * (body.half - 0.07), body.h(H * 0.9), 0.002), V3(k * 0.092, H * 0.955, -0.09), q.p.clone()], () => V3(0, 0.8, -0.6).normalize()), 0.016); slider(q, q.t.clone().negate(), 0.017);
  }
  { // brystrem
    const z = -0.262, y = H * 0.69; strap(cfr([V3(-0.11, y, -0.253), V3(-0.05, y - 0.002, z - 0.004), V3(0.05, y - 0.002, z - 0.004), V3(0.11, y, -0.253)], () => V3(0, 0, -1)), 0.016); buckle({ p: V3(0, y - 0.002, z - 0.006), n: V3(0, 0, -1) }, V3(1, 0, 0), 0.016);
  }
  { const c = cfr([V3(-0.032, H * 0.93, -0.028), V3(-0.026, H * 0.985, -0.05), V3(0.026, H * 0.985, -0.05), V3(0.032, H * 0.93, -0.028)], () => V3(0, 0.3, -1).normalize()); strap(c, 0.018, webO, 0.004); } // bærehank

  // hoftebælte
  for (const k of [-1, 1]) {
    const fr = cfr([V3(k * 0.03, 0.095, -0.03), V3(k * 0.12, 0.093, -0.034), V3(k * (W / 2 + 0.012), 0.088, -0.07), V3(k * (W / 2 + 0.02), 0.083, -0.135), V3(k * (W / 2 - 0.012), 0.078, -0.2), V3(k * 0.1, 0.076, -0.246)], (p, t) => V3(t.z, 0, -t.x).multiplyScalar(-k).normalize().multiplyScalar(-1));
    // normalen skal pege væk fra kroppen (kroppen står bag rygsækken ved z ≈ -0,13)
    fr.forEach((f) => { const o = V3(f.p.x, 0, f.p.z + 0.13); if (f.n.dot(o) < 0) f.n.negate(); });
    const wF = (u) => lerp(0.125, 0.062, ss(0.35, 1, u));
    add(sweep(fr, wF, 0.02, { n: 60, k: 18, pow: 0.45, caps: true }), air);
    add(sweep(fr.map((f) => ({ p: f.p.clone().addScaledVector(f.n, 0.005), n: f.n })), (u) => wF(u) - 0.005, 0.0145, { n: 60, k: 18, pow: 0.4, caps: true }), coalP);
    const RR = resample(fr, 60); for (const e of [-1, 1]) pipe(RR.slice(2, 59).map((q) => ({ p: q.p.clone().addScaledVector(V3().crossVectors(q.t, q.n).normalize(), e * wF(q.u) / 2), n: q.n })), 0.0035);
    const fw = resample(fr.map((f) => ({ p: f.p.clone().addScaledVector(f.n, 0.0135), n: f.n })), 40).slice(30);
    strap([...fw, { p: V3(k * 0.05, 0.075, -0.268), n: V3(0, 0, -1) }, { p: V3(k * 0.012, 0.075, -0.272), n: V3(0, 0, -1) }], 0.03);
    // lomme på bæltet, syet fast på ydersiden
    const pk = new Cloth({ a: 0.05, b: 0.034, r: 0.028, height: 0.09, rb: 0.024, rt: 0.024, at: [0, -0.045, 0], field: (s, h) => (noise(s * 30 + 3, h * 26) - 0.5) * 0.006 + (crease(s * 34, h * 40) - 0.5) * 0.0022 });
    const o = new THREE.Group(); o.position.set(k * (W / 2 + 0.022), 0.077, -0.1); o.rotation.y = k * PI / 2; g.add(o);
    add(pk.patch(-pk.half, pk.half, 0, pk.len, 70, 26), blue2, o); add(pk.cap(true, 40, 6, { dome: 0.004 }), blue2, o); add(pk.cap(false, 40, 4), blue2, o);
    const zz = lineOn(pk, (u) => [lerp(-0.075, 0.075, u), 0.076], 40, 0.001); add(sweep(zz, 0.011, 0.002, { n: 40, k: 12, pow: 0.25 }), zipM, o);
    const pu = new THREE.Group(); pu.position.copy(zz[31].p).addScaledVector(zz[31].n, 0.003); pu.add(new THREE.Mesh(plate(0.007, 0.009, 0.004, 0.0015), metal)); const tg = add(sweep([[0, -0.003], [-0.003, -0.012], [0, -0.024], [0.003, -0.012], [0, -0.003]].map(([x, y]) => ({ p: V3(x, y, 0.001), n: V3(0, 0, 1) })), 0.0022, 0.0022, { n: 20, k: 6, pow: 1 }), orange, pu); tg.rotation.z = 0.15; o.add(pu);
  }
  buckle({ p: V3(0, 0.075, -0.272), n: V3(0, 0, -1) }, V3(1, 0, 0), 0.03);
  { // lomme på højre skulderrem
    const pk = new Cloth({ a: 0.031, b: 0.017, r: 0.015, height: 0.1, rb: 0.013, rt: 0.013, at: [0, -0.05, -0.012], field: (s, h) => (noise(s * 40, h * 30) - 0.5) * 0.004 }), o = new THREE.Group(); o.position.set(0.11, H * 0.66, -0.268); o.rotation.set(-0.02, PI, 0); g.add(o);
    add(pk.patch(-pk.half, pk.half, 0, pk.len, 50, 24, { tile: 0.05 }), stretch, o); add(pk.cap(true, 30, 3), coal, o); add(pk.cap(false, 30, 3), coal, o); add(sweep(lineOn(pk, (u) => [lerp(-pk.half, pk.half, u), pk.len - 0.022], 40, 0.001), 0.01, 0.003, { n: 40, k: 10, pow: 0.3 }), coalP, o);
  }

  // ---- remme under bunden til skumunderlaget ----
  for (const k of [-1, 1]) {
    const x = k * W * 0.3, cy = -0.085, cz = D / 2, r = 0.088, fr = [body.frame(x, body.h(0.075), 0.002), body.frame(x, body.h(0.035), 0.003)];
    for (let i = 0; i <= 24; i++) { const a = lerp(PI * 0.3, -PI * 1.3, i / 24); fr.push({ p: V3(x, cy + r * sin(a), cz + r * cos(a)), n: V3(0, sin(a), cos(a)) }); }
    fr.push({ p: V3(x, 0.004, 0.05), n: V3(0, 0, -1) }); strap(fr, 0.02); const f = fr[7]; buckle(f, fr[6].p.clone().sub(fr[8].p));
  }

  // svag silhuet af kroppen, så man kan se, hvilken side der vender ind mod ryggen
  const ghost = new THREE.MeshStandardMaterial({ color: 0xc8d6cc, transparent: true, opacity: 0.05, depthWrite: false });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.32, 8, 20), ghost); torso.position.set(0, H * 0.55, -0.15); torso.scale.set(1, 1, 0.6); torso.userData.noShadow = 1;
  g.add(torso); return { group: g, mats };
}
