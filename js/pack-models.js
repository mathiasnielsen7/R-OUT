// R-OUT: 3D-modeller til pakkeguiden – rygsækken og hver enkelt ting.
// Alt bygges af simple former i three.js (ingen eksterne modelfiler), i rigtige mål (meter).
import * as THREE from './vendor/three.module.min.js';
import { SOFTM, HARDM } from './pack-items.js';

const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- teksturer tegnet på lærred ----------
const texCache = new Map();
function canvasTex(key, size, draw, { srgb = true, repeat = 1 } = {}) {
  const k = `${key}|${repeat}`;
  if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(k, t); return t;
}
function noise(g, n, a) { for (let i = 0; i < n * n / 3; i++) { const v = 128 + (Math.random() - 0.5) * a; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * n, Math.random() * n, 1, 1); } }
const ripstop = (rep = 3) => canvasTex('ripstop', 512, (g, n) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, n, n); noise(g, n, 50);
  for (let y = 0; y < n; y += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.03})`; g.fillRect(0, y, n, 1); }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4;
  for (let i = 0; i < n; i += 16) { g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, n); g.moveTo(0, i + 0.5); g.lineTo(n, i + 0.5); g.stroke(); }
}, { repeat: rep });
const ripBump = (rep = 3) => canvasTex('ripbump', 512, (g, n) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); noise(g, n, 90);
  for (let y = 0; y < n; y += 2) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, n, 1); }
  g.strokeStyle = '#c0c0c0'; g.lineWidth = 1.6;
  for (let i = 0; i < n; i += 16) { g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, n); g.moveTo(0, i + 0.5); g.lineTo(n, i + 0.5); g.stroke(); }
}, { srgb: false, repeat: rep });
const knit = () => canvasTex('knit', 256, (g, n) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 6) { g.fillStyle = '#b0b0b0'; g.beginPath(); g.ellipse(x + 3, y + 4, 2.4, 3.6, (y / 8) % 2 ? 0.5 : -0.5, 0, 7); g.fill(); }
  noise(g, n, 40);
}, { srgb: false, repeat: 4 });
const zipTex = () => canvasTex('zip', 128, (g, n) => {
  g.fillStyle = '#1b1d1f'; g.fillRect(0, 0, n, n); g.fillStyle = '#5a5e62';
  for (let x = 0; x < n; x += 8) { g.fillRect(x, n * 0.3, 5, n * 0.22); g.fillRect(x + 4, n * 0.48, 5, n * 0.22); }
}, { repeat: 1 });
const stitchTex = () => canvasTex('stitch', 64, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#fff'; for (let x = 0; x < n; x += 16) g.fillRect(x, n * 0.35, 10, n * 0.3); }, { srgb: false, repeat: 1 });
const stretchTex = () => canvasTex('stretch', 256, (g, n) => {
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  for (let i = -n; i < n * 2; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.moveTo(i, n); g.lineTo(i + n, 0); g.stroke(); }
}, { repeat: 5 });
const meshAlpha = () => canvasTex('mesh', 128, (g, n) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.strokeStyle = '#fff'; g.lineWidth = 3;
  for (let i = -n; i < n * 2; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.moveTo(i, n); g.lineTo(i + n, 0); g.stroke(); }
}, { srgb: false, repeat: 6 });
const quilt = () => canvasTex('quilt', 256, (g, n) => {
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#4a4a4a'); gr.addColorStop(0.25, '#d0d0d0'); gr.addColorStop(0.75, '#d0d0d0'); gr.addColorStop(1, '#4a4a4a'); g.fillStyle = gr; g.fillRect(0, y, n, 32); }
}, { srgb: false, repeat: 1 });
const spiral = (a, b) => canvasTex(`spiral${a}${b}`, 256, (g, n) => {
  g.fillStyle = a; g.fillRect(0, 0, n, n); g.strokeStyle = b; g.lineWidth = 6; g.beginPath();
  for (let t = 0; t < 26; t += 0.05) { const r = 4 + t * 4.6, x = n / 2 + Math.cos(t) * r, y = n / 2 + Math.sin(t) * r; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
});
function labelTex(text, bg, fg, { w = 256, h = 128, font = 'bold 44px system-ui, sans-serif', stripe } = {}) {
  return canvasTex(`lbl${text}${bg}${fg}${stripe}`, w, (g, n) => {
    g.fillStyle = bg; g.fillRect(0, 0, n, n);
    if (stripe) { g.fillStyle = stripe; g.fillRect(0, n * 0.62, n, n * 0.12); }
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, n / 2, n / 2);
  });
}
const mapTex = () => canvasTex('map', 512, (g, n) => {
  g.fillStyle = '#efe9d6'; g.fillRect(0, 0, n, n);
  g.fillStyle = '#bcd9ef'; g.beginPath(); g.ellipse(n * 0.25, n * 0.6, n * 0.12, n * 0.35, 0.3, 0, 7); g.fill();
  g.strokeStyle = '#c9a77a'; g.lineWidth = 1.5;
  for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(n * 0.65, n * 0.4, 30 + k * 22, 20 + k * 16, 0.5, 0, 7); g.stroke(); }
  g.strokeStyle = '#9fc58f'; g.lineWidth = 9; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(0, n * 0.85); g.bezierCurveTo(n * 0.3, n * 0.8, n * 0.5, n * 0.95, n, n * 0.75); g.stroke(); g.globalAlpha = 1;
  g.strokeStyle = '#d23a2a'; g.lineWidth = 4; g.setLineDash([10, 7]); g.beginPath(); g.moveTo(n * 0.05, n * 0.95); g.bezierCurveTo(n * 0.4, n * 0.7, n * 0.45, n * 0.3, n * 0.95, n * 0.08); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(70,90,160,.35)'; g.lineWidth = 1; for (let i = 0; i < n; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); }
});
const screenTex = () => canvasTex('screen', 256, (g, n) => {
  const gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#2f5a46'); gr.addColorStop(1, '#16281f'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  g.strokeStyle = '#8fd18a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(n * 0.2, n * 0.9); g.bezierCurveTo(n * 0.5, n * 0.65, n * 0.3, n * 0.35, n * 0.75, n * 0.1); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(n * 0.42, n * 0.6, 9, 0, 7); g.fill(); g.fillStyle = '#4ea3ff'; g.beginPath(); g.arc(n * 0.42, n * 0.6, 6, 0, 7); g.fill();
  g.fillStyle = 'rgba(16,26,21,.85)'; g.fillRect(0, n * 0.82, n, n * 0.18);
});
const crossTex = () => canvasTex('cross', 256, (g, n) => {
  g.fillStyle = '#d7322c'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff'; const a = n * 0.16, b = n * 0.5;
  g.fillRect(n / 2 - a / 2, n / 2 - b / 2, a, b); g.fillRect(n / 2 - b / 2, n / 2 - a / 2, b, a);
});
const strapTex = () => canvasTex('strap', 64, (g, n) => { g.fillStyle = '#2b2b2b'; g.fillRect(0, 0, n, n); g.strokeStyle = '#444'; for (let i = 0; i < n; i += 4) { g.beginPath(); g.moveTo(0, i); g.lineTo(n, i + 4); g.stroke(); } }, { repeat: 4 });
const shadowTex = () => canvasTex('shadow', 128, (g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); }, { srgb: false });

// ---------- materialer ----------
export const M = {
  fab: (c, rep = 3, bump = 0.7) => new THREE.MeshPhysicalMaterial({ color: c, map: ripstop(rep), bumpMap: ripBump(rep), bumpScale: bump, roughness: 0.82, metalness: 0, sheen: 0.35, sheenRoughness: 0.75, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.25) }),
  nylon: (c, rep = 5) => new THREE.MeshPhysicalMaterial({ color: c, map: ripstop(rep), bumpMap: ripBump(rep), bumpScale: 0.28, roughness: 0.62, metalness: 0, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.45), clearcoat: 0.08, clearcoatRoughness: 0.6 }),
  soft: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.95, metalness: 0, bumpMap: knit(), bumpScale: 1.2, sheen: 1, sheenRoughness: 0.9, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5) }),
  quilted: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0, bumpMap: quilt(), bumpScale: 3, sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xffffff) }),
  plastic: (c, r = 0.42) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: r < 0.4 ? 0.6 : 0.15, clearcoatRoughness: 0.25 }),
  rubber: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0 }),
  metal: (c, r = 0.32) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.95 }),
  clear: (c, o = 0.35) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0, transparent: true, opacity: o, depthWrite: false }); m.userData.t = 1; m.userData.o = o; return m; },
  stretch: (c) => new THREE.MeshPhysicalMaterial({ color: c, map: stretchTex(), bumpMap: meshAlpha(), bumpScale: 1.6, roughness: 0.85, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.3) }),
  mesh: (c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, alphaMap: meshAlpha(), transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }); m.userData.t = 1; m.userData.o = 0.95; return m; },
  tex: (t, r = 0.6) => new THREE.MeshStandardMaterial({ map: t, roughness: r, metalness: 0 }),
  glow: (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: 0.2 }),
  strap: () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: strapTex(), roughness: 0.9 })
};

// ---------- geometri-hjælpere ----------
// blød kasse: afrundede kanter og let svulmende flader – som syet stof, der er fyldt
// glat støj til folder og rynker i stof (samme punkt giver samme værdi, så sømme ikke revner)
function wn(x, y, z, s = 1) {
  return Math.sin(x * 71 + y * 23 + s * 1.7) * Math.sin(y * 64 - z * 31 + s * 2.3) * 0.6
    + Math.sin(z * 113 + x * 47 + s * 0.9) * Math.sin(y * 97 + s * 3.1) * 0.3 + Math.sin((x + y + z) * 180 + s) * 0.1;
}
function wrinkleRadial(geo, amp, seed = 1) { // rynker på drejede former (poser), udad fra midteraksen
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue;
    const w = amp * wn(x, y, z, seed); p.setXYZ(i, x + x / r * w, y, z + z / r * w);
  }
  geo.computeVertexNormals(); return geo;
}
export function softBox(w, h, d, r = 0.02, bulge = 0.25, opt = {}) {
  const seg = opt.seg || [Math.max(6, Math.round(w / 0.012)), Math.max(6, Math.round(h / 0.012)), Math.max(6, Math.round(d / 0.012))].map((s) => Math.min(s, 40));
  const g = new THREE.BoxGeometry(1, 1, 1, ...seg), p = g.attributes.position, v = new THREE.Vector3(), hw = w / 2, hh = h / 2, hd = d / 2;
  r = Math.min(r, hw * 0.95, hh * 0.95, hd * 0.95);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = v.x * w, y = v.y * h, z = v.z * d;
    const ix = Math.max(-hw + r, Math.min(hw - r, x)), iy = Math.max(-hh + r, Math.min(hh - r, y)), iz = Math.max(-hd + r, Math.min(hd - r, z));
    const n = V3(x - ix, y - iy, z - iz); if (n.lengthSq() < 1e-12) n.set(0, 0, 1);
    n.normalize(); let px = ix + n.x * r, py = iy + n.y * r, pz = iz + n.z * r;
    // svulmen: størst midt på hver flade
    const fx = 1 - (2 * y / h) ** 2, fz = 1 - (2 * z / d) ** 2, fy = 1 - (2 * x / w) ** 2;
    px += n.x * bulge * r * Math.max(0, fx) * Math.max(0, fz);
    py += n.y * bulge * r * Math.max(0, fy) * Math.max(0, fz);
    pz += n.z * bulge * r * Math.max(0, fx) * Math.max(0, fy) * (opt.front && n.z > 0 ? opt.front : 1);
    if (opt.wrinkle) { const w = opt.wrinkle * wn(x, y, z, opt.seed || 1); px += n.x * w; py += n.y * w; pz += n.z * w; }
    if (opt.slant) { const t = Math.max(0, (py + hh) / h), f = (pz + hd) / (2 * hd); py -= opt.slant * t * f; }
    if (opt.taper) { const t = (py + hh) / h; px *= 1 - opt.taper * t; pz *= 1 - opt.taper * 0.5 * t; }
    p.setXYZ(i, px, py, pz);
  }
  g.computeVertexNormals(); return g;
}
function lathe(pts, seg = 28) { return new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg); }
function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
export function hardBox(w, h, d, r = 0.006) { // afrundet hård kasse (telefon, powerbank)
  const b = Math.min(r, d / 2.2); const g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, h - 2 * b, r), { depth: Math.max(0.0005, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
function band(path, w, t, hint = V3(1, 0, 0), n = 48) { // flad rem langs en kurve; bredden følger "hint"-retningen (ingen snoning)
  const pos = [], uv = [], idx = [], T = V3(0, 0, 0), Wd = V3(0, 0, 0), N = V3(0, 0, 0);
  const prof = [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];
  for (let i = 0; i <= n; i++) {
    const u = i / n, P = path.getPointAt(u); path.getTangentAt(u, T);
    Wd.copy(hint).addScaledVector(T, -hint.dot(T)).normalize(); N.crossVectors(T, Wd).normalize();
    for (const [a, b] of prof) { pos.push(P.x + Wd.x * a + N.x * b, P.y + Wd.y * a + N.y * b, P.z + Wd.z * a + N.z * b); uv.push(u * 6, a / w + 0.5); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const grp = (...c) => { const g = new THREE.Group(); c.forEach((o) => o && g.add(o)); return g; };

// pakpose med snørelukning (sovepose, telt, liggeunderlag)
function stuffSack(len, rad, mat, { straps = 0, strapMat, cinch = true, label, seed = 1 } = {}) {
  const pts = [[0, -len / 2], [rad * 0.75, -len / 2], [rad * 0.95, -len / 2 + rad * 0.12], [rad, -len / 2 + rad * 0.35]];
  for (let i = 1; i < 10; i++) pts.push([rad * (1 + 0.02 * Math.sin(i * 1.7)), -len / 2 + rad * 0.35 + (len - rad * 0.9) * i / 10]);
  if (cinch) pts.push([rad * 0.92, len / 2 - rad * 0.3], [rad * 0.55, len / 2 - rad * 0.08], [rad * 0.22, len / 2], [rad * 0.3, len / 2 + rad * 0.12], [0.001, len / 2 + rad * 0.14]);
  else pts.push([rad * 0.95, len / 2 - rad * 0.2], [rad * 0.7, len / 2], [0.001, len / 2 + 0.002]);
  const geo = wrinkleRadial(lathe(pts, 48), rad * 0.045, seed);
  const g = grp(mesh(geo, mat));
  if (cinch) {
    g.add(mesh(new THREE.CapsuleGeometry(rad * 0.09, rad * 0.12, 4, 10), M.plastic(0x222222, 0.5), rad * 0.15, len / 2 + rad * 0.32, 0));
    const cord = new THREE.CatmullRomCurve3([V3(0, len / 2 + rad * 0.12, 0), V3(rad * 0.1, len / 2 + rad * 0.3, 0.004), V3(rad * 0.3, len / 2 + rad * 0.55, -0.004), V3(rad * 0.45, len / 2 + rad * 0.48, 0)]);
    g.add(mesh(new THREE.TubeGeometry(cord, 16, 0.0018, 6), M.plastic(0xe8e1cc, 0.8)));
  }
  const sm = strapMat || M.strap(), bk = M.plastic(0x15181a, 0.4);
  for (let i = 0; i < straps; i++) {
    const a = (i / straps) * Math.PI * 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a), R0 = rad * 1.01, R1 = rad * 1.035;
    const c = new THREE.CatmullRomCurve3([V3(ca * rad * 0.6, -len / 2 - 0.002, sa * rad * 0.6), V3(ca * R0, -len / 2 + rad * 0.15, sa * R0), V3(ca * R1, 0, sa * R1), V3(ca * R0, len / 2 - rad * 0.25, sa * R0), V3(ca * rad * 0.5, len / 2 + rad * 0.05, sa * rad * 0.5)]);
    g.add(mesh(band(c, Math.max(0.012, rad * 0.16), 0.0025, V3(-sa, 0, ca)), sm));
    const b = mesh(hardBox(rad * 0.22, rad * 0.32, 0.008, 0.003), bk, ca * (R1 + 0.004), len * 0.18, sa * (R1 + 0.004)); b.rotation.y = -a + Math.PI / 2; g.add(b);
  }
  if (label) { const l = mesh(new THREE.CylinderGeometry(rad * 1.012, rad * 1.012, Math.min(len * 0.22, rad * 0.7), 48, 1, true, -0.5, 1), M.tex(label, 0.7)); l.material.transparent = true; g.add(l); }
  return g;
}

// ---------- tingene ----------
const B = {
  tent: () => {
    const g = stuffSack(0.4, 0.075, M.fab(0x4f7d3a, 2), { straps: 2, seed: 2, label: labelTex('TRAIL 2', '#3c6a2c', '#e8f0e0', { font: 'bold 50px system-ui' }) });
    const poles = stuffSack(0.42, 0.022, M.fab(0x8a8f86, 1), { cinch: false }); poles.position.set(0.085, 0, 0.02);
    g.add(poles); g.rotation.z = Math.PI / 2; return grp(g);
  },
  bag: () => { const g = stuffSack(0.3, 0.12, M.quilted(0xd2552f), { straps: 4, seed: 3, label: labelTex('DUN  -5°', '#1b1d1f', '#f2a225', { font: 'bold 48px system-ui' }) }); g.rotation.z = Math.PI / 2; return grp(g); },
  mat: () => { // rullet skumunderlag: riflet overflade, lag i enderne og to remme
    const L = 0.55, R0 = 0.075, foam = new THREE.MeshPhysicalMaterial({ color: 0xe8c21a, roughness: 0.9, bumpMap: canvasTex('ribs', 128, (g, n) => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#404040'); gr.addColorStop(0.5, '#e0e0e0'); gr.addColorStop(1, '#404040'); g.fillStyle = gr; g.fillRect(x, 0, 16, n); } }, { srgb: false, repeat: 1 }), bumpScale: 3 });
    foam.bumpMap.repeat.set(1, 18);
    const g = grp(mesh(wrinkleRadial(new THREE.CylinderGeometry(R0, R0, L, 40, 12, true), 0.002, 9), foam));
    for (const s of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(R0, 40), M.tex(spiral('#e8c21a', '#a98a10'), 0.9), 0, s * L / 2, 0); e.rotation.x = -s * Math.PI / 2; g.add(e); }
    for (const y of [-0.15, 0.15]) g.add(mesh(new THREE.CylinderGeometry(R0 + 0.003, R0 + 0.003, 0.022, 40, 1, true), M.strap(), 0, y, 0));
    g.rotation.z = Math.PI / 2; return grp(g);
  },
  airmat: () => {
    const g = grp(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 32, 1, true), M.fab(0xe0782c, 2)));
    for (const s of [-1, 1]) { const end = mesh(new THREE.CircleGeometry(0.05, 32), M.tex(spiral('#c8641e', '#7a3a0f'), 0.8), 0, s * 0.14, 0); end.rotation.x = -s * Math.PI / 2; g.add(end); }
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), M.plastic(0x222222), 0.03, 0.1, 0.045));
    g.rotation.z = Math.PI / 2; return grp(g);
  },
  pillow: () => mesh(softBox(0.14, 0.04, 0.1, 0.02, 0.8, { wrinkle: 0.003, seed: 6 }), M.fab(0x8fa4b8, 1)),
  liner: () => { const g = stuffSack(0.14, 0.05, M.fab(0xcfc3a3, 1), { seed: 5 }); g.rotation.z = Math.PI / 2; return grp(g); },
  stove: () => {
    const can = mesh(lathe([[0, 0], [0.05, 0], [0.055, 0.006], [0.055, 0.06], [0.05, 0.072], [0.03, 0.082], [0.012, 0.086], [0.012, 0.092], [0, 0.092]], 36), M.metal(0x2a5fa8, 0.4));
    const label = mesh(new THREE.CylinderGeometry(0.0555, 0.0555, 0.03, 36, 1, true), M.tex(labelTex('GAS', '#f2a225', '#1b1b1b', { stripe: '#1b1b1b' }), 0.5), 0, 0.03, 0);
    const valve = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.022, 16), M.metal(0xc9a64a, 0.3), 0, 0.103, 0);
    const burner = mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.016, 18), M.metal(0x9aa0a6), 0, 0.122, 0);
    const g = grp(can, label, valve, burner);
    for (let i = 0; i < 3; i++) { const a = i * 2.094, arm = mesh(new THREE.BoxGeometry(0.045, 0.004, 0.006), M.metal(0x8a8f95), Math.cos(a) * 0.028, 0.13, Math.sin(a) * 0.028); arm.rotation.y = -a; g.add(arm); }
    const knob = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 8), M.metal(0x8a8f95), 0.02, 0.1, 0); knob.rotation.z = Math.PI / 2; g.add(knob);
    g.position.y = -0.065; return grp(g);
  },
  pot: () => {
    const ti = M.metal(0xb7b9bd, 0.38);
    const pot = mesh(lathe([[0.001, 0], [0.058, 0], [0.06, 0.004], [0.06, 0.1], [0.058, 0.1], [0.058, 0.004], [0.001, 0.004]], 40), ti);
    const lid = mesh(lathe([[0.001, 0.106], [0.061, 0.104], [0.063, 0.1], [0.064, 0.098]], 40), ti);
    const knob = mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 20, Math.PI), M.rubber(0xd2552f), 0, 0.106, 0);
    const g = grp(pot, lid, knob);
    for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.03, 0.003, 8, 24, Math.PI), M.metal(0x9aa0a6), s * 0.06, 0.07, 0); h.rotation.set(0, Math.PI / 2 * s, Math.PI / 2 * s); g.add(h); }
    const sp = grp(mesh(new THREE.BoxGeometry(0.15, 0.003, 0.012), M.plastic(0xd2552f)), mesh(new THREE.SphereGeometry(0.018, 16, 10), M.plastic(0xd2552f), 0.085, 0, 0));
    sp.children[1].scale.set(1.3, 0.25, 0.9); sp.position.set(0, 0.112, 0.01); sp.rotation.y = 0.5; g.add(sp);
    g.position.y = -0.055; return grp(g);
  },
  food: () => {
    const pouch = (c, t, x) => { const m = mesh(softBox(0.14, 0.18, 0.04, 0.018, 0.9), M.tex(labelTex(t, c, '#fff', { font: 'bold 34px system-ui' }), 0.55), x, 0, 0); return m; };
    const a = pouch('#d2552f', 'PASTA', -0.02), b = pouch('#4f7d3a', 'CHILI', 0.02); b.position.z = 0.045; b.rotation.y = 0.12; a.rotation.y = -0.08;
    const zip = mesh(new THREE.BoxGeometry(0.13, 0.004, 0.044), M.plastic(0x333333), -0.02, 0.07, 0);
    return grp(a, b, zip);
  },
  filter: () => {
    const cart = mesh(lathe([[0, 0], [0.018, 0], [0.019, 0.01], [0.019, 0.1], [0.012, 0.11], [0.008, 0.125], [0, 0.125]], 24), M.plastic(0x2d86c9, 0.35));
    const cap = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 16), M.plastic(0xf2f2f2), 0, 0.13, 0);
    const pouch = mesh(softBox(0.06, 0.14, 0.02, 0.01, 1), M.clear(0xbfdcf0, 0.55), 0.045, 0.05, 0);
    const g = grp(cart, cap, pouch); g.position.y = -0.065; return grp(g);
  },
  lunch: () => {
    const box = mesh(hardBox(0.17, 0.065, 0.12, 0.018), M.clear(0x8fd18a, 0.45));
    const lid = mesh(hardBox(0.175, 0.012, 0.125, 0.018), M.plastic(0x4f9d5a), 0, 0.038, 0);
    const sand = grp(mesh(hardBox(0.12, 0.012, 0.09, 0.012), M.plastic(0xe6c48a, 0.8), 0, -0.012, 0), mesh(hardBox(0.115, 0.008, 0.088, 0.01), M.plastic(0x6fa63a, 0.8), 0, 0, 0), mesh(hardBox(0.12, 0.012, 0.09, 0.012), M.plastic(0xe6c48a, 0.8), 0, 0.011, 0));
    sand.rotateX(-Math.PI / 2); sand.rotation.set(0, 0.2, 0);
    return grp(box, lid, sand);
  },
  snacks: () => {
    const bar = (c, x, r) => { const m = mesh(softBox(0.13, 0.016, 0.04, 0.006, 0.6), M.tex(labelTex('ENERGY', c, '#fff', { font: 'bold 30px system-ui' }), 0.45), x, 0, 0); m.rotation.y = r; return m; };
    const g = grp(bar('#c0392b', 0, 0), bar('#e0a020', 0.004, 0.25), bar('#2d6fb3', -0.004, -0.2));
    g.children[1].position.y = 0.017; g.children[2].position.y = 0.034; return g;
  },
  bottle1: () => bottle(), bottle2: () => bottle(),
  bladder: () => {
    const bag = mesh(softBox(0.18, 0.3, 0.04, 0.03, 1), M.clear(0x9fd0f0, 0.5));
    const water = mesh(softBox(0.16, 0.2, 0.03, 0.025, 1), M.clear(0x2f86c9, 0.55), 0, -0.04, 0);
    const top = mesh(new THREE.BoxGeometry(0.17, 0.02, 0.012), M.plastic(0x2a2a2a), 0, 0.15, 0);
    const hose = new THREE.CatmullRomCurve3([V3(0, -0.14, 0.02), V3(0.05, -0.16, 0.05), V3(0.1, 0.0, 0.05), V3(0.08, 0.2, 0.03), V3(0.05, 0.26, 0.04)]);
    return grp(bag, water, top, mesh(new THREE.TubeGeometry(hose, 40, 0.005, 8), M.clear(0xdfeff7, 0.7)), mesh(new THREE.CapsuleGeometry(0.008, 0.015, 4, 10), M.rubber(0x2d86c9), 0.05, 0.275, 0.04));
  },
  jacket: () => foldedTop(0xd2552f, { zip: true, hood: true }),
  rainpants: () => foldedTop(0x23324a, { legs: true }),
  cover: () => mesh(softBox(0.12, 0.05, 0.08, 0.02, 1), M.tex(labelTex('RAIN COVER', '#e8c21a', '#222', { font: 'bold 26px system-ui' }), 0.8)),
  fleece: () => foldedTop(0x3d6b5a, { zip: true, collar: true, soft: true }),
  puffy: () => {
    const g = grp(); const n = 4;
    for (let i = 0; i < n; i++) g.add(mesh(softBox(0.26, 0.028, 0.2, 0.014, 1.2, { wrinkle: 0.0025, seed: 20 + i }), M.quilted(0xe0782c), 0, i * 0.024, 0));
    g.add(mesh(new THREE.BoxGeometry(0.004, 0.09, 0.004), M.plastic(0x222222), 0.02, 0.04, 0.1));
    g.position.y = -0.035; return grp(g);
  },
  hat: () => {
    const wool = M.soft(0x2f4f6f);
    const beanie = grp(mesh(new THREE.SphereGeometry(0.06, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), wool), mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 28, 1, true), M.soft(0x274363), 0, -0.012, 0), mesh(new THREE.SphereGeometry(0.022, 14, 10), M.soft(0xe6e1d6), 0, 0.065, 0));
    beanie.children[1].material.side = THREE.DoubleSide; beanie.position.set(-0.05, 0, 0);
    const glove = (x) => grp(mesh(softBox(0.06, 0.1, 0.022, 0.012, 1), M.soft(0x222222), x, 0, 0), mesh(new THREE.CapsuleGeometry(0.009, 0.03, 4, 8), M.soft(0x222222), x + 0.033, -0.01, 0));
    const gl = grp(glove(0.06), glove(0.075)); gl.children[1].position.z = 0.02; gl.rotation.x = -Math.PI / 2; gl.position.set(0.02, -0.035, 0);
    return grp(beanie, gl);
  },
  sun: () => {
    const cloth = M.soft(0xd8c9a3);
    const hat = grp(mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.06, 28), cloth), mesh(lathe([[0.065, 0], [0.105, -0.018], [0.107, -0.02], [0.065, -0.004]], 32), cloth, 0, -0.028, 0));
    hat.children[1].material.side = THREE.DoubleSide;
    const lens = (x) => { const l = mesh(new THREE.SphereGeometry(0.024, 18, 12), M.plastic(0x101418, 0.05), x, 0, 0); l.scale.set(1.2, 0.85, 0.25); return l; };
    const gl = grp(lens(-0.032), lens(0.032), mesh(new THREE.BoxGeometry(0.02, 0.004, 0.004), M.plastic(0x222222), 0, 0.01, 0));
    for (const s of [-1, 1]) gl.add(mesh(new THREE.BoxGeometry(0.003, 0.004, 0.12), M.plastic(0x222222), s * 0.06, 0.008, -0.06));
    gl.position.set(0, 0.044, 0.045); gl.rotation.x = -0.12; // brillerne ligger oven på hatten
    return grp(hat, gl);
  },
  spare: () => {
    const g = grp(mesh(softBox(0.24, 0.035, 0.18, 0.016, 0.8, { wrinkle: 0.003, seed: 7 }), M.soft(0x8a8f86)), mesh(softBox(0.22, 0.03, 0.16, 0.014, 0.8, { wrinkle: 0.003, seed: 8 }), M.soft(0x3b4a5a), 0, 0.032, 0));
    for (const [x, c] of [[-0.05, 0x6b5a4a], [0.05, 0x6b5a4a]]) { const s = mesh(new THREE.CapsuleGeometry(0.025, 0.04, 6, 14), M.soft(c), x, 0.07, 0.02); s.rotation.z = Math.PI / 2; g.add(s); }
    g.position.y = -0.04; return grp(g);
  },
  camp: () => { const g = grp(mesh(softBox(0.24, 0.04, 0.18, 0.018, 0.8, { wrinkle: 0.003, seed: 9 }), M.soft(0x5a4a6a)), mesh(softBox(0.24, 0.035, 0.17, 0.016, 0.8, { wrinkle: 0.003, seed: 10 }), M.soft(0x2b2b2b), 0, 0.037, 0)); g.position.y = -0.02; return g; },
  sandals: () => {
    const sole = (x, r) => {
      const s = new THREE.Shape(); s.absellipse(0, 0, 0.045, 0.12, 0, Math.PI * 2);
      const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), M.rubber(0x2b2b2b), x, 0, 0); m.rotation.x = -Math.PI / 2;
      const g = grp(m);
      for (const z of [-0.03, 0.05]) { const st = mesh(new THREE.TorusGeometry(0.045, 0.006, 6, 20, Math.PI), M.strap(), x, 0.022, z); st.scale.set(1, 0.6, 1); g.add(st); }
      g.rotation.y = r; return g;
    };
    return grp(sole(-0.05, 0.05), sole(0.05, -0.05));
  },
  gaiters: () => { const g = grp(mesh(softBox(0.2, 0.04, 0.12, 0.016, 0.8), M.fab(0x1f1f1f, 1)), mesh(new THREE.BoxGeometry(0.2, 0.006, 0.014), M.plastic(0xe8c21a), 0, 0.022, 0.03)); return g; },
  spikes: () => {
    const g = grp(); const ring = mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 32), M.rubber(0xd2552f)); ring.scale.set(0.75, 1.2, 1); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, t = mesh(new THREE.ConeGeometry(0.005, 0.016, 6), M.metal(0xbfc3c7), Math.cos(a) * 0.04, -0.012, Math.sin(a) * 0.07); t.rotation.x = Math.PI; g.add(t); }
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.006, 0.0015, 4, 10), M.metal(0xbfc3c7), -0.03 + i * 0.012, -0.004, 0));
    return g;
  },
  firstaid: () => {
    const g = grp(mesh(softBox(0.16, 0.1, 0.07, 0.025, 0.9, { wrinkle: 0.0015, seed: 11 }), M.fab(0xd7322c, 1)));
    const hl = mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16, Math.PI), M.strap(), 0, 0.05, -0.0); g.add(hl);
    const patch = mesh(new THREE.PlaneGeometry(0.06, 0.06), M.tex(crossTex(), 0.7), 0, 0.005, 0.0395); g.add(patch);
    const zip = new THREE.CatmullRomCurve3([V3(-0.075, 0.03, 0.02), V3(0, 0.052, 0.022), V3(0.075, 0.03, 0.02)]);
    g.add(mesh(new THREE.TubeGeometry(zip, 20, 0.0025, 6), M.plastic(0x222222)), mesh(new THREE.BoxGeometry(0.006, 0.016, 0.003), M.metal(0x9aa0a6), 0.05, 0.035, 0.03));
    return g;
  },
  lamp: () => {
    const bm = M.tex(labelTex('', '#2d2d2d', '#fff', { stripe: '#8fd18a' }), 0.85); bm.side = THREE.DoubleSide;
    const band = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 48, 1, true), bm); band.scale.set(1, 1, 0.85);
    const buckleL = mesh(hardBox(0.02, 0.02, 0.006, 0.003), M.plastic(0x1a1a1a), -0.075, 0, -0.01); buckleL.rotation.y = Math.PI / 2;
    const housing = mesh(hardBox(0.06, 0.035, 0.028, 0.01), M.plastic(0x2b2b2b, 0.35), 0, 0, 0.078);
    const bezel = mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 24), M.metal(0x9aa0a6), -0.01, 0, 0.093);
    const lens = mesh(new THREE.CircleGeometry(0.012, 24), M.glow(0xfff6d0), -0.01, 0, 0.0925);
    const red = mesh(new THREE.CircleGeometry(0.004, 12), M.glow(0xff3a2a), 0.016, 0.004, 0.0925);
    const btn = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 12), M.plastic(0xe0782c), 0.012, 0.019, 0.08);
    return grp(band, buckleL, housing, bezel, lens, red, btn);
  },
  map: () => {
    const m = grp(mesh(new THREE.BoxGeometry(0.12, 0.012, 0.2), M.plastic(0xe8e1cc, 0.9)));
    const face = mesh(new THREE.PlaneGeometry(0.12, 0.2), M.tex(mapTex(), 0.85), 0, 0.0065, 0); face.rotation.x = -Math.PI / 2; m.add(face);
    const base = mesh(hardBox(0.055, 0.004, 0.1, 0.006), M.clear(0xdfeff7, 0.6), 0.01, 0.012, 0.02); base.rotation.x = -Math.PI / 2; base.rotation.z = 0.3;
    const bez = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 32), M.plastic(0x222222), 0.012, 0.018, 0.0);
    const dial = mesh(new THREE.CircleGeometry(0.019, 32), M.clear(0xffffff, 0.5), 0.012, 0.0225, 0); dial.rotation.x = -Math.PI / 2;
    const needle = grp(mesh(new THREE.ConeGeometry(0.004, 0.017, 4), M.glow(0xd7322c), 0, 0, -0.008), mesh(new THREE.ConeGeometry(0.004, 0.017, 4), M.plastic(0xffffff), 0, 0, 0.008));
    needle.children[0].rotation.x = -Math.PI / 2; needle.children[1].rotation.x = Math.PI / 2; needle.position.set(0.012, 0.023, 0); needle.rotation.y = 0.6;
    return grp(m, base, bez, dial, needle);
  },
  money: () => {
    const pass = mesh(hardBox(0.088, 0.125, 0.008, 0.004), M.plastic(0x6e1f2a, 0.7)); pass.rotation.x = -Math.PI / 2;
    const emb = mesh(new THREE.CircleGeometry(0.014, 24), M.metal(0xd4af37, 0.4), 0, 0.0045, 0.01); emb.rotation.x = -Math.PI / 2;
    const card = mesh(hardBox(0.085, 0.054, 0.002, 0.003), M.plastic(0x2d6fb3, 0.3), 0.02, 0.006, -0.03); card.rotation.set(-Math.PI / 2, 0, 0.25);
    const bag = mesh(softBox(0.12, 0.02, 0.16, 0.008, 0.6), M.clear(0xe6f2ff, 0.25), 0, 0.002, 0);
    return grp(pass, emb, card, bag);
  },
  midge: () => {
    const spray = grp(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 20), M.tex(labelTex('SMIDGE', '#eef2f2', '#2d86c9', { font: 'bold 38px system-ui' }), 0.4)), mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.02, 16), M.plastic(0x2d86c9), 0, 0.06, 0), mesh(new THREE.BoxGeometry(0.008, 0.006, 0.012), M.plastic(0x2d86c9), 0, 0.072, 0.008));
    spray.position.set(0.05, 0, 0);
    const net = mesh(softBox(0.08, 0.05, 0.08, 0.025, 1), M.mesh(0x1d2520), -0.03, -0.022, 0);
    return grp(spray, net);
  },
  sunscreen: () => { const t = grp(mesh(lathe([[0.001, 0], [0.018, 0], [0.019, 0.01], [0.02, 0.11], [0.006, 0.13], [0.001, 0.13]], 24), M.tex(labelTex('SPF 50', '#f6a623', '#fff', { font: 'bold 40px system-ui' }), 0.4)), mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 20), M.plastic(0xffffff), 0, -0.01, 0)); t.scale.set(1, 1, 0.55); t.position.y = -0.06; return grp(t); },
  phone: () => {
    const body = mesh(hardBox(0.072, 0.15, 0.008, 0.01), M.plastic(0x1a1d20, 0.25));
    const scr = mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshStandardMaterial({ map: screenTex(), emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 0.6, roughness: 0.1 }), 0, 0, 0.0042);
    const cam = mesh(hardBox(0.025, 0.025, 0.003, 0.006), M.plastic(0x2a2d30, 0.2), -0.018, 0.054, -0.0055);
    return grp(body, scr, cam);
  },
  power: () => {
    const pb = mesh(hardBox(0.07, 0.13, 0.022, 0.008), M.plastic(0x30363b, 0.5));
    const g = grp(pb); for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CircleGeometry(0.0025, 10), M.glow(i < 3 ? 0x8fd18a : 0x334033), -0.012 + i * 0.008, -0.05, 0.0112));
    const pts = []; for (let t = 0; t < 1; t += 0.02) pts.push(V3(0.06 + Math.cos(t * 30) * 0.018, -0.04 + t * 0.08, Math.sin(t * 30) * 0.018));
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0022, 6), M.plastic(0xeeeeee)));
    return g;
  },
  toilet: () => {
    const g = grp(mesh(softBox(0.2, 0.09, 0.08, 0.03, 0.9, { wrinkle: 0.002, seed: 12 }), M.fab(0x2f7f86, 1)));
    const zip = new THREE.CatmullRomCurve3([V3(-0.095, 0.035, 0), V3(0, 0.048, 0), V3(0.095, 0.035, 0)]);
    g.add(mesh(new THREE.TubeGeometry(zip, 20, 0.003, 6), M.plastic(0x1d1d1d)));
    const loop = mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 16, Math.PI), M.strap(), -0.105, 0.0, 0); loop.rotation.y = Math.PI / 2; g.add(loop);
    return g;
  },
  towel: () => {
    const g = grp(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 28, 1, true), M.soft(0x6fa8c9)));
    for (const s of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(0.045, 28), M.tex(spiral('#6fa8c9', '#4d86a6'), 0.95), 0, s * 0.1, 0); e.rotation.x = -s * Math.PI / 2; g.add(e); }
    g.rotation.z = Math.PI / 2; return grp(g);
  },
  trowel: () => {
    const s = new THREE.Shape(); s.moveTo(-0.025, 0); s.lineTo(0.025, 0); s.lineTo(0.03, 0.09); s.quadraticCurveTo(0, 0.13, -0.03, 0.09); s.lineTo(-0.025, 0);
    const blade = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false }), M.plastic(0xe0782c, 0.5)); blade.rotation.x = -Math.PI / 2;
    const handle = mesh(hardBox(0.022, 0.07, 0.008, 0.006), M.plastic(0xe0782c, 0.5), 0, 0.005, 0.035); handle.rotation.x = -Math.PI / 2;
    const roll = grp(mesh(lathe([[0.012, -0.05], [0.05, -0.05], [0.05, 0.05], [0.012, 0.05], [0.012, -0.05]], 28), M.soft(0xf6f6f2))); roll.position.set(0.09, 0.05, -0.02);
    return grp(blade, handle, roll);
  },
  sitpad: () => { const g = grp(); for (let i = 0; i < 4; i++) g.add(mesh(softBox(0.3, 0.012, 0.075, 0.005, 0.5), M.plastic(i % 2 ? 0xc9c9c9 : 0xe8c21a, 0.7), 0, i * 0.013, 0)); return g; }
};
function bottle() {
  const body = mesh(lathe([[0.001, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.17], [0.032, 0.19], [0.027, 0.2], [0.027, 0.205]], 32), M.clear(0x5aa9e6, 0.42));
  const water = mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.13, 28), M.clear(0x2f86c9, 0.4), 0, 0.07, 0);
  const capM = M.plastic(0x1f2a33, 0.5); capM.bumpMap = canvasTex('knurl', 64, (g, n) => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); g.fillStyle = '#d0d0d0'; for (let x = 0; x < n; x += 4) g.fillRect(x, 0, 2, n); }, { srgb: false, repeat: 6 }); capM.bumpScale = 2;
  const cap = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.026, 40), capM, 0, 0.215, 0);
  const marks = mesh(new THREE.CylinderGeometry(0.0405, 0.0405, 0.14, 40, 1, true, 2.4, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex('marks', 128, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#ffffff'; for (let y = 6; y < n; y += 12) g.fillRect(n * 0.2, y, y % 24 === 6 ? n * 0.6 : n * 0.35, 2); g.font = 'bold 14px system-ui'; g.fillText('1000', n * 0.2, 14); g.fillText('500', n * 0.2, n * 0.55); }), transparent: true, depthWrite: false }), 0, 0.09, 0);
  const loop = mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 16), M.plastic(0x1f2a33), 0.035, 0.222, 0); loop.rotation.y = Math.PI / 2;
  const g = grp(body, water, cap, loop, marks); g.position.y = -0.115; return grp(g);
}
function foldedTop(color, { zip, hood, collar, legs, soft } = {}) {
  const mat = soft ? M.soft(color) : M.fab(color, 1), seed = color % 97;
  const g = grp(mesh(softBox(0.24, 0.05, 0.19, 0.02, 0.9, { wrinkle: 0.004, seed }), mat));
  g.add(mesh(softBox(0.22, 0.02, 0.17, 0.01, 0.8, { wrinkle: 0.003, seed: seed + 1 }), mat, 0.006, 0.032, 0.004)); // øverste fold
  if (zip) {
    const zc = new THREE.CatmullRomCurve3([V3(0.03, 0.043, -0.09), V3(0.028, 0.045, 0), V3(0.03, 0.043, 0.09)]);
    g.add(mesh(band(zc, 0.009, 0.002, V3(1, 0, 0)), M.tex(zipTex(), 0.5)));
    g.add(zipPull(0.03, 0.046, 0.06));
  }
  if (hood) { const h = mesh(new THREE.CapsuleGeometry(0.022, 0.12, 6, 18), mat, 0, 0.05, -0.07); h.rotation.z = Math.PI / 2; h.geometry = wrinkleRadial(h.geometry, 0.002, 4); g.add(h); }
  if (collar) { const c = mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 28, Math.PI), mat, 0, 0.045, -0.08); c.rotation.x = -Math.PI / 2; g.add(c); }
  if (legs) for (const x of [-0.06, 0.06]) g.add(mesh(new THREE.BoxGeometry(0.003, 0.002, 0.18), M.plastic(0x101820), x, 0.044, 0));
  const sl = mesh(wrinkleRadial(new THREE.CapsuleGeometry(0.018, 0.17, 6, 18), 0.0025, seed + 2), mat, -0.01, 0.052, 0.02); sl.rotation.set(Math.PI / 2, 0, 0); sl.rotation.z = 0.9; sl.scale.set(1, 1, 0.55); g.add(sl);
  const cuff = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 18), soft ? mat : M.fab(new THREE.Color(color).multiplyScalar(0.6), 1), -0.08, 0.052, 0.085); cuff.rotation.set(Math.PI / 2, 0, 0.9); g.add(cuff);
  return g;
}
function zipPull(x, y, z) { // lynlåstrækker med snor
  const tab = mesh(hardBox(0.008, 0.02, 0.003, 0.002), M.metal(0x8f9499, 0.35), x, y, z); tab.rotation.x = -Math.PI / 2;
  const cord = mesh(new THREE.TorusGeometry(0.008, 0.0016, 6, 14), M.plastic(0x1b1d1f, 0.6), x, y, z + 0.018); cord.rotation.x = -Math.PI / 2; cord.scale.set(0.6, 1.4, 1);
  return grp(tab, cord);
}

// dims: pladsen [b,h,d]. Bløde ting bygges præcis til den; hårde ting har deres egne mål.
export function makeItem(id, fallbackColor, dims, L) {
  const obj = SOFTM[id] && dims ? SOFTM[id](...dims) : HARDM[id] ? HARDM[id](L) : B[id] ? B[id]() : mesh(softBox(0.12, 0.08, 0.08, 0.02, 0.8), M.fab(fallbackColor || 0x999999, 1));
  // hver ting får sine egne materialer, så den kan tones ned for sig
  obj.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.userData = { ...o.material.userData }; } });
  return obj;
}
// en hård tings rigtige mål, målt på modellen og lagt fladt ned (det, der skal stå op, bliver stående)
const sizes = new Map(), STAND = new Set(['stove', 'pot', 'food', 'lunch', 'filter', 'power', 'map', 'money', 'spikes', 'bottle1', 'bottle2', 'trowel']);
export function itemSize(it) {
  const k = `${it.id}|${it.L}`; if (sizes.has(k)) return sizes.get(k);
  const o = makeItem(it.id, 0, null, it.L), s = new THREE.Box3().setFromObject(o).getSize(V3(0, 0, 0)); o.traverse((q) => q.geometry && q.geometry.dispose());
  const r = STAND.has(it.id) ? [s.x, s.y, s.z] : (([a, b, c]) => [c, a, b])([s.x, s.y, s.z].sort((a, b) => a - b)); sizes.set(k, r); return r;
}

// placér en model i en plads: drej, så den længste side følger pladsens længste side, og skalér, så den fylder
const Q = Math.PI / 2, ROTS = [[0, 0, 0, [0, 1, 2]], [0, 0, Q, [1, 0, 2]], [0, Q, 0, [2, 1, 0]], [Q, 0, 0, [0, 2, 1]], [Q, Q, 0, [1, 2, 0]], [Q, 0, Q, [2, 0, 1]]];
export function fitInto(obj, dims, fill = 0.94, keep = false) { // keep: tingen vender allerede rigtigt
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(V3(0, 0, 0)), c = box.getCenter(V3(0, 0, 0));
  obj.position.sub(c);
  const inner = grp(obj);
  let best = null;
  for (const [rx, ry, rz, map] of keep ? ROTS.slice(0, 1) : ROTS) {
    const s = [size.x, size.y, size.z], k = Math.min(dims[0] / s[map[0]], dims[1] / s[map[1]], dims[2] / s[map[2]]);
    if (!best || k > best.k) best = { k, r: [rx, ry, rz] };
  }
  const k = Math.min(1, best.k * fill); // vis i virkelig størrelse; kun mindre, hvis den ikke kan være der
  inner.rotation.set(...best.r); inner.scale.setScalar(k);
  const outer = grp(inner); outer.userData.fitScale = k; outer.userData.maxDim = Math.max(size.x, size.y, size.z);
  return outer;
}

export function makeGround(P) {
  const m = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }), 0, -0.169, P.D / 2 - 0.04);
  m.rotation.x = -Math.PI / 2; m.scale.set(P.W * 2.6, P.D * 3.2, 1);
  // svagt lys podie under rygsækken, så den står på noget
  const pod = mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: canvasTex('podium', 256, (g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(210,235,220,.16)'); gr.addColorStop(0.6, 'rgba(210,235,220,.06)'); gr.addColorStop(1, 'rgba(210,235,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); }, { srgb: false }), transparent: true, depthWrite: false }), 0, -0.171, P.D / 2);
  pod.rotation.x = -Math.PI / 2; pod.scale.setScalar(Math.max(P.W, P.D) * 2.4);
  const grpG = new THREE.Group(); grpG.add(pod, m); return grpG;
}

// blødt omgivelseslys til refleksioner (plast, metal) – lavet af en simpel himmel
export function makeEnv(renderer) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16), col = [], p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) / 10 + 1) / 2; const c = new THREE.Color().lerpColors(new THREE.Color(0x26332c), new THREE.Color(0xe8f0ea), Math.pow(t, 1.4)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(-4, 6, 4); lamp.lookAt(0, 0, 0); s.add(lamp);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(s, 0.04).texture; pm.dispose(); return tex;
}
