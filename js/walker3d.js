// R-OUT: vandreren på stien. En lille figur med din rygsæk fra pakkeguiden. Går, når du bevæger dig langs ruten.
import * as THREE from './vendor/three.module.min.js';
import { Cloth, sweep, noise, crease, weaveC, weaveN } from './pack-cloth.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), { PI, sin, cos, max, min } = Math;
const BAG = { trek: { c: 0x2463b0, W: 0.33, H: 0.62, D: 0.25, lid: true, mat: true }, light: { c: 0x3f8a5a, W: 0.3, H: 0.6, D: 0.22, roll: true, mat: true }, day: { c: 0xc8442e, W: 0.28, H: 0.46, D: 0.17 } };

export function createWalker() {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body); group.visible = false;
  const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), cloth = (c) => new THREE.MeshLambertMaterial({ color: c, map: weaveC(), vertexColors: true });
  const mesh = (g, m, p, parent = body) => { const q = new THREE.Mesh(g, m); if (p) q.position.set(...p); q.frustumCulled = false; parent.add(q); return q; };
  const limb = (pts, w, m, parent) => mesh(sweep(pts.map((p) => ({ p: V3(...p), n: V3(0, 0, 1) })), typeof w === 'function' ? w : () => w, typeof w === 'function' ? w : () => w, { n: 10, k: 10, pow: 1, caps: true }), m, null, parent);
  const jacket = mat(0xd9552c), jacketD = mat(0xa83c1c), pants = mat(0x39424a), boot = mat(0x4a3323), sole = mat(0x1d1b19), skin = mat(0xd9a583), hat = mat(0x274866), dark = mat(0x23282c), metal = mat(0xa9afb4);
  // krop: figuren kigger mod -z (fremad), rygsækken sidder på +z
  const torso = new Cloth({ a: 0.185, b: 0.115, r: 0.1, height: 0.62, rb: 0.05, rt: 0.09, at: [0, 0.86, -0.115], field: (s, h) => (crease(s * 9, h * 11) - 0.5) * 0.012 + (noise(s * 12, h * 9) - 0.5) * 0.01, shape: (q) => { const v = q.y / 0.62; q.x *= 0.92 + 0.16 * sin(PI * min(1, v * 0.9)); } });
  mesh(torso.patch(-torso.half, torso.half, 0, torso.len, 40, 18), jacket.clone()); mesh(torso.cap(true, 30, 3), jacket.clone()); body.children.forEach((m) => { m.material.vertexColors = true; });
  mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.1, 12), skin, [0, 1.5, 0.0]); mesh(new THREE.TorusGeometry(0.075, 0.028, 8, 18), jacketD, [0, 1.475, 0]).rotation.x = PI / 2;
  const head = new THREE.Group(); head.position.set(0, 1.62, -0.012); body.add(head);
  const hg = new THREE.SphereGeometry(0.104, 20, 16); hg.scale(0.88, 1.12, 0.98); mesh(hg, skin, null, head); const nose = mesh(new THREE.SphereGeometry(0.018, 8, 6), skin, [0, -0.005, -0.104], head); nose.scale.set(0.8, 1.1, 1);
  for (const k of [-1, 1]) mesh(new THREE.SphereGeometry(0.02, 8, 6), skin, [k * 0.092, 0, 0.005], head);
  const beanie = new THREE.Group(); head.add(beanie); const bg = new THREE.SphereGeometry(0.115, 24, 12, 0, 2 * PI, 0, PI * 0.5), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const a = Math.atan2(bp.getZ(i), bp.getX(i)), k = 1 + 0.02 * sin(a * 14); bp.setX(i, bp.getX(i) * k); bp.setZ(i, bp.getZ(i) * k); } bg.scale(0.94, 1.02, 1.02); bg.computeVertexNormals(); mesh(bg, hat, [0, 0.022, 0], beanie); const rim = mesh(new THREE.TorusGeometry(0.104, 0.02, 8, 24), mat(0x1d3850), [0, 0.03, 0], beanie); rim.rotation.x = PI / 2; rim.scale.set(0.96, 1.04, 1.5);
  const sunhat = new THREE.Group(); head.add(sunhat); mesh(new THREE.CylinderGeometry(0.095, 0.108, 0.09, 20), mat(0xcdbb8e), [0, 0.085, 0], sunhat); mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.012, 24), mat(0xc2af80), [0, 0.042, 0], sunhat);
  // ben og arme med led
  const leg = (k) => { const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(); hip.position.set(k * 0.09, 0.9, 0); knee.position.y = -0.43; foot.position.y = -0.4; body.add(hip); hip.add(knee); knee.add(foot); limb([[0, 0.03, 0], [0, -0.2, 0], [0, -0.45, 0]], (u) => 0.17 - 0.045 * u, pants, hip); limb([[0, 0.03, 0], [0, -0.2, 0.012], [0, -0.35, 0]], (u) => 0.125 - 0.02 * u, pants, knee); limb([[0, 0.12, 0], [0, 0.0, 0]], 0.115, boot, foot); const b = mesh(new THREE.SphereGeometry(0.06, 14, 10), boot, [0, -0.025, -0.05], foot); b.scale.set(0.85, 0.8, 1.9); const s = mesh(new THREE.BoxGeometry(0.1, 0.025, 0.25), sole, [0, -0.063, -0.05], foot); s.scale.x = 0.95; return { hip, knee, foot }; };
  const arm = (k) => { const sh = new THREE.Group(), el = new THREE.Group(); sh.position.set(k * 0.205, 1.4, 0); el.position.y = -0.28; body.add(sh); sh.add(el); limb([[k * -0.02, 0.03, 0], [0, -0.12, 0], [0, -0.29, 0]], (u) => 0.125 - 0.025 * u, jacket, sh); limb([[0, 0.02, 0], [0, -0.13, 0], [0, -0.24, 0]], (u) => 0.1 - 0.02 * u, jacket, el); mesh(new THREE.SphereGeometry(0.045, 12, 8), dark, [0, -0.27, 0], el); const pole = new THREE.Group(); pole.position.y = -0.27; el.add(pole); mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.12, 8), dark, [0, 0.0, 0], pole); mesh(new THREE.CylinderGeometry(0.008, 0.006, 1.0, 6), metal, [0, -0.52, 0], pole); mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.008, 10), dark, [0, -0.94, 0], pole); return { sh, el, pole }; };
  const LL = leg(-1), LR = leg(1), AL = arm(-1), AR = arm(1);
  // rygsækken
  const pack = new THREE.Group(); body.add(pack);
  function buildPack(id) {
    pack.clear(); const P = BAG[id] || BAG.trek, { W, H, D } = P, main = new THREE.Color(P.c), side = main.clone().lerp(new THREE.Color(0x141c26), 0.55), coal = new THREE.Color(0x2b3035), y0 = P.H > 0.5 ? 0.86 : 0.98; pack.position.set(0, y0, 0.125);
    const add = (g, c) => mesh(g, cloth(c), null, pack), F = (s, h) => (crease(s * 10 + 3, h * 14) - 0.5) * 0.014 + (noise(s * 10, h * 9) - 0.5) * 0.02;
    const b = new Cloth({ a: W / 2, b: D / 2, r: min(0.07, D * 0.3), height: H, rb: 0.05, rt: 0.06, field: F, shape: (q) => { if (P.roll) { const k = max(0, q.y / H - 0.78) / 0.22; q.z = q.z + (D * 0.4 - q.z) * k * 0.7; } } }), sm = W / 2 - 0.01;
    add(b.patch(-sm, sm, 0.12, b.len, 16, 26), main); add(b.patch(sm, b.half, 0.12, b.len, 16, 26), side); add(b.patch(-b.half, -sm, 0.12, b.len, 16, 26), side); add(b.patch(-b.half, b.half, 0, 0.12, 44, 6), coal); add(b.cap(true, 30, 3), side); add(b.cap(false, 30, 2), coal);
    add(b.patch(-W * 0.34, W * 0.34, b.h(H * 0.14), b.h(H * 0.58), 16, 14, { off: (u, v) => 0.004 + 0.045 * Math.pow(max(0, sin(PI * u)), 0.4) * min(1, v * 6) }), main.clone().lerp(new THREE.Color(0x343d45), 0.8));
    const strap = mat(0x1b1f23), line = (pts, w) => mesh(sweep(pts.map(([x, y, z, a = 0, c = 0, e = 1]) => ({ p: V3(x, y, z), n: V3(a, c, e).normalize() })), w, 0.006, { n: 14, k: 6, pow: 0.4 }), strap, null, pack);
    for (const k of [-1, 1]) { const f = [0.95, 0.8, 0.66].map((t) => { const q = b.p(k * W * 0.25, b.h(H * t) , 0.008); return [q.x, q.y, q.z]; }); line(f, 0.022); line([[k * 0.1, H * 0.86, 0.0, 0, 1, 0], [k * 0.12, H * 0.93, -0.12, 0, 1, 0], [k * 0.125, H * 0.78, -0.235, 0, 0, -1], [k * 0.13, H * 0.5, -0.245, 0, 0, -1], [k * 0.17, H * 0.3, -0.12, k, 0, 0]], 0.055); mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 12), mat(0x7fc0ea, { transparent: true, opacity: 0.8 }), [k * (W / 2 + 0.035), 0.15, D * 0.5], pack); }
    if (P.lid) { const l = new Cloth({ a: W * 0.52, b: D / 2 + 0.025, r: 0.07, height: 0.12, rb: 0.03, rt: 0.045, at: [0, H - 0.02, -0.02], field: F }); add(l.patch(-l.half, l.half, 0, l.len, 44, 10), main); add(l.cap(true, 40, 6, { dome: 0.02 }), side); }
    if (P.roll) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, W * 1.02, 12), cloth(side), [0, H + 0.01, D * 0.4], pack); r.rotation.z = PI / 2; r.material.vertexColors = false; }
    if (P.mat) { const r = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.52, 18), mat(0xd3ab22), [0, -0.08, D / 2], pack); r.rotation.z = PI / 2; for (const k of [-1, 1]) { const q = mesh(new THREE.TorusGeometry(0.073, 0.007, 6, 20), strap, [k * 0.1, -0.08, D / 2], pack); q.rotation.y = PI / 2; } }
  }
  let packId = null, phase = 0, lastD = null, go = 0, lastT = 0;
  const api = {
    group,
    dress({ pack: p = 'trek', warm = true, rain = false }) { if (p !== packId) { packId = p; buildPack(p); } beanie.visible = warm; sunhat.visible = !warm; jacket.color.set(rain ? 0x2f7f86 : 0xd9552c); jacketD.color.set(rain ? 0x1f5a60 : 0xa83c1c); body.children[0].material.color.copy(jacket.color); body.children[1].material.color.copy(jacket.color); },
    // sted, retning (grader), gået afstand i meter, størrelse
    set(p, heading, dist, s) {
      const now = performance.now(), dt = min(0.2, (now - lastT) / 1000); lastT = now; const mv = lastD == null ? 0 : dist - lastD; lastD = dist;
      const moving = Math.abs(mv) > 0.004 ? 1 : 0; go += (moving - go) * min(1, dt * 6 + 0.02);
      phase += Math.abs(mv) > 6 ? 0 : min(Math.abs(mv) / (0.75 * s) * PI, dt * 11); // skridt på ca. 75 cm; benene løber aldrig løbsk i hurtig fart
      const a = sin(phase) * 0.52 * go, br = sin(now / 900) * 0.006;
      group.position.copy(p); group.scale.setScalar(s); group.rotation.y = -heading * PI / 180;
      const L = (l, q, ph) => { l.hip.rotation.x = q; l.knee.rotation.x = -(0.1 + 0.75 * max(0, sin(ph + 0.9))) * go - 0.04; l.foot.rotation.x = -l.hip.rotation.x * 0.4 - l.knee.rotation.x * 0.45; };
      L(LL, a, phase + PI / 2); L(LR, -a, phase + 1.5 * PI);
      const A = (r, q) => { r.sh.rotation.x = 0.12 - q * 0.75; r.el.rotation.x = 0.95 + q * 0.25; r.pole.rotation.x = -(r.sh.rotation.x + r.el.rotation.x) - 0.3 * go; }; A(AL, a); A(AR, -a); AL.sh.rotation.z = -0.12; AR.sh.rotation.z = 0.12;
      body.position.y = 0.035 + Math.abs(cos(phase)) * 0.03 * go - 0.02 * go + br; body.rotation.x = -0.05 - 0.035 * go; body.rotation.z = sin(phase) * 0.018 * go; head.rotation.y = sin(now / 4300) * 0.25 * (1 - go);
    }
  };
  api.dress({}); return api;
}
