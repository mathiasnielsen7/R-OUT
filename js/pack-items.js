// R-OUT: tingene i rygsækken i rigtige mål. Bløde ting bygges til den plads, de får, så de ligger tæt op ad hinanden.
import * as THREE from './vendor/three.module.min.js';
import { V3, clamp, lerp, ss, noise, crease, weaveN, weaveC, knitN, knitC, webN, webC, zipN, zipC, Cloth, sweep, plate, blob } from './pack-cloth.js';
const { PI, sin, cos, abs, exp, min, max, sqrt } = Math;

const G = (...c) => { const g = new THREE.Group(); c.forEach((o) => o && g.add(o)); return g; };
const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const white = new THREE.Color(0xffffff);
const cloth = (c, { map = weaveC(), nm = weaveN(), ns = 0.5, rough = 0.62, sheen = 0.3, vc = true, side } = {}) => new THREE.MeshPhysicalMaterial({ color: c, map, normalMap: nm, normalScale: new THREE.Vector2(ns, ns), roughness: rough, sheen, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(white, 0.35), vertexColors: vc, side: side ?? THREE.FrontSide });
const wool = (c, o = {}) => cloth(c, { map: knitC(), nm: knitN(), ns: 0.9, rough: 0.95, sheen: 0.8, ...o });
const web = () => cloth(0x24282c, { map: webC(), nm: webN(), ns: 0.8, rough: 0.8, vc: false });
const plast = (c, r = 0.42) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.3, clearcoatRoughness: 0.35 });
const metal = (c, r = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.95 });
const glass = (c, o, r = 0.08) => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: r, transparent: true, opacity: o, depthWrite: false, clearcoat: 0.6 }); m.userData.t = 1; m.userData.o = o; return m; };
const zipM = () => new THREE.MeshStandardMaterial({ map: zipC(), normalMap: zipN(), roughness: 0.55 });
const tc = new Map();
function print(key, w, h, draw) { if (tc.has(key)) return tc.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tc.set(key, t); return t; }
const tag = (text, bg, fg) => new THREE.MeshStandardMaterial({ roughness: 0.75, map: print(`${text}${bg}${fg}`, 512, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = 0.4; g.setLineDash([12, 8]); g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20); g.globalAlpha = 1; g.fillStyle = fg; g.font = '700 78px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 70); }) });
const sp = (x, p) => Math.sign(x) * Math.pow(abs(x), p);
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => { const [p, q] = f(i / n); return { p, n: q }; });

// ---------- pose liggende langs x: oval, med folder ind mod lukningen ----------
function sackFn(w, h, d, { sq = 2.5, seed = 1, folds = 0.0035, grooves = [], close = 'cinch' }) {
  const ry = h / 2, rz = d / 2, e = min(ry, rz) * 0.62, L = w / 2;
  return (a, x, off = 0) => { // a: vinkel, x: -L..L
    const t = max(0, abs(x) - (L - e)) / e, k = x > 0 && close === 'cinch' ? 2.0 : 2.8; let r = Math.pow(max(0, 1 - Math.pow(t, k)), 1 / k);
    let m = folds * 2 * (crease(a * 1.9 + seed * 7, x * 13 + seed) - 0.5) + folds * 2.2 * (noise(cos(a) * 3 + seed * 3, x * 11 + sin(a) * 3) - 0.5);
    const g = ss(L - e * 2.6, L - e * 0.2, abs(x)); m += folds * 1.1 * g * sin(a * 13 + 4 * noise(a * 2, seed)); // rynker mod enderne
    for (const q of grooves) { let da = abs(((a - q + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI); m -= folds * 2.2 * exp(-((da * min(ry, rz)) ** 2) / 0.00016); }
    const c = sp(cos(a), 2 / sq), s = sp(sin(a), 2 / sq), l = Math.hypot(c * ry, s * rz) || 1;
    return { p: V3(x, s * (ry * r + (m + off) * min(1, r * 3)) , c * (rz * r + (m + off) * min(1, r * 3))), d: m, n: V3(0, s * rz, c * ry).normalize() };
  };
}
function sack(w, h, d, mat, o = {}) {
  const f = sackFn(w, h, d, o), g = G(), L = w / 2, e = min(h, d) / 2 * 0.62, nv = o.nv || 64;
  // tættere rækker i de runde ender
  const X = (v) => { const q = 0.2; return v < q ? -L + e * (1 - cos(v / q * PI / 2)) : v > 1 - q ? L - e * (1 - cos((1 - v) / q * PI / 2)) : lerp(-L + e, L - e, (v - q) / (1 - 2 * q)); };
  g.add(M(blob((u, v) => f(u * 2 * PI, X(v)), 72, nv, { tileU: PI * (h + d) / 2 / 0.032, tileV: w / 0.032 }), mat));
  if (o.straps) for (const a of o.grooves) {
    const fr = line(46, (u) => { const x = lerp(-L * 0.985, L * 0.985, u), q = f(a, x, 0.003); const n = q.n.clone(); n.x = sp(x / L, 7) * 1.4; return [q.p, n.normalize()]; });
    g.add(M(sweep(fr, 0.016, 0.0022, { n: 46, k: 10, pow: 0.25 }), web()));
    const b = fr[30], c = G(M(plate(0.026, 0.024, 0.007, 0.003, [[0, 0.004, 0.017, 0.004]]), plast(0x17191c))); aim(c, b.p, b.n, V3(1, 0, 0), 0.004); g.add(c);
  }
  if (o.close !== 'none') { // snøre med låseklods
    const x = L + 0.002; g.add(M(blob((u, v) => { const a = u * 2 * PI, r = lerp(0.006, 0.016, v) * (1 + 0.16 * sin(a * 7 + 1)); return { p: V3(x - 0.006 + v * 0.018, sin(a) * r, cos(a) * r), d: 0 }; }, 42, 5, { tileU: 2 }), mat2side(mat)));
    const lk = M(new THREE.CapsuleGeometry(0.006, 0.01, 4, 12), plast(0x202326), x + 0.012, -0.012, 0.012); lk.rotation.x = 0.5; g.add(lk);
    g.add(M(sweep([[0, 0, 0.006], [0.012, -0.01, 0.012], [0.012, -0.028, 0.02], [0.01, -0.045, 0.012], [0.012, -0.03, 0.006], [0.012, -0.012, 0.01]].map((q) => ({ p: V3(x + q[0], q[1], q[2]), n: V3(1, 0, 0) })), 0.0028, 0.0028, { n: 30, k: 6, pow: 1 }), plast(0xe9dfc4, 0.8)));
  }
  if (o.label) { const lw = min(w * 0.32, 0.085), a0 = o.la ?? 0.25, q = min(h, d) * 0.13; g.add(M(patchOn(f, a0, lw, lw * 0.31, o.lx || 0), o.label)); }
  return g;
}
const mat2side = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
function patchOn(f, a0, w, h, x0) { // mærke, der følger posens krumning
  const n = 16, k = 8, pos = [], uv = [], idx = [], r = Math.hypot(f(a0, x0).p.y, f(a0, x0).p.z);
  for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) { const q = f(a0 + (j / k - 0.5) * h / r, x0 + (i / n - 0.5) * w, 0.0016).p; pos.push(q.x, q.y, q.z); uv.push(i / n, j / k); if (i < n && j < k) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function aim(o, p, n, t, lift = 0) { const y = t.clone().addScaledVector(n, -t.dot(n)).normalize(), x = V3().crossVectors(y, n); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n)); o.position.copy(p).addScaledVector(n, lift); return o; }
const alongZ = (f) => (w, h, d) => { if (w >= d) return f(w, h, d); const g = f(d, h, w); g.rotation.y = -PI / 2; return G(g); }; // længste led langs x

// ---------- tørpose med rullelukning ----------
const drybag = (c, text) => alongZ((w, h, d) => {
  const lip = 0.022, W = w - lip, mat = cloth(c, { rough: 0.42, sheen: 0.15, ns: 0.3 }), L = W / 2;
  const f = (a, x) => { // flader ud mod rullen i +x
    const e = min(h, d) * 0.3, t = max(0, -x - (L - e)) / e, r = Math.pow(max(0, 1 - Math.pow(t, 2.6)), 1 / 2.6), k = ss(-L * 0.1, L, x), cc = sp(cos(a), 0.78), s = sp(sin(a), 0.78);
    let m = 0.007 * (crease(a * 1.8 + text.length, x * 12) - 0.5) + 0.009 * (noise(cos(a) * 2.6 + 4, x * 14 + sin(a) * 2) - 0.5); m += 0.004 * k * sin(x * 60 + 4 * noise(a * 3, 1)) * abs(cc);
    return { p: V3(x, (s * h / 2 * r * lerp(1, 0.1, k * k)) + m * s * r, cc * (d / 2 * r) + m * cc * r), d: m };
  };
  const g = G(M(blob((u, v) => f(u * 2 * PI, lerp(-L, L, Math.pow(v, 1.35))), 72, 64, { tileU: 12, tileV: 8 }), mat)), rr = 0.0125;
  g.add(M(blob((u, v) => { const a = u * 2 * PI, z = lerp(-d / 2 * 0.98, d / 2 * 0.98, v), e = sqrt(max(0.0004, 1 - Math.pow(abs(2 * v - 1), 16))), q = rr * e * (1 - 0.14 * u) + 0.0006 * sin(z * 200); return { p: V3(L + rr * 0.7 + cos(a) * q, sin(a) * q, -z), d: 0 }; }, 30, 40, { tileU: 2, tileV: 8 }), mat));
  // rem og klikspænde hen over rullen
  const B = line(20, (u) => { const z = lerp(-d * 0.47, d * 0.47, u); return [V3(L + rr * 1.5, 0.0095 + 0.003 * sin(u * PI), z), V3(0.5, 0.85, 0)]; }); g.add(M(sweep(B, 0.013, 0.0022, { n: 24, k: 10, pow: 0.25 }), web()), aim(G(M(plate(0.022, 0.03, 0.008, 0.003, [[-0.0075, 0, 0.002, 0.014], [0.0075, 0, 0.002, 0.014]]), plast(0x17191c))), B[10].p, V3(0.5, 0.85, 0).normalize(), V3(0, 0, 1), 0.004));
  const la = min(d * 0.7, 0.1), q = (a, x) => f(a, x).p, P = [], U = [], I = [];
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 16; i++) { const x = -L * 0.28 + (j / 8 - 0.5) * la * 0.31, z = (i / 16 - 0.5) * la, a = Math.acos(clamp(sp(z / (d / 2), 1 / 0.78), -1, 1)), y = q(a, x).y + 0.0016; P.push(x, y, z); U.push(1 - i / 16, 1 - j / 8); if (i < 16 && j < 8) { const n = j * 17 + i; I.push(n, n + 1, n + 18, n, n + 18, n + 17); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); lg.setIndex(I); lg.computeVertexNormals(); const lm = tag(text, '#f1ede2', '#20262b'); lm.side = THREE.DoubleSide; g.add(M(lg, lm));
  g.position.x = -lip / 2; return G(g);
});

// ---------- foldet tøj: én lang bane stof lagt i zigzag, så folderne ses i kanten ----------
function fold(w, h, d, mat, { layers = 4, puff = 0, seed = 1, wr = 0.0035, trim } = {}) {
  const t = h / layers, r = t / 2, fr = [], hd = d / 2 - r;
  for (let i = 0; i < layers; i++) {
    const y = -h / 2 + r + i * t, s = i % 2 ? -1 : 1, z0 = -s * hd, z1 = s * hd * (1 - 0.05 * noise(i * 3, seed)), up = V3(0, s, 0);
    for (let k = 0; k <= 12; k++) fr.push({ p: V3(0, y, lerp(z0, z1, k / 12)), n: up.clone() });
    if (i < layers - 1) for (let k = 1; k < 7; k++) { const a = k / 7 * PI; fr.push({ p: V3(0, y + r - r * cos(a), z1 + s * r * sin(a)), n: V3(0, -cos(a) * -1 * s * 1, 0).set(0, s * cos(a), -s * -1 * 0 - sin(a) * 1 * (s > 0 ? 1 : -1) * s) }); }
  }
  // normalen skal være den samme side af stoffet hele vejen: brug tangenten
  for (let i = 0; i < fr.length; i++) { const a = fr[max(0, i - 1)].p, b = fr[min(fr.length - 1, i + 1)].p, T = b.clone().sub(a); fr[i].n = V3(1, 0, 0).cross(T).normalize(); }
  const n = layers * 26, g = sweep(fr, w, t * 0.99, { n, k: 40, pow: 0.42, caps: true }), p = g.attributes.position, nn = g.attributes.normal, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), out = ss(-0.3, 0.3, abs(y) / (h / 2) - 0.55) ; let m = wr * 2 * (crease(x * 13 + seed * 5, z * 15 + y * 30 + seed) - 0.5) + wr * 1.5 * (noise(x * 16 + seed, z * 14 + y * 9) - 0.5);
    if (puff) m += puff * (Math.pow(abs(sin(x * PI / 0.036)), 0.5) - 0.75); // dunkamre
    p.setXYZ(i, x + nn.getX(i) * m, y + nn.getY(i) * m, z + nn.getZ(i) * m); const w2 = clamp(1 + m * (puff ? 45 : 60), 0.55, 1.08) * (0.75 + 0.25 * ss(0, r, h / 2 - abs(y) > 0 ? min(abs((y + h / 2) % t), t - abs((y + h / 2) % t)) + (out > 0.5 ? r : 0) : r)); col.push(w2, w2, w2);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.75, uv.getY(i) * w / 0.032);
  const o = G(M(g, mat)); if (trim) o.add(trim(h / 2)); return o;
}
const flat = (f) => (w, h, d, up) => { // vælg den tynde led som tykkelse, også når tingen står på højkant
  if (h <= d && h <= w) return f(w, h, d); if (d <= w) { const g = f(w, d, h); g.rotation.x = PI / 2; return G(g); } const g = f(d, w, h); g.rotation.set(PI / 2, 0, PI / 2); return G(g);
};
const zipLine = (h, x, d) => { const fr = line(20, (u) => [V3(x + 0.004 * sin(u * 5), h + 0.0015, lerp(-d * 0.44, d * 0.44, u)), V3(0, 1, 0)]); return G(M(sweep(fr, 0.011, 0.002, { n: 30, k: 10, pow: 0.25 }), zipM()), pull(V3(x, h + 0.004, d * 0.3))); };
const pull = (p, c = 0xf0883a) => { const g = G(M(new THREE.BoxGeometry(0.006, 0.0025, 0.009), metal(0xaab0b5)), M(sweep([[0, 0.004], [-0.003, 0.012], [0, 0.024], [0.003, 0.012], [0, 0.004]].map(([x, z]) => ({ p: V3(x, 0, z), n: V3(0, 1, 0) })), 0.0022, 0.0022, { n: 20, k: 6, pow: 1 }), plast(c, 0.6))); g.position.copy(p); return g; };

// ---------- syet taske med lynlås (førstehjælp, toilettaske) ----------
function pouch(w, h, d, c, { cross, text, loop = true, seed = 1 } = {}) {
  const mat = cloth(c), r = min(w, d) * 0.28, ck = new Cloth({ a: w / 2 - 0.003, b: d / 2 - 0.003, r, height: h - 0.004, rb: h * 0.3, rt: h * 0.3, at: [0, -h / 2 + 0.002, -d / 2 + 0.003], field: (s, y) => (noise(s * 22 + seed * 9, y * 20) - 0.5) * 0.007 + (crease(s * 18 + seed, y * 26) - 0.5) * 0.003 - 0.0025 * exp(-((y - (h * 0.62)) ** 2) / 0.00003) });
  const g = G(M(ck.patch(-ck.half, ck.half, 0, ck.len, 96, 26), mat), M(ck.cap(true, 80, 10, { dome: 0.004, bump: (x, z) => (noise(x * 20, z * 20) - 0.5) * 0.007 }), mat), M(ck.cap(false, 60, 6), mat));
  const zz = line(70, (u) => { const s = lerp(-ck.half * 0.72, ck.half * 0.72, u), q = ck.frame(s, h * 0.62, 0.0012); return [q.p, q.n]; }); g.add(M(sweep(zz, 0.011, 0.002, { n: 80, k: 10, pow: 0.25 }), zipM()));
  { const q = zz[52]; g.add(aim(G(M(new THREE.BoxGeometry(0.007, 0.009, 0.003), metal(0xaab0b5)), M(sweep([[0, -0.004], [-0.003, -0.012], [0, -0.026], [0.003, -0.012], [0, -0.004]].map(([x, y]) => ({ p: V3(x, y, 0.001), n: V3(0, 0, 1) })), 0.0022, 0.0022, { n: 20, k: 6, pow: 1 }), plast(0xf0883a, 0.6))), q.p, q.n, V3(0, 1, 0), 0.002)); }
  const top = h / 2 + 0.0062;
  if (cross) { const s = min(w, d) * 0.5, wm = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.8 }); g.add(M(plateY(s, s * 0.3), wm, 0, top, 0), M(plateY(s * 0.3, s), wm, 0, top + 0.0002, 0)); const f = ck.frame(0, h * 0.34, 0.0015), k = G(M(plate(h * 0.32, h * 0.1, 0.0012, 0.0005), wm), M(plate(h * 0.1, h * 0.32, 0.0013, 0.0005), wm)); g.add(aim(k, f.p, f.n, V3(0, 1, 0))); }
  if (text) { const q = M(new THREE.PlaneGeometry(0.07, 0.022), tag(text, '#1d2a2c', '#dfe9e6'), 0, top + 0.0005, 0); q.rotation.x = -PI / 2; g.add(q); }
  if (loop) g.add(M(sweep([[0, 0.012], [0.012, 0.01], [0.017, 0], [0.012, -0.01], [0, -0.012]].map(([x, z]) => ({ p: V3(-w / 2 - x + 0.003, h * 0.05, z), n: V3(-1, 0, z * 60).normalize() })), 0.014, 0.0022, { n: 20, k: 10, pow: 0.25 }), web()));
  return g;
}
const plateY = (w, d) => { const g = plate(w, d, 0.0014, 0.001); g.rotateX(-PI / 2); return g; };

// ---------- rullet måtte/håndklæde: rigtig spiral ----------
function roll(L, r, t, mat, { rib = 0, wr = 0.0008 } = {}) {
  const fr = [], turns = r / t - 0.7, N = Math.ceil(turns * 26); for (let i = 0; i <= N; i++) { const a = i / 26 * 2 * PI, q = t * 0.6 + t * (a / 2 / PI); fr.push({ p: V3(0, sin(a) * q, cos(a) * q), n: V3(0, sin(a), cos(a)) }); }
  const g = sweep(fr, L, t * 0.93, { n: N * 2, k: 26, pow: 0.18 }), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(y, z) || 1, end = abs(x) > L * 0.47, m = (q > r - t ? 1 : 0) * ((noise(x * 25, Math.atan2(y, z) * 3) - 0.5) * wr * 2 + rib * sin(x * 2 * PI / 0.012)), v = end ? 0.86 : 1; p.setXYZ(i, x, y * (1 + m / q), z * (1 + m / q)); col.push(v, v, v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return M(g, mat);
}

// ---------- pose med svejste kanter (frysetørret mad, energibar) ----------
function packet(w, h, t, map, { seal = 0.012, gusset = 0.35, seed = 1, rough = 0.38 } = {}) { // står op, tykkest forneden
  const mat = new THREE.MeshPhysicalMaterial({ map, roughness: rough, metalness: 0.15, clearcoat: 0.3, clearcoatRoughness: 0.5, vertexColors: true });
  const face = (s) => { const pos = [], uv = [], idx = [], col = [], n = 28, m = 36; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, y = v * h, a = Math.pow(max(0, sin(PI * u)), 0.55), b = Math.pow(ss(h, h - seal * 4, y), 0.8) * lerp(gusset, 1, ss(0, 0.28, v)), q = a * b, k = (crease(u * 3 + seed * 4, v * 5 + s) - 0.5) * 0.004 * (y < h - seal ? 1 : 0.15) * min(1, a * 1.6); pos.push((u - 0.5) * w * (1 - 0.03 * q), y - h / 2, s * (t / 2 * q + 0.0005 + k)); uv.push(s > 0 ? u : 1 - u, v); const c = clamp(1 + k * 70, 0.7, 1.1) * (y > h - seal ? 0.86 + 0.1 * (Math.round(y / 0.0022) % 2) : 1); col.push(c, c, c); if (i < n && j < m) { const z = j * (n + 1) + i, f = [z, z + 1, z + n + 2, z, z + n + 2, z + n + 1]; idx.push(...(s > 0 ? f : f.reverse())); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return M(g, mat); };
  return G(face(1), face(-1));
}
const mealArt = (name, sub, bg, bg2) => print(`meal${name}`, 512, 640, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, bg2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(0, 420); g.lineTo(130, 300); g.lineTo(220, 380); g.lineTo(340, 250); g.lineTo(512, 410); g.lineTo(512, 640); g.lineTo(0, 640); g.fill(); // bjerge
  g.fillStyle = '#f4eedd'; g.beginPath(); g.ellipse(256, 480, 150, 58, 0, 0, 7); g.fill(); g.fillStyle = bg2; g.beginPath(); g.ellipse(256, 470, 122, 40, 0, 0, 7); g.fill(); for (let i = 0; i < 46; i++) { g.fillStyle = ['#e8c25a', '#c8502e', '#7a9a3c', '#f0dca8'][i % 4]; g.beginPath(); g.ellipse(256 + cos(i * 2.4) * 16 * sqrt(i), 468 + sin(i * 2.4) * 5 * sqrt(i), 9, 5, i, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 78px system-ui, sans-serif'; g.fillText(name, 256, 170, 440); g.font = '500 32px system-ui, sans-serif'; g.fillText(sub, 256, 222, 440); g.font = '600 26px system-ui, sans-serif'; g.fillText('125 g · 560 kcal', 256, 590);
});
const barArt = (bg, name) => print(`bar${name}`, 512, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 112, w, 8); g.fillStyle = '#fff'; g.font = '800 62px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(name, w / 2, 88, 400); });

// ---------- bløde ting: (b, h, d) -> model i præcis de mål ----------
export const SOFTM = {
  bag: alongZ((w, h, d) => sack(w - 0.012, h, d, cloth(0xc9512c, { rough: 0.5, sheen: 0.4, ns: 0.35 }), { sq: 3, seed: 3, folds: 0.006, straps: true, grooves: [0.45, PI / 2, PI - 0.45, PI * 1.5], label: tag('SOVEPOSE −5°', '#1b1f22', '#f2a225'), la: 0.95 })),
  tent: alongZ((w, h, d) => { const poles = sack(w * 0.96, h * 0.3, d * 0.3, cloth(0x7d8577), { seed: 8, folds: 0.0012, close: 'none', nv: 40 }); poles.position.set(0, -h * 0.28, d * 0.4); const g = sack(w - 0.014, h, d, cloth(0x4f7d3a), { seed: 2, folds: 0.0045, straps: true, grooves: [PI * 0.62, PI * 1.62], label: tag('TELT · 2 PERS.', '#2f4a26', '#e8f0e0'), la: 0.75 }); return G(g, poles); }),
  airmat: alongZ((w, h, d) => sack(w - 0.014, h, d, cloth(0xd9752b), { seed: 4, folds: 0.0032, label: tag('LUFTMADRAS', '#23282c', '#f3efe4'), la: 0.8 })),
  pillow: alongZ((w, h, d) => sack(w - 0.012, h, d, cloth(0x8198ad), { seed: 6, folds: 0.004, label: tag('PUDE', '#33414e', '#f3efe4'), la: 0.8 })),
  liner: alongZ((w, h, d) => sack(w - 0.012, h, d, cloth(0xcfc3a3, { rough: 0.85 }), { seed: 5, folds: 0.004, label: tag('LAGENPOSE', '#f3efe4', '#4a4434'), la: 0.8 })),
  cover: alongZ((w, h, d) => sack(w - 0.012, h, d, cloth(0xe3b81c, { rough: 0.45 }), { seed: 9, folds: 0.0035, label: tag('REGNSLAG', '#23282c', '#f2d44a'), la: 0.8 })),
  spare: drybag(0x2f7f94, 'SKIFTETØJ'), camp: drybag(0x7a4d78, 'SOVETØJ'),
  towel: alongZ((w, h, d) => { const g = G(roll(w, 0.05, 0.0085, wool(0x6fa8c9))); for (const x of [-w * 0.28, w * 0.28]) g.add(M(sweep(line(28, (u) => [V3(x, sin(u * 2 * PI) * 0.0505, cos(u * 2 * PI) * 0.0505), V3(0, sin(u * 2 * PI), cos(u * 2 * PI))]), 0.008, 0.002, { n: 40, k: 8, pow: 0.3 }), plast(0x2b3942, 0.8))); g.scale.set(1, h / 0.101, d / 0.101); return G(g); }),
  fleece: flat((w, h, d) => fold(w, h, d, wool(0x3f7360), { layers: 4, seed: 2, trim: (y) => zipLine(y, w * 0.16, d) })),
  puffy: flat((w, h, d) => fold(w, h, d, cloth(0xdd7a2a, { rough: 0.38, sheen: 0.4, ns: 0.2 }), { layers: 3, seed: 5, puff: 0.0085, wr: 0.002 })),
  jacket: flat((w, h, d) => fold(w, h, d, cloth(0xd2452a, { rough: 0.5, ns: 0.3 }), { layers: 4, seed: 7, trim: (y) => zipLine(y, -w * 0.18, d) })),
  rainpants: flat((w, h, d) => fold(w, h, d, cloth(0x2b4060, { rough: 0.5, ns: 0.3 }), { layers: 4, seed: 8, trim: (y) => zipLine(y, w * 0.3, d) })),
  gaiters: flat((w, h, d) => fold(w, h, d, cloth(0x2d3033), { layers: 3, seed: 9, trim: (y) => zipLine(y, 0, d) })),
  toilet: alongZ((w, h, d) => pouch(w, h, d, 0x2f7f86, { text: 'TOILET', seed: 2 })), firstaid: alongZ((w, h, d) => pouch(w, h, d, 0xc92f29, { cross: true, seed: 4 })),
  hat: flat((w, h, d) => { // hue lagt fladt med foldet kant, og et par handsker oven på
    const mw = wool(0x2f5478), rib = (q) => { const t = abs(((q / 0.009) % 1 + 1) % 1 - 0.5) * 2; return 0.0011 * sqrt(max(0, 1 - t * t)); };
    const f = (cuff) => (u, v) => { // v: fra kanten (forrest) til toppen
      const a = u * 2 * PI, W = w * 0.46 * (cuff ? 1.03 : 1), T = h * (cuff ? 0.31 : 0.26), k = cuff ? Math.pow(max(0.0004, 1 - Math.pow(abs(2 * v - 1), 6)), 0.5) : Math.pow(max(0.0002, 1 - Math.pow(v, 2.6)), 0.5), x = sp(cos(a), 0.8) * W * (cuff ? lerp(0.94, 1, k) : k), m = rib(x) * min(1, k * 1.5);
      return { p: V3(x, sp(sin(a), 0.7) * (T * (cuff ? k : Math.pow(k, 0.6)) + m), cuff ? lerp(d * 0.48, d * 0.2, v) : lerp(d * 0.34, -d * 0.48, v)), d: m }; };
    const g = G(M(blob(f(false), 190, 26, { tileU: 9, tileV: 5 }), mw), M(blob(f(true), 190, 12, { tileU: 9, tileV: 2 }), wool(0x274866))); g.position.y = -h * 0.16;
    const gl = (x, r) => { const q = G(), mt = wool(0x2a2d30); q.add(M(blob((u, v) => { const a = u * 2 * PI, k = Math.pow(max(0.0004, 1 - Math.pow(abs(2 * v - 1), 5)), 0.4); return { p: V3(cos(a) * 0.024 * k, sin(a) * 0.007 * k, lerp(0.03, -0.018, v)), d: 0 }; }, 30, 16, { tileU: 2, tileV: 2 }), mt)); for (let i = 0; i < 4; i++) { const c = M(new THREE.CapsuleGeometry(0.0055, 0.024, 5, 10), mt.clone(), -0.0175 + i * 0.0117, 0, -0.032 - (i % 3 ? 0.005 : 0)); c.material.vertexColors = false; c.rotation.x = PI / 2; q.add(c); } q.position.set(x, h * 0.32 + r * 0.004, 0.006); q.rotation.y = r * 0.35; q.scale.setScalar(0.95); return q; };
    return G(g, gl(-0.012, 1), gl(0.016, -0.6)); }),
  bladder: flat((w, h, d) => { const f = (u, v, k) => { const a = u * 2 * PI, e = Math.pow(max(0.0004, 1 - Math.pow(abs(2 * v - 1), 9)), 0.5), q = 0.0012 * sin(v * 40) * abs(sin(a)); return { p: V3(sp(cos(a), 0.6) * w / 2 * lerp(0.93, 1, e) * k, sp(sin(a), 0.9) * (h / 2 * e * lerp(0.5, 1, ss(0, 0.3, min(v, 1 - v))) * k + q), lerp(d / 2, -d / 2, v) * k), d: 0 }; };
    const g = G(M(blob((u, v) => f(u, v, 0.94), 50, 40), glass(0x2f86c9, 0.6)), M(blob((u, v) => f(u, v, 1), 50, 40), glass(0xa9d6f2, 0.42)), M(plate(w * 0.98, 0.016, 0.012, 0.004), plast(0x22262a), 0, 0, -d / 2 + 0.006)); g.children[2].rotation.x = PI / 2;
    g.add(M(sweep([[0, 0.2], [w * 0.25, 0.42], [w * 0.44, 0.3], [w * 0.4, -0.3], [w * 0.1, -0.52], [w * 0.05, -0.4]].map(([x, z]) => ({ p: V3(x, h * 0.55 + 0.003, z * d), n: V3(0, 1, 0) })), 0.0085, 0.0085, { n: 60, k: 10, pow: 1 }), plast(0x2b5f8a, 0.5))); return g; })
};

// ---------- hårde ting, der har fået en bedre model ----------
const lathe = (pts, n = 44) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const flaske = (c) => { // vidhalset drikkeflaske i klar plast
  const prof = [[0.001, 0], [0.034, 0], [0.041, 0.003], [0.044, 0.01], [0.044, 0.142], [0.0432, 0.15], [0.039, 0.161], [0.034, 0.168], [0.0325, 0.172], [0.0325, 0.186]];
  const water = lathe([[0.001, 0.003], [0.034, 0.003], [0.041, 0.01], [0.0415, 0.128], [0.001, 0.1285]]);
  const cap = lathe([[0.036, 0.172], [0.0375, 0.174], [0.0375, 0.2], [0.035, 0.204], [0.001, 0.205]], 60), p = cap.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (r > 0.0365) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.012 * sin(a * 30); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } cap.computeVertexNormals();
  const mk = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: print('maal', 256, 256, (g) => { g.fillStyle = '#fff'; g.font = '600 22px system-ui'; for (let i = 0; i < 9; i++) { g.fillRect(40, 20 + i * 26, i % 2 ? 26 : 52, 3); if (i % 2 === 0) g.fillText(`${1000 - i * 100}`, 100, 30 + i * 26); } g.font = '800 34px Georgia'; g.save(); g.translate(214, 200); g.rotate(-PI / 2); g.fillText('R-OUT', 0, 0); g.restore(); }) }); mk.userData.t = 1; mk.userData.o = 0.9;
  const g = G(M(lathe(prof), glass(c, 0.34)), M(water, glass(0x4fa3dc, 0.5)), M(cap, plast(0x22282d, 0.5)), M(new THREE.CylinderGeometry(0.0445, 0.0445, 0.12, 44, 1, true, -0.7, 1.4), mk, 0, 0.08, 0));
  g.add(M(sweep([[0.036, 0.183], [0.05, 0.19], [0.052, 0.205], [0.036, 0.214], [0.01, 0.209]].map(([x, y]) => ({ p: V3(x, y, 0), n: V3(1, 0.3, 0).normalize() })), 0.009, 0.0028, { n: 24, k: 10, pow: 0.4 }), plast(0x22282d, 0.5))); return g;
};
export const HARDM = {
  mat: () => { const m = cloth(0xd3ab22, { rough: 0.92, sheen: 0.1, ns: 0.25 }); const g = G(roll(0.55, 0.075, 0.0118, m, { rib: 0.0007, wr: 0.0016 })); return g; },
  bottle1: () => flaske(0x7fc0ea), bottle2: () => flaske(0xa8d8a0),
  food: (L) => { const n = L > 2.2 ? 4 : 2, art = [['PASTA', 'med tomat og basilikum', '#cf4a2b', '#8f2a1c'], ['CHILI', 'con carne', '#4d7a38', '#2c4c22'], ['CURRY', 'med ris og grønt', '#d99423', '#96580f'], ['HAVREGRØD', 'med æble og kanel', '#3a6f96', '#1f4360']], g = G();
    for (let i = 0; i < n; i++) { const p = packet(0.145, 0.185, 0.05, mealArt(...art[i]), { seed: i + 1 }); p.position.set(i % 2 ? 0.073 : -0.073, i < 2 ? 0 : 0.037, 0); p.rotation.set(-PI / 2, 0, (i % 2 ? 1 : -1) * 0.03); // ligger fladt, med trykket opad
      g.add(p); } return g; },
  snacks: () => { const g = G(); [['#b8372a', 'NØDDEBAR'], ['#d9982a', 'HAVREBAR'], ['#2d6fa3', 'ENERGI']].forEach(([c, t], i) => { const p = packet(0.042, 0.125, 0.017, turned(barArt(c, t)), { seal: 0.008, gusset: 0.1, seed: i + 3 }); p.rotation.set(-PI / 2, 0, PI / 2 + (i - 1) * 0.12); p.position.set(0, i * 0.0145, (i - 1) * 0.006); g.add(p); }); return g; },
  stove: () => { // gasdåse med påskruet brænder
    const can = M(lathe([[0.001, 0.006], [0.03, 0.003], [0.047, 0], [0.0525, 0.004], [0.054, 0.012], [0.054, 0.052], [0.051, 0.063], [0.043, 0.071], [0.03, 0.0765], [0.016, 0.079], [0.0155, 0.084], [0.001, 0.084]]), new THREE.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.35, clearcoat: 0.6, map: print('gas', 1024, 256, (g, w, h) => { g.fillStyle = '#c8402a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3efe4'; g.fillRect(0, 60, w, 66); g.fillStyle = '#1d2226'; g.font = '800 50px system-ui'; for (const x of [60, 572]) g.fillText('GAS 230 g', x, 111); g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 20px system-ui'; for (const x of [60, 572]) g.fillText('propan / isobutan', x, 40); }) }));
    { const uv = can.geometry.attributes.uv, p = can.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, clamp((p.getY(i)) / 0.08)); }
    const st = metal(0xb4b9be, 0.28), g = G(can, M(new THREE.CylinderGeometry(0.013, 0.015, 0.014, 6), metal(0xb98f3e, 0.35), 0, 0.09, 0), M(new THREE.CylinderGeometry(0.007, 0.009, 0.014, 16), st, 0, 0.103, 0), M(lathe([[0.006, 0.108], [0.018, 0.113], [0.02, 0.118], [0.018, 0.121], [0.001, 0.1205]]), st), M(new THREE.CylinderGeometry(0.0155, 0.0155, 0.001, 24), metal(0x3a3d40, 0.7), 0, 0.1213, 0));
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, q = (r, y) => V3(cos(a) * r, y, sin(a) * r); g.add(M(sweep([[0.008, 0.104], [0.026, 0.108], [0.034, 0.118], [0.037, 0.13], [0.024, 0.131]].map(([r, y]) => ({ p: q(r, y), n: V3(-sin(a), 0, cos(a)) })), 0.004, 0.0022, { n: 20, k: 8, pow: 0.4 }), st)); }
    g.add(M(new THREE.CylinderGeometry(0.0016, 0.0016, 0.03, 8), st, 0.024, 0.091, 0), M(new THREE.TorusGeometry(0.008, 0.0014, 8, 20), st, 0.046, 0.091, 0)); g.children[g.children.length - 2].rotation.z = PI / 2; return g; },
  pot: () => { // titangryde med foldehåndtag, låg og ske
    const ti = metal(0xa9abae, 0.42), dk = metal(0x8d9094, 0.5), g = G(M(lathe([[0.001, 0], [0.052, 0], [0.057, 0.003], [0.0595, 0.009], [0.0595, 0.1], [0.0615, 0.1015], [0.0615, 0.103], [0.058, 0.103], [0.058, 0.01], [0.001, 0.004]], 60), ti), M(lathe([[0.063, 0.1], [0.0635, 0.105], [0.058, 0.108], [0.05, 0.1075], [0.046, 0.1105], [0.001, 0.1115]], 60), dk));
    for (const y of [0.03, 0.045, 0.06, 0.075]) g.add(M(new THREE.TorusGeometry(0.0596, 0.0005, 5, 60), dk, 0, y, 0)); for (let i = 2; i < g.children.length; i++) g.children[i].rotation.x = PI / 2;
    g.add(M(sweep([[-0.012, 0.11], [-0.011, 0.12], [0, 0.123], [0.011, 0.12], [0.012, 0.11]].map(([x, y]) => ({ p: V3(x, y, 0), n: V3(0, 0, 1) })), 0.005, 0.0035, { n: 20, k: 8, pow: 0.8 }), plast(0xd2552f, 0.7)));
    for (const s of [-1, 1]) { const A = (u) => 0.35 + s * lerp(0.12, 1.15, u), fr = (y) => line(16, (u) => [V3(sin(A(u)) * 0.0625, y, cos(A(u)) * 0.0625), V3(sin(A(u)), 0, cos(A(u)))]); const q = [...fr(0.078), ...fr(0.045).reverse()]; g.add(M(sweep(q, 0.003, 0.003, { n: 60, k: 8, pow: 1 }), dk)); g.add(M(sweep(line(10, (u) => { const a = 0.35 + s * lerp(0.6, 1.1, u); return [V3(sin(a) * 0.0635, 0.078, cos(a) * 0.0635), V3(sin(a), 0, cos(a))]; }), 0.007, 0.006, { n: 12, k: 10, pow: 0.8 }), plast(0xd2552f, 0.7))); }
    const sk = G(M(sweep([[-0.045, 0], [0.02, 0.001], [0.05, 0.003]].map(([x, y]) => ({ p: V3(x, y, 0), n: V3(0, 1, 0) })), 0.008, 0.002, { n: 20, k: 10, pow: 0.5 }), metal(0xc3c6c9, 0.25)), M(new THREE.SphereGeometry(0.016, 20, 12), metal(0xc3c6c9, 0.25), -0.052, 0.001, 0)); sk.children[1].scale.set(1.35, 0.2, 0.95); sk.position.set(0, 0.114, 0.022); sk.rotation.y = 0.15; g.add(sk); return g; },
  lunch: () => { // madkasse med klart låg og en rugbrødsmad
    const Y = (g) => { g.rotateX(-PI / 2); return g; }, g = G(M(Y(plate(0.165, 0.115, 0.048, 0.018)), glass(0x9fc7b4, 0.4)), M(Y(plate(0.171, 0.121, 0.011, 0.02)), plast(0x3f8f6a, 0.5), 0, 0.027, 0), M(Y(plate(0.15, 0.1, 0.003, 0.014)), plast(0x357c5b, 0.5), 0, 0.0335, 0));
    for (const s of [-1, 1]) g.add(M(plate(0.045, 0.022, 0.005, 0.003), plast(0x2d6b4e, 0.5), 0, 0.017, s * 0.0615));
    for (const [y, c, t] of [[-0.016, 0x6b4a30, 0.011], [-0.008, 0xf1c94a, 0.003], [-0.004, 0x7aa83f, 0.004], [0.004, 0x6b4a30, 0.011]]) g.add(M(Y(plate(0.12, 0.085, t, 0.012)), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }), 0, y, 0)); return g; },
  spikes: () => { // et par isbrodder lagt sammen: gummirem, kæde og pigge
    const g = G(); for (const z of [-0.007, 0.007]) { const rb = plast(0xd2452a, 0.75), pt = (a) => V3(cos(a) * 0.034, sin(a) * 0.075, z); g.add(M(sweep(line(48, (u) => { const a = u * 2 * PI; return [pt(a), V3(0, 0, 1)]; }), 0.0095, 0.005, { n: 70, k: 10, pow: 0.6 }), rb));
      const st = metal(0xb9bec3, 0.28); for (const y of [-0.045, -0.02, 0.02, 0.045]) { const X = 0.034 * sqrt(1 - (y / 0.075) ** 2) - 0.004; for (let i = 0; i <= 6; i++) { const l = M(new THREE.TorusGeometry(0.0055, 0.0012, 6, 12), st, lerp(-X, X, i / 6), y, z); l.rotation.set(i % 2 ? PI / 2 : 0, 0, 0); l.scale.x = 1.25; g.add(l); } for (const x of [-0.45, 0.45]) { g.add(M(plate(0.018, 0.009, 0.0022, 0.002), st, x * X * 1.3, y, z)); for (const q of [-0.006, 0.006]) { const c = M(new THREE.ConeGeometry(0.0024, 0.009, 6), st, x * X * 1.3 + q, y, z + (z > 0 ? 0.005 : -0.005)); c.rotation.x = z > 0 ? PI / 2 : -PI / 2; g.add(c); } } } } return g; },
  filter: () => { // vandfilter med sammenrullet pose
    const c = lathe([[0.001, 0], [0.008, 0], [0.009, 0.012], [0.0165, 0.018], [0.0185, 0.026], [0.0185, 0.108], [0.0155, 0.116], [0.0155, 0.128], [0.001, 0.128]]), g = G(), b = M(c, plast(0x2d7fbf, 0.35)); b.rotation.z = PI / 2; b.position.set(0.064, 0, 0); g.add(b);
    const cp = M(new THREE.CylinderGeometry(0.0165, 0.0165, 0.016, 30), plast(0xf0f2f2, 0.5), -0.066, 0, 0); cp.rotation.z = PI / 2; g.add(cp); const lb = M(new THREE.CylinderGeometry(0.0188, 0.0188, 0.05, 30, 1, true), new THREE.MeshStandardMaterial({ map: turned(print('fil', 512, 160, (q, w, h) => { q.fillStyle = '#f3f6f7'; q.fillRect(0, 0, w, h); q.fillStyle = '#1f5f93'; q.font = '800 64px system-ui'; q.textAlign = 'center'; q.fillText('VANDFILTER', w / 2, 104, 460); })), roughness: 0.6 }), 0, 0, 0); lb.rotation.z = PI / 2; g.add(lb);
    const r = roll(0.12, 0.0165, 0.004, cloth(0x9cc6de, { rough: 0.3 })); r.position.set(0, -0.002, 0.036); g.add(r); return g; },
  power: () => { // powerbank med et kabel samlet i et bundt
    const Y = (g) => { g.rotateX(-PI / 2); return g; }, g = G(M(Y(plate(0.068, 0.135, 0.022, 0.009)), new THREE.MeshPhysicalMaterial({ color: 0x2a2f34, roughness: 0.55, clearcoat: 0.2 }))); for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: i < 3 ? 0x9fe09a : 0x3a423c, emissive: i < 3 ? 0x7fd07a : 0, emissiveIntensity: 0.8 }), d = M(new THREE.CylinderGeometry(0.0018, 0.0018, 0.0006, 12), m, -0.012 + i * 0.008, 0.0112, 0.055); g.add(d); }
    for (let k = 0; k < 3; k++) g.add(M(sweep(line(40, (u) => { const a = u * 2 * PI; return [V3(0.052 + cos(a) * (0.013 - k * 0.001), -0.004 + k * 0.0035, sin(a) * (0.05 - k * 0.003)), V3(0, 1, 0)]; }), 0.0034, 0.0034, { n: 60, k: 7, pow: 1 }), plast(0xe6e8e8, 0.6)));
    const vb = M(sweep(line(16, (u) => [V3(0.052 + cos(u * 2 * PI) * 0.017, 0.0 + sin(u * 2 * PI) * 0.0085, 0), V3(cos(u * 2 * PI), sin(u * 2 * PI), 0)]), 0.009, 0.0015, { n: 24, k: 8, pow: 0.4 }), plast(0x23282c, 0.8)); g.add(vb); for (const z of [-0.058, -0.052]) g.add(M(new THREE.BoxGeometry(0.009, 0.005, 0.018), plast(0xd8dada), z < -0.055 ? 0.06 : 0.044, -0.006, z)); return g; },
  map: () => { // foldet kort og et pladekompas
    const Y = (g) => { g.rotateX(-PI / 2); return g; }, pt = print('kort', 512, 800, (g, w, h) => { g.fillStyle = '#ece5cd'; g.fillRect(0, 0, w, h); for (let k = 0; k < 13; k++) { g.strokeStyle = k % 4 ? 'rgba(178,132,84,.55)' : 'rgba(158,108,60,.9)'; g.lineWidth = k % 4 ? 1.6 : 3; for (const [x, y, q] of [[330, 260, 1], [150, 620, 0.8]]) { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 2 * PI, r = (16 + k * 15) * q * (1 + 0.22 * sin(a * 3 + k * 0.2) + 0.1 * sin(a * 5)); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * r, y + sin(a) * r * 1.25); } g.stroke(); } } g.fillStyle = '#a9cfe6'; g.beginPath(); g.ellipse(70, 300, 60, 210, 0.2, 0, 7); g.fill(); g.strokeStyle = '#c33a26'; g.lineWidth = 7; g.setLineDash([18, 11]); g.beginPath(); g.moveTo(150, 800); g.bezierCurveTo(260, 600, 130, 420, 250, 300); g.bezierCurveTo(350, 200, 400, 120, 380, 0); g.stroke(); g.setLineDash([]); g.strokeStyle = 'rgba(60,90,150,.3)'; g.lineWidth = 1.5; for (let i = 0; i < 800; i += 80) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } });
    const g = G(); for (let i = 0; i < 6; i++) g.add(M(new THREE.BoxGeometry(0.118 - (i % 2) * 0.0015, 0.0011, 0.185), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd9d2bc : 0xf1ecdd, roughness: 0.95 }), 0, i * 0.0016, 0)); const f = M(new THREE.PlaneGeometry(0.117, 0.184), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9 }), 0, 0.0088, 0); f.rotation.x = -PI / 2; g.add(f);
    const k = G(M(Y(plate(0.054, 0.1, 0.003, 0.005)), glass(0xe4eef0, 0.5)), M(new THREE.CylinderGeometry(0.0225, 0.0235, 0.006, 44), plast(0x1d2226, 0.5), 0, 0.004, 0.014), M(new THREE.CylinderGeometry(0.0195, 0.0195, 0.0005, 40), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.6 }), 0, 0.0072, 0.014)); for (const [c, s] of [[0xd2301f, -1], [0x2b3136, 1]]) { const n = M(new THREE.ConeGeometry(0.0028, 0.016, 4), plast(c, 0.4), 0, 0.0082, 0.014 + s * 0.008); n.rotation.x = s * PI / 2; n.scale.set(1, 1, 0.3); k.add(n); } k.position.set(0.012, 0.0112, 0.022); k.rotation.y = 0.35; g.add(k); return g; },
  money: () => { // pas og kort i en flad, vandtæt pose
    const Y = (g) => { g.rotateX(-PI / 2); return g; }, pas = print('pas', 352, 500, (g, w, h) => { g.fillStyle = '#6b1f2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8b65a'; g.textAlign = 'center'; g.font = '700 40px Georgia'; g.fillText('PAS', w / 2, 400); g.lineWidth = 7; g.strokeStyle = '#d8b65a'; g.beginPath(); g.arc(w / 2, 210, 62, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, 210, 34, 0, 7); g.stroke(); });
    const g = G(M(Y(plate(0.088, 0.125, 0.005, 0.004)), plast(0x5f1b26, 0.7))), f = M(new THREE.PlaneGeometry(0.084, 0.121), new THREE.MeshStandardMaterial({ map: pas, roughness: 0.75 }), 0, 0.0028, 0); f.rotation.x = -PI / 2; g.add(f); const c = M(Y(plate(0.085, 0.054, 0.0012, 0.003)), plast(0x2d6fb3, 0.3), 0.014, 0.0042, 0.03); c.rotation.y = 0.2; g.add(c, M(Y(plate(0.118, 0.155, 0.011, 0.006)), glass(0xe6f2ff, 0.16)), M(new THREE.BoxGeometry(0.118, 0.004, 0.004), plast(0x3f8fc4, 0.4), 0, 0.003, -0.074)); return g; },
  trowel: () => { // toiletpapir trykt flad i en zip-pose og en let spade
    const paper = roll(0.095, 0.044, 0.0062, wool(0xf4f2ec, { sheen: 0.1 })); paper.scale.set(1, 0.3, 1); paper.rotation.set(PI / 2, 0, 0); const rp = G(paper); rp.rotation.z = PI / 2; rp.position.x = 0.045;
    const bag = M(blob((u, v) => { const a = u * 2 * PI, k = Math.pow(max(0.001, 1 - Math.pow(abs(2 * v - 1), 7)), 0.5); return { p: V3(0.045 + sp(cos(a), 0.7) * 0.05, lerp(-0.056, 0.062, v), sin(a) * 0.0155 * k), d: 0 }; }, 40, 24), glass(0xdfeef5, 0.22)), zp = M(new THREE.BoxGeometry(0.1, 0.003, 0.0035), plast(0x3f8fc4, 0.4), 0.045, 0.062, 0);
    const n = 24, fr = line(n, (u) => [V3(-0.035, lerp(0.085, -0.075, u), 0.0), V3(0, 0, 1)]), bl = M(sweep(fr, (u) => (u < 0.42 ? 0.02 : lerp(0.05, 0.03, ss(0.75, 1, u)) * ss(0.38, 0.5, u) + 0.02 * (1 - ss(0.38, 0.5, u))), 0.0035, { n: 50, k: 14, pow: 0.5, caps: true }), plast(0xe0702c, 0.5)); return G(rp, bag, zp, bl); }
};
const turned = (t) => { const k = t.clone(); k.center.set(0.5, 0.5); k.rotation = PI / 2; k.needsUpdate = true; return k; };

// to remme rundt om en ting, der er spændt fast oven på rygsækken
export function tieStraps([w, h, d]) {
  const g = G(); for (const x of [-w * 0.27, w * 0.27]) { const P = (a) => V3(x, sp(sin(a), 0.75) * (h / 2 + 0.003), sp(cos(a), 0.75) * (d / 2 + 0.003)); g.add(M(sweep(line(40, (u) => { const a = u * 2 * PI; return [P(a), V3(0, sin(a) * d, cos(a) * h).normalize()]; }), 0.018, 0.0024, { n: 60, k: 10, pow: 0.25 }), web())); const q = P(0.7); g.add(aim(G(M(plate(0.027, 0.034, 0.008, 0.003, [[0, 0.007, 0.019, 0.004]]), plast(0x17191c))), q, V3(0, 0.7, 0.7).normalize(), V3(0, 1, -1), 0.004)); }
  return g;
}
