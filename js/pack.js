// R-OUT pakkeguide med 3D-rygsæk. Indlæses først, når man åbner guiden.
import * as THREE from './vendor/three.module.min.js';
import { SHOP, SUGGEST as BUY, shopUrl } from './pack-shop.js';
import { makeItem, itemSize, fitInto, makeGround, makeEnv } from './pack-models.js';
import { makeBag } from './pack-bags.js';
import { tieStraps } from './pack-items.js';
import { layout } from './pack-layout.js';
import { STAYS, SEASONS, WEATHER, PACKS, ZONES, CATS, ITEMS, LUGGAGE_EXTRA, CLOTHING } from './pack-data.js';

const STANDS = new Set(['food', 'lunch', 'filter', 'power', 'map', 'money', 'pot', 'stove', 'bottle1', 'bottle2']);
const KEY = 'r-out:pack';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const val = (v, s) => (typeof v === 'function' ? v(s) : v);
const kg = (g) => (g / 1000).toFixed(1).replace('.', ',');

function defaultSeason() { const m = new Date().getMonth(); return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; }
function load() {
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  const season = st.season || defaultSeason();
  return { stay: st.stay || 'mixed', season, wx: new Set(st.wx || (season === 'summer' ? ['rain', 'midges'] : ['rain'])), pack: st.pack || 'trek',
    body: st.body || 80, toggle: st.toggle || {}, place: st.place || {}, xray: false }; // røntgen starter altid slået fra
}
function save(S) { try { const { xray, ...rest } = S; localStorage.setItem(KEY, JSON.stringify({ ...rest, wx: [...S.wx] })); } catch (e) {} }
const SUGGEST = { tent: 'trek', mixed: 'trek', hut: 'light', hotel: 'light', baggage: 'day' };

// ---------- placering og vægt ----------
function zoneBoxes(pk) { // kasser i meter: [x0,x1,y0,y1,z0,z1]
  const P = PACKS[pk], { W, H, D } = P, out = {};
  const inner = (f) => [[-W / 2 + (f.x ? f.x[0] * W : 0.012), f.x ? -W / 2 + f.x[1] * W : W / 2 - 0.012, f.y[0] * H + 0.012, f.y[1] * H - 0.006, (f.z ? f.z[0] : 0) * D + 0.012, (f.z ? f.z[1] : 1) * D - 0.012]];
  for (const [id, f] of Object.entries(P.zones)) out[id] = inner(f);
  if (P.ext.includes('lid')) out.lid = P.toppocket ? [[-W * 0.32, W * 0.32, H * 0.84, H * 0.98, D, D + 0.035]] : [[-W * 0.44, W * 0.44, H + 0.01, H + 0.1, -0.005, D + 0.03]];
  if (P.ext.includes('front')) out.front = [[-W * 0.36, W * 0.36, H * 0.14, H * (P.lid ? 0.66 : 0.78), D + 0.006, D + (P.lid ? 0.05 : 0.065)]];
  if (P.ext.includes('side')) { const h = Math.min(0.26, H * 0.48); out.side = [[-W / 2 - 0.075, -W / 2 - 0.006, 0.015, h, D * 0.12, D * 0.88], [W / 2 + 0.006, W / 2 + 0.075, 0.015, h, D * 0.12, D * 0.88]]; }
  if (P.ext.includes('hip')) out.hip = [[-W / 2 - 0.09, -W / 2 - 0.02, 0.035, 0.11, -0.14, -0.06], [W / 2 + 0.02, W / 2 + 0.09, 0.035, 0.11, -0.14, -0.06]];
  if (P.ext.includes('shoulder')) out.shoulder = [[W * 0.18, W * 0.36, H * 0.6, H * 0.76, -0.24, -0.2]];
  // udvendigt: under bunden, holdt af to remme – bredere end rygsækken, så et skumunderlag kan sidde der i fuld længde
  if (P.ext.includes('outside')) out.outside = [[-0.29, 0.29, -0.165, -0.005, D * 0.5 - 0.085, D * 0.5 + 0.085]];
  return out;
}
const boxVolL = (b) => (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) * 1000;

function dimsFor(it, bw, bh, bd) {
  const V = it.L / 1000, c = Math.cbrt(V);
  if (it.shape === 'cyl') { let len = Math.min(bw * 0.94, Math.max(0.14, c * 1.9)), dia = Math.sqrt(V / len * 4 / Math.PI); if (dia > bd * 0.95) { dia = bd * 0.95; len = Math.min(bw * 0.98, V / (Math.PI / 4 * dia * dia)); } return [len, dia, dia]; }
  if (it.shape === 'bottle') { const dia = Math.min(bw * 0.92, bd * 0.92, Math.max(0.06, c * 0.95)); return [dia, V / (Math.PI / 4 * dia * dia), dia]; }
  if (it.shape === 'flat') { const w = bw * 0.85, d = Math.min(bd * 0.9, 0.05); return [w, V / (w * d), d]; }
  const w = Math.min(bw * 0.96, c * 1.45), d = Math.min(bd * 0.96, c * 1.15); return [w, V / (w * d), d];
}
function layoutBox(its, b, z, pos) {
  // lag nedefra; små ting deler et lag side om side (højst 3), store ting får et lag for sig.
  // Lagene skaleres, så de fylder zonen – sådan ser en velpakket rygsæk ud.
  const bw = b[1] - b[0], bh = b[3] - b[2], bd = b[5] - b[4], area = bw * bd;
  const layers = []; let cur = null;
  for (const it of its) {
    const V = it.L / 1000;
    if (cur && cur.items.length < 3 && it.shape !== 'cyl' && !cur.items.some((x) => x.shape === 'cyl') && (cur.V + V) / area < 0.55 * bw / (cur.items.length + 1)) { cur.items.push(it); cur.V += V; }
    else { cur = { items: [it], V }; layers.push(cur); }
  }
  const used = layers.reduce((a, l) => a + l.V / area, 0), k = Math.min(bh / used, 2.2);
  let y = b[2];
  for (const l of layers) {
    const h = l.V / area * k; let x = b[0];
    for (const it of l.items) {
      const w = bw * (it.L / 1000) / l.V;
      let d = [w, h, bd];
      if (it.shape === 'bottle') d = [Math.min(w, bd), h, Math.min(w, bd)];
      if (it.shape === 'flat') d = [w * 0.9, h, Math.min(bd, 0.05)];
      pos[it.id] = { zone: z, c: [x + w / 2, y + h / 2, b[4] + d[2] / 2 + (it.shape === 'flat' ? 0 : (bd - d[2]) / 2)], d };
      x += w;
    }
    y += h;
  }
}

function compute(S) {
  const boxes = zoneBoxes(S.pack), cap = {};
  for (const [z, bs] of Object.entries(boxes)) cap[z] = bs.reduce((a, b) => a + boxVolL(b), 0) * (z === 'outside' ? 1.6 : z === 'bottom' ? 1.25 : ['core', 'mid', 'top'].includes(z) ? 1.15 : z === 'side' ? 1.3 : 0.95);
  const list = [], luggage = [], hidden = [];
  for (const it of ITEMS) {
    const u = it.use(S); if (!u) continue;
    const g = val(it.g, S), L = val(it.L, S);
    const on = S.toggle[it.id] !== undefined ? S.toggle[it.id] : u === 'on';
    const row = { ...it, g, L, on, base: u };
    if (u === 'bag') { (S.toggle[it.id] ? list : luggage).push(row); continue; }
    if (on) list.push(row); else hidden.push(row);
  }
  // tunge ting placeres først, så de får de bedste pladser
  const free = { ...cap }, place = {};
  const order = [...list].sort((a, b) => (b.id === 'bag') - (a.id === 'bag') || b.g / b.L - a.g / a.L); // soveposen har fast plads i bunden
  for (const it of order) {
    const want = S.place[it.id];
    const tries = [...(want && boxes[want] ? [want] : []), ...it.z.filter((z) => boxes[z]), 'mid', 'top', 'core', 'bottom', 'outside'].filter((z) => boxes[z]);
    let z = tries.find((t) => free[t] >= it.L * 0.9 || t === want) || tries[0];
    const inner = ['bottom', 'core', 'mid', 'top'].filter((t) => boxes[t]), room = inner.reduce((a, t) => a + Math.max(0, free[t]), 0);
    if (z === 'outside' && !want && it.z[0] !== 'outside' && room >= it.L * 0.8) { // pladsen inde i rygsækken bruges, før noget ryger udenpå
      z = inner.sort((a, b) => free[b] - free[a])[0]; let rest = it.L; for (const t of inner) { const q = Math.min(rest, Math.max(0, free[t])); free[t] -= q; rest -= q; } place[it.id] = z; continue;
    }
    free[z] -= it.L; place[it.id] = z;
  }
  // 3D-positioner: hver ting får en naturlig form og pakkes i rækker og lag i sin zone,
  // bagfra (mod ryggen) og nedefra. Er der for meget, skaleres zonens indhold ned, så det passer.
  const byZone = {};
  for (const it of list) (byZone[place[it.id]] = byZone[place[it.id]] || []).push(it);
  const { pos, under } = layout(PACKS[S.pack], byZone, itemSize);
  for (const z of ['hip', 'shoulder']) if (byZone[z]) { const bs = boxes[z], per = bs.map(() => []); byZone[z].sort((a, b) => b.g - a.g).forEach((it, i) => per[i % bs.length].push(it)); per.forEach((its, bi) => layoutBox(its, bs[bi], z, pos)); }
  // zonernes kasser og forklaringer følger det, der faktisk ligger der
  const at = {};
  for (const [z, its] of Object.entries(byZone)) {
    at[z] = [...its].sort((a, b) => b.L - a.L).map((it) => pos[it.id].c)[0];
    if (['bottom', 'core', 'mid', 'top', 'lid', 'front'].includes(z)) { const q = [9, -9, 9, -9, 9, -9]; for (const it of its) { const { c, d } = pos[it.id]; for (let i = 0; i < 3; i++) { q[i * 2] = Math.min(q[i * 2], c[i] - d[i] / 2); q[i * 2 + 1] = Math.max(q[i * 2 + 1], c[i] + d[i] / 2); } } boxes[z] = [q]; }
  }
  // tyngdepunkt (inkl. selve rygsækken)
  const P = PACKS[S.pack];
  let m = P.empty, cx = 0, cy = P.H * 0.45 * P.empty, cz = P.D * 0.45 * P.empty, total = P.empty;
  for (const it of list) { const c = pos[it.id].c, w = it.g; total += w; m += w; cx += c[0] * w; cy += c[1] * w; cz += c[2] * w; }
  const cog = [cx / m, cy / m, cz / m];
  const over = Object.entries(free).filter(([z, f]) => f < -0.4 && byZone[z]).map(([z]) => z);
  return { boxes, list, luggage, hidden, place, pos, cog, total, over, cap, at, under };
}

function balance(S, R) {
  const P = PACKS[S.pack], [x, y, z] = R.cog, fy = y / P.H, fz = z / P.D, tips = [];
  const heavyOut = R.list.filter((it) => it.g >= 300 && it.g / it.L > 150 && R.place[it.id] !== it.z.find((q) => R.boxes[q]) && ['front', 'outside'].includes(R.place[it.id]));
  if (heavyOut.length) tips.push(`${heavyOut.map((i) => i.n).join(', ')} ligger udenpå eller i frontlommen. Tungt yderst trækker dig bagover – flyt det ind mod ryggen.`);
  if (fz > 0.55) tips.push('Tyngdepunktet ligger langt fra ryggen. Flyt mad, vand og køkkengrej ind i zonen "Midt ved ryggen".');
  if (fy < 0.36) tips.push('Tyngdepunktet ligger lavt. Det tunge skal op i skulderbladshøjde – lad soveposen tage bunden.');
  if (fy > 0.8) tips.push('Rygsækken er toptung. Flyt tunge ting ned i midten.');
  if (Math.abs(x) > 0.035) tips.push(`Der er mere vægt i ${x < 0 ? 'venstre' : 'højre'} side. ${R.list.filter((it) => R.place[it.id] === 'side').length > 1 ? 'Fordel flaskerne i begge sidelommer.' : 'Læg noget tungt i den modsatte side af flasken, eller tag en flaske til hver side.'}`);
  if (R.list.filter((it) => R.place[it.id] === 'outside').length > 2) tips.unshift('Rygsækken er for lille til alt det her. Vælg en større rygsæk, eller lad noget blive hjemme.');
  if (R.over.length) tips.push(`For meget i ${R.over.map((z) => zoneName(S, z).toLowerCase()).join(' og ')} – noget af det er flyttet videre.`);
  const pct = R.total / (S.body * 1000) * 100;
  if (pct > 20) tips.push(`Rygsækken vejer ${Math.round(pct)} % af din kropsvægt. Tommelfingerreglen er højst omkring 20 % – se efter ting, der kan blive hjemme.`);
  const ok = !tips.length || (tips.length === 1 && pct > 20 && fz <= 0.55 && fy >= 0.36);
  return { ok: tips.length === 0, fy, fz, pct, tips };
}
const zoneName = (S, z) => (z === 'lid' && PACKS[S.pack].toppocket ? ZONES.lid.dayName : ZONES[z].name);

// ---------- 3D ----------
function rrectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function rbox(w, h, d, r) { // afrundet kasse centreret i (0,0,0)
  r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const g = new THREE.ExtrudeGeometry(rrectShape(w - 2 * r, h - 2 * r, r * 0.6), { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -(d - 2 * r) / 2); return g;
}

// bløde ting lægger sig efter underlaget: hvert punkt flyttes op eller ned efter højdekortet fra pakningen
function sagInto(holder, P0) {
  const { nw, nd, y } = P0.sag, [w, , d] = P0.d; if (!y.some((v) => Math.abs(v) > 0.004)) return;
  const at = (i, k) => y[Math.min(nd - 1, Math.max(0, k)) * nw + Math.min(nw - 1, Math.max(0, i))], v = new THREE.Vector3(); holder.updateMatrixWorld(true);
  holder.traverse((m) => {
    if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position, inv = m.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const a = (v.x / w + 0.5) * nw - 0.5, b = (v.z / d + 0.5) * nd - 0.5, i0 = Math.floor(a), k0 = Math.floor(b), fa = a - i0, fb = b - k0;
      v.y += (at(i0, k0) * (1 - fa) + at(i0 + 1, k0) * fa) * (1 - fb) + (at(i0, k0 + 1) * (1 - fa) + at(i0 + 1, k0 + 1) * fa) * fb; v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
  });
}

export async function openPack(host, opts = {}) {
  const S = load();
  host.innerHTML = `
  <div class="pk-head"><button class="pk-back" id="pkBack" aria-label="Tilbage">‹</button><div><h2>Pakkeguide</h2><p>Hvad skal med, og hvor skal det ligge?</p></div></div>
  <div class="pk-scroll" id="pkScroll">
    <div class="pk-set" id="pkSet"></div>
    <div class="pk-stage" id="pkStage">
      <canvas id="pkCanvas"></canvas>
      <div class="pk-badges"><div class="pk-badge" id="pkWeight"></div><div class="pk-badge" id="pkBal"></div></div>
      <div class="pk-tools">
        <button class="pk-tool" id="pkXray" title="Se ind i rygsækken">Åbn</button>
        <button class="pk-tool" id="pkZones" title="Vis zoner">Zoner</button>
        <button class="pk-tool" id="pkReset" title="Nulstil visning">↺</button>
      </div>
      <div class="pk-hint" id="pkHint">Træk for at dreje · knib for at zoome · tryk på en ting</div>
      <div class="pk-label" id="pkLabel" hidden></div>
      <svg class="pk-lines" id="pkLines"></svg><div class="pk-callouts" id="pkCallouts"></div>
    </div>
    <div class="pk-detail" id="pkDetail" hidden></div>
    <div class="pk-advice" id="pkAdvice"></div>
    <div class="pk-list" id="pkList"></div>
    <div class="pk-clothes" id="pkClothes"></div>
    <p class="pk-src">Principperne følger de gængse pakkeguides fra bl.a. REI, MSR og MEC: tungt tæt på ryggen i skulderbladshøjde, stort og let i bunden, dagens ting øverst og i yderlommerne. Vægtene er typiske værdier.</p>
  </div>`;
  const $ = (s) => host.querySelector(s);
  $('#pkBack').addEventListener('click', () => { stop(); opts.onClose && opts.onClose(); });

  // ---- three.js scene ----
  const canvas = $('#pkCanvas'), stage = $('#pkStage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.02, 20);
  scene.add(new THREE.HemisphereLight(0xe6f2ea, 0x2a3a30, 0.55));
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55); fill.position.set(1.6, 1.1, 2.2); scene.add(fill); // blødt fyldlys forfra
  const sun = new THREE.DirectionalLight(0xfff1e0, 2.1); sun.position.set(-0.7, 2.6, 1.0); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.7, bottom: -0.5, near: 0.5, far: 6 }); sun.target.position.set(0, 0.35, 0.1);
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.3 })); shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.y = -0.17; shadowFloor.receiveShadow = true; scene.add(shadowFloor);
  const shadows = (o, cast = true) => o.traverse((m) => { if (m.isMesh) { const op = m.material.userData.o ?? m.material.opacity ?? 1; m.castShadow = cast && op > 0.5; m.receiveShadow = true; } });
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.8); rim.position.set(1.5, 0.8, -1.4); scene.add(rim);
  let ground = null;
  const root = new THREE.Group(); scene.add(root);
  let shell = new THREE.Group(), itemsG = new THREE.Group(), zonesG = new THREE.Group(), cogG = new THREE.Group();
  root.add(shell, itemsG, zonesG, cogG);
  const meshes = new Map(); // id -> mesh
  let sel = null, selZone = null, showZones = false;

  // kamera: kugle-koordinater om rygsækkens midte
  const cam = { th: -0.75, ph: 1.2, r: 1.55, tx: 0, ty: 0.33, tz: 0.08 };
  let want = { ...cam };
  function placeCam() { const { th, ph, r } = cam; camera.position.set(cam.tx + r * Math.sin(ph) * Math.sin(th), cam.ty + r * Math.cos(ph), cam.tz + r * Math.sin(ph) * Math.cos(th)); camera.lookAt(cam.tx, cam.ty, cam.tz); }
  function resetCam() { const P = PACKS[S.pack]; want = { th: -0.8, ph: 1.2, r: 1.55 + P.H * 1.05, tx: 0, ty: P.H * 0.56, tz: P.D * 0.15 }; }

  let shellMats = [], under = null;
  function buildShell() {
    root.remove(shell); const P = PACKS[S.pack], pk = makeBag(P);
    shell = pk.group; under = pk.under; shellMats = pk.mats; root.add(shell); shadows(shell);
    if (ground) root.remove(ground); ground = makeGround(P); root.add(ground);
    applyXray();
  }
  // "Åbn": fronten skæres væk, så man ser ind i rygsækken som på en pakketegning
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  renderer.localClippingEnabled = true;
  function applyXray() {
    cutPlane.constant = PACKS[S.pack].D * 0.4;
    for (const m of shellMats) { const want = S.xray ? [cutPlane] : null; if ((m.clippingPlanes || null) !== want) { m.clippingPlanes = want; m.needsUpdate = true; } }
    applySel(); const b = $('#pkXray'); b.classList.toggle('on', S.xray); b.textContent = S.xray ? 'Luk' : 'Åbn';
  }
  // tone en hel model ned (eller op igen)
  function fade(obj, a) {
    obj.traverse((o) => {
      if (!o.isMesh) return; const m = o.material, base = m.userData.o ?? 1, t = !!m.userData.t;
      const tr = t || a < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = base * a; m.depthWrite = !t && a >= 0.999;
    });
  }

  let R = null;
  function buildItems() {
    R = compute(S);
    const old = new Map(meshes); meshes.clear();
    root.remove(itemsG); itemsG = new THREE.Group(); root.add(itemsG);
    for (const it of R.list) {
      const P0 = R.pos[it.id];
      const holder = fitInto(makeItem(it.id, CATS[it.c].color, P0.soft ? P0.d : null, it.L), P0.d, P0.soft ? 1.02 : P0.up !== undefined || P0.zone === 'hip' ? 0.98 : 1.001, P0.soft || P0.round || STANDS.has(it.id));
      if (P0.tie) holder.add(tieStraps(P0.d));
      if (P0.sag) sagInto(holder, P0);
      holder.userData.id = it.id;
      const target = new THREE.Vector3(...P0.c);
      if (P0.zone === 'shoulder') target.set(0.11, PACKS[S.pack].H * 0.66, -0.268); // kun visning: inde i lommen på skulderremmen
      const prev = old.get(it.id); holder.position.copy(prev ? prev.position : !S.xray ? target : target.clone().add(new THREE.Vector3(0, 0.5, 0.4)));
      if (prev) { holder.scale.copy(prev.scale); holder.rotation.y = prev.rotation.y; }
      shadows(holder); holder.userData.target = target; itemsG.add(holder); meshes.set(it.id, holder);
    }
    if (under) { under.visible = !!R.under; if (R.under) under.scale.set(1, R.under / 0.15, R.under / 0.15); } // remmene under bunden strammes om det, der sidder der
    { const y = -(R.under ? R.under + 0.018 : 0.006); shadowFloor.position.y = y; if (ground) ground.position.y = y + 0.17; } // jorden følger det nederste
    // zoner
    root.remove(zonesG); zonesG = new THREE.Group(); root.add(zonesG);
    for (const [z, bs] of Object.entries(R.boxes)) for (const b of bs) {
      const w = b[1] - b[0], h = b[3] - b[2], d = b[5] - b[4];
      const g = new THREE.Group(); g.position.set((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2); g.userData.zone = z;
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: 0xf2dc5d, transparent: true, opacity: 0.7 })));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: 0xf2dc5d, transparent: true, opacity: 0.08, depthWrite: false })));
      zonesG.add(g);
    }
    // tyngdepunkt og målområde
    root.remove(cogG); cogG = new THREE.Group(); root.add(cogG);
    const P = PACKS[S.pack];
    const target = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x8fd18a, transparent: true, opacity: 0.12, depthWrite: false }));
    target.scale.set(P.W * 0.3, P.H * 0.17, P.D * 0.26); target.position.set(0, P.H * 0.6, P.D * 0.26); cogG.add(target);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
    dot.renderOrder = 10; dot.position.set(...R.cog); cogG.add(dot);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.8 }));
    ring.renderOrder = 10; ring.position.copy(dot.position); ring.userData.spin = true; cogG.add(ring);
    applySel(); applyZones();
  }
  function applySel() {
    for (const [id, h] of meshes) {
      const on = (!sel || sel === id) && (!selZone || R.place[id] === selZone);
      fade(h, on ? 1 : sel ? 0.12 : 0.22);
    }
    // røntgen: skallen næsten gennemsigtig; når en ting vises frem, tones rygsækken ned
    const a = sel ? 0.14 : 1;
    for (const m of shellMats) { const tr = !!m.userData.t || a < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = (m.userData.o ?? 1) * a; m.depthWrite = a >= 0.999 && !m.userData.t; }
    if (ground) ground.visible = !sel;
    shell.traverse((m) => { if (m.isMesh && m.userData.cast === undefined) m.userData.cast = m.castShadow; if (m.isMesh) m.castShadow = m.userData.cast && a >= 0.999; });
    cogG.visible = !sel && (S.xray || showZones); // tyngdepunktet giver kun mening, når man ser ind i rygsækken
  }
  function applyZones() {
    zonesG.children.forEach((g) => { g.visible = g.userData.zone === selZone; });
    $('#pkZones').classList.toggle('on', showZones); buildCallouts(); applySel();
  }
  // forklaringer med streger ud til zonerne – som på en pakketegning
  let callouts = [];
  function buildCallouts() {
    const box = $('#pkCallouts'); box.innerHTML = ''; callouts = [];
    if (!showZones || !R) { $('#pkLines').innerHTML = ''; return; }
    const order = ['lid', 'top', 'core', 'sleeve', 'mid', 'bottom', 'front', 'side', 'hip', 'shoulder', 'outside'];
    for (const z of order) {
      const its = R.list.filter((it) => R.place[it.id] === z); if (!its.length) continue;
      const b = R.boxes[z][0], el = document.createElement('button'); el.className = 'pk-co'; el.dataset.zh = z;
      el.innerHTML = `<b>${esc({ shoulder: 'Skulderrem', hip: 'Hoftebælte', sleeve: 'Vandpose' }[z] || zoneName(S, z))}</b><span>${its.slice(0, 2).map((i) => esc(i.n.replace(/ \(.*\)/, '').replace(/ og .*/, ''))).join(', ')}${its.length > 2 ? ` +${its.length - 2}` : ''}</span>`;
      box.appendChild(el); callouts.push({ z, el, p: new THREE.Vector3(...R.at[z]) });
    }
    kick();
  }
  function placeCallouts() {
    if (!callouts.length) return;
    const r = canvas.getBoundingClientRect(), W = r.width, Hh = r.height, bot = Hh - 26, v3 = new THREE.Vector3();
    const pts = callouts.map((c) => { v3.copy(c.p).project(camera); return { c, x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * Hh }; });
    let svg = '';
    // halvdelen til hver side (dem længst til venstre på skærmen til venstre)
    const byX = [...pts].sort((a, b) => a.x - b.x), half = Math.ceil(byX.length / 2);
    byX.forEach((p, i) => (p.side = i < half ? 'L' : 'R'));
    for (const side of ['L', 'R']) {
      const g = pts.filter((p) => p.side === side).sort((a, b) => a.y - b.y);
      const top = side === 'R' ? 160 : 118;
      let y = top; const h = g.reduce((a, p) => a + p.c.el.offsetHeight + 8, 0);
      if (top + h > bot) y = Math.max(8, bot - h);
      for (const p of g) {
        const eh = p.c.el.offsetHeight; y = Math.max(y, Math.min(p.y - eh / 2, bot - eh));
        p.c.el.style.transform = `translate(${side === 'L' ? 6 : W - p.c.el.offsetWidth - 6}px, ${y}px)`;
        const lx = side === 'L' ? 6 + p.c.el.offsetWidth : W - p.c.el.offsetWidth - 6, ly = y + eh / 2;
        svg += `<path d="M${lx},${ly} L${(lx + p.x) / 2},${ly} L${p.x},${p.y}" /><circle cx="${p.x}" cy="${p.y}" r="3.2" />`;
        y += eh + 8;
      }
    }
    $('#pkLines').innerHTML = svg;
  }
  $('#pkCallouts').addEventListener('click', (e) => { const b = e.target.closest('[data-zh]'); if (b) selectZone(b.dataset.zh); });

  // ---- interaktion: drej, zoom, tryk ----
  const ptrs = new Map(); let moved = 0, pinch0 = 0, r0 = 0;
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); r0 = want.r; } $('#pkHint').classList.add('gone'); kick(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.size === 1) { want.th -= dx * 0.009; want.ph = Math.min(2.6, Math.max(0.25, want.ph - dy * 0.007)); }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const dd = Math.hypot(a[0] - b[0], a[1] - b[1]); want.r = Math.min(3.2, Math.max(0.45, r0 * pinch0 / dd)); }
    kick();
  });
  const up = (e) => {
    if (ptrs.size === 1 && moved < 8) pick(e);
    ptrs.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); want.r = Math.min(3.2, Math.max(0.45, want.r * (1 + e.deltaY * 0.0012))); kick(); }, { passive: false });
  const ray = new THREE.Raycaster();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hits = ray.intersectObjects([...meshes.values()], true);
    let o = hits[0] && hits[0].object; while (o && !o.userData.id) o = o.parent;
    select(o ? o.userData.id : null);
  }

  function select(id, fromList) {
    sel = id; selZone = null; applySel(); applyZones(); renderDetail();
    if (id && fromList) $('#pkStage').scrollIntoView({ behavior: 'smooth', block: 'center' });
    kick();
  }
  function selectZone(z) { sel = null; selZone = selZone === z ? null : z; applySel(); applyZones(); renderDetail(); $('#pkStage').scrollIntoView({ behavior: 'smooth', block: 'center' }); kick(); }

  // ---- render-løkke (stopper, når der er ro, så batteriet spares) ----
  let raf = 0, idle = 0, alive = true;
  const label = $('#pkLabel'), v = new THREE.Vector3();
  function frame() {
    raf = 0; if (!alive) return;
    let busy = false;
    for (const k of ['th', 'ph', 'r', 'tx', 'ty', 'tz']) { const d = want[k] - cam[k]; if (Math.abs(d) > 1e-4) { cam[k] += d * 0.18; busy = true; } else cam[k] = want[k]; }
    placeCam();
    for (const [id, m] of meshes) {
      let t = m.userData.target, sc = 1;
      if (id === sel) { // tag tingen ud og vis den frem foran rygsækken, langsomt roterende
        const c = new THREE.Vector3(cam.tx, cam.ty, cam.tz), dir = camera.position.clone().sub(c).normalize();
        t = c.add(dir.multiplyScalar(cam.r * 0.42)); t.y += 0.02;
        sc = 0.3 / (m.userData.maxDim * m.userData.fitScale);
        m.rotation.y += 0.012; busy = true;
      } else if (Math.abs(m.rotation.y) > 1e-3) { m.rotation.y *= 0.82; busy = true; } else m.rotation.y = 0;
      if (m.position.distanceToSquared(t) > 1e-7) { m.position.lerp(t, 0.16); busy = true; }
      const ds = sc - m.scale.x; if (Math.abs(ds) > 1e-3) { m.scale.setScalar(m.scale.x + ds * 0.16); busy = true; }
    }
    cogG.children.forEach((o) => { if (o.userData.spin) { o.lookAt(camera.position); } });
    // lukket rygsæk: tingene indeni skjules, når de er på plads, så intet stikker ud gennem stoffet
    const shut = !S.xray && !sel && !selZone && !showZones;
    for (const [id, m] of meshes) m.visible = !(shut && ((R.place[id] === 'front' && R.pos[id].c[1] + R.pos[id].d[1] / 2 < PACKS[S.pack].H * 0.56) || ['lid', 'top', 'core', 'mid', 'bottom', 'sleeve', 'hip', 'shoulder'].includes(R.place[id])) && m.position.distanceToSquared(m.userData.target) < 4e-3);
    placeCam(); renderer.render(scene, camera);
    $('#pkCallouts').style.display = $('#pkLines').style.display = sel ? 'none' : '';
    if (!sel) placeCallouts();
    if (sel && meshes.get(sel)) { // navnet står fast under den viste ting
      const r = canvas.getBoundingClientRect(); label.hidden = false;
      label.style.transform = `translate(${r.width / 2}px, ${r.height - 34}px)`;
    } else label.hidden = true;
    if (busy || ptrs.size) { idle = 0; raf = requestAnimationFrame(frame); }
    else if (idle++ < 20) raf = requestAnimationFrame(frame);
  }
  function kick() { idle = 0; if (!raf && alive) raf = requestAnimationFrame(frame); }
  function resize() { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); kick(); }
  const ro = new ResizeObserver(resize); ro.observe(stage);
  function stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); }

  // ---- UI ----
  function chips(name, arr, cur, multi) {
    return `<div class="pk-row"><span class="pk-rl">${name}</span><div class="pk-chips">${arr.map((a) => `<button class="pk-chip${(multi ? cur.has(a.id) : cur === a.id) ? ' on' : ''}" data-k="${name}" data-v="${a.id}">${esc(a.short || a.name)}</button>`).join('')}</div></div>`;
  }
  let setOpen = false; // indstillingerne er foldet sammen, så rygsækken ses med det samme
  function renderSet() {
    const sug = SUGGEST[S.stay], packs = Object.entries(PACKS).map(([id, p]) => ({ id, name: p.name }));
    const sum = [STAYS.find((x) => x.id === S.stay).short, SEASONS.find((x) => x.id === S.season).name, ...WEATHER.filter((w) => S.wx.has(w.id)).map((w) => w.name), PACKS[S.pack].name, `${S.body} kg`];
    const head = `<button class="pk-sum" id="pkSum"><span>${sum.map(esc).join(' · ')}</span><b>${setOpen ? 'Færdig' : 'Ret'}</b></button>`;
    if (!setOpen) { $('#pkSet').innerHTML = head; return; }
    $('#pkSet').innerHTML = head + chips('Overnatning', STAYS, S.stay) + chips('Årstid', SEASONS, S.season) + chips('Vejr', WEATHER, S.wx, true) + chips('Rygsæk', packs, S.pack) +
      `<div class="pk-row"><span class="pk-rl">Din vægt</span><div class="pk-body"><input type="range" id="pkBody" min="45" max="130" step="1" value="${S.body}"><b id="pkBodyV">${S.body} kg</b></div></div>` +
      `<p class="pk-packsub">${esc(PACKS[S.pack].sub)}${sug !== S.pack ? ` · <button class="pk-sug" data-v="${sug}">Til ${esc(STAYS.find((s) => s.id === S.stay).name.toLowerCase())} passer en ${esc(PACKS[sug].name.toLowerCase())} bedre</button>` : ''}</p>`;
  }
  $('#pkSet').addEventListener('click', (e) => {
    if (e.target.closest('#pkSum')) { setOpen = !setOpen; return renderSet(); }
    const b = e.target.closest('.pk-chip, .pk-sug'); if (!b) return;
    if (b.classList.contains('pk-sug')) { S.pack = b.dataset.v; S.place = {}; return update(true); }
    const k = b.dataset.k, v = b.dataset.v;
    if (k === 'Overnatning') { S.stay = v; S.pack = SUGGEST[v]; S.toggle = {}; S.place = {}; update(true); }
    else if (k === 'Årstid') { S.season = v; S.toggle = {}; update(); }
    else if (k === 'Vejr') { S.wx.has(v) ? S.wx.delete(v) : S.wx.add(v); S.toggle = {}; update(); }
    else if (k === 'Rygsæk') { S.pack = v; S.place = {}; update(true); }
  });
  $('#pkSet').addEventListener('input', (e) => { if (e.target.id === 'pkBody') { S.body = +e.target.value; $('#pkBodyV').textContent = `${S.body} kg`; save(S); renderBadges(); renderAdvice(); } });

  function renderBadges() {
    const B = balance(S, R);
    $('#pkWeight').innerHTML = `<b>${kg(R.total)} kg</b><span>${Math.round(B.pct)} % af kropsvægt</span>`;
    $('#pkWeight').classList.toggle('warn', B.pct > 20);
    $('#pkBal').innerHTML = `<b>${B.ok ? 'God balance' : 'Kan bedre'}</b><span>Tyngdepunkt ${B.fz <= 0.48 ? 'tæt på ryggen' : B.fz <= 0.55 ? 'midt i rygsækken' : 'langt fra ryggen'}</span>`;
    $('#pkBal').classList.toggle('warn', !B.ok);
  }
  function renderAdvice() {
    const B = balance(S, R);
    $('#pkAdvice').innerHTML = B.tips.length ? `<div class="pk-tips"><b>Forslag</b><ul>${B.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
      : `<div class="pk-tips ok"><b>Rygsækken er pakket godt</b><p>Det hvide punkt (tyngdepunktet) ligger i det grønne område: tæt på ryggen i skulderbladshøjde.</p></div>`;
  }
  // købsforslag med links til Amazon (markeres som reklamelinks, når der er et partner-ID)
  function shopHtml(id) {
    const list = BUY[id]; if (!list || !list.length) return '';
    const ad = !!SHOP.TAG;
    return `<div class="pk-shop"><div class="pk-shop-h"><b>Forslag til køb</b>${ad ? '<span class="pk-ad">Reklamelinks</span>' : ''}</div>
      ${list.map(([n, note, q]) => `<a class="pk-prod" href="${esc(shopUrl(q || n))}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}"><span><b>${esc(n)}</b><small>${esc(note)}</small></span><i>${esc(SHOP.storeName)} ↗</i></a>`).join('')}
      <p class="pk-shop-n">${ad ? `R-OUT får en lille provision, hvis du køber via et link – det koster ikke dig noget ekstra. Forslagene er valgt efter, hvad der fungerer på ruten, ikke efter provision.` : `Linkene åbner en søgning på nettet, så du selv kan se, hvor varen sælges, og sammenligne priser.`}</p></div>`;
  }
  function renderDetail() {
    const d = $('#pkDetail');
    if (sel) {
      const it = R.list.find((x) => x.id === sel); if (!it) { d.hidden = true; return; }
      const z = R.place[it.id], opts = Object.keys(R.boxes);
      label.textContent = it.n;
      d.hidden = false;
      d.innerHTML = `<div class="pk-dh"><span class="pk-dot" style="background:${CATS[it.c].color}"></span><b>${esc(it.n)}</b><small>${kg(it.g)} kg</small><button class="pk-x" id="pkX" aria-label="Luk">×</button></div>
        <p>${esc(it.why)}</p>
        <div class="pk-move"><span>Ligger i: <b>${esc(zoneName(S, z))}</b>${it.z[0] === z ? ' (anbefalet)' : ''}. Flyt til:</span>
        <div class="pk-chips">${opts.map((o) => `<button class="pk-chip sm${o === z ? ' on' : ''}${it.z.includes(o) ? ' good' : ''}" data-zone="${o}">${esc(zoneName(S, o))}</button>`).join('')}</div></div>
        ${S.place[it.id] ? '<button class="pk-link" id="pkAuto">Brug den anbefalede plads</button>' : ''}
        ${shopHtml(it.id)}`;
      return;
    }
    if (selZone) {
      const its = R.list.filter((x) => R.place[x.id] === selZone);
      d.hidden = false; label.hidden = true;
      d.innerHTML = `<div class="pk-dh"><b>${esc(zoneName(S, selZone))}</b><small>${its.length} ting · ${kg(its.reduce((a, x) => a + x.g, 0))} kg</small><button class="pk-x" id="pkX" aria-label="Luk">×</button></div><p>${esc(ZONES[selZone].desc)}</p>`;
      return;
    }
    d.hidden = true;
  }
  $('#pkDetail').addEventListener('click', (e) => {
    if (e.target.closest('#pkX')) return select(null);
    if (e.target.closest('#pkAuto')) { delete S.place[sel]; return update(); }
    const z = e.target.closest('[data-zone]'); if (z && sel) { S.place[sel] = z.dataset.zone; update(); }
  });
  function renderList() {
    const zs = Object.keys(R.boxes).filter((z) => R.list.some((it) => R.place[it.id] === z));
    const order = ['lid', 'top', 'core', 'sleeve', 'mid', 'bottom', 'front', 'side', 'hip', 'shoulder', 'outside'];
    zs.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    let html = '<h3 class="pk-h">I rygsækken</h3>';
    for (const z of zs) {
      const its = R.list.filter((it) => R.place[it.id] === z);
      html += `<div class="pk-zone"><button class="pk-zh" data-zh="${z}"><span>${esc(zoneName(S, z))}</span><small>${kg(its.reduce((a, x) => a + x.g, 0))} kg</small></button>
        ${its.map((it) => `<div class="pk-item${sel === it.id ? ' on' : ''}"><button class="pk-it" data-it="${it.id}"><span class="pk-dot" style="background:${CATS[it.c].color}"></span>${esc(it.n)}<small>${it.g >= 1000 ? kg(it.g) + ' kg' : it.g + ' g'}</small></button><button class="pk-off" data-off="${it.id}" aria-label="Fjern ${esc(it.n)}">−</button></div>`).join('')}</div>`;
    }
    if (R.hidden.length) html += `<h3 class="pk-h">Kan også komme med</h3><div class="pk-zone">${R.hidden.map((it) => `<div class="pk-item muted"><button class="pk-it" data-on="${it.id}"><span class="pk-dot" style="background:${CATS[it.c].color}"></span>${esc(it.n)}<small>${it.g >= 1000 ? kg(it.g) + ' kg' : it.g + ' g'}</small></button><button class="pk-off add" data-on="${it.id}" aria-label="Tilføj ${esc(it.n)}">+</button></div>`).join('')}</div>`;
    if (S.stay === 'baggage') html += `<h3 class="pk-h">I kufferten (sendes med bagagetransport)</h3><div class="pk-zone"><p class="pk-lug">${[...R.luggage.map((x) => x.n), ...LUGGAGE_EXTRA].map(esc).join(' · ')}</p><p class="pk-lug small">På West Highland Way kører flere firmaer bagagen fra overnatning til overnatning. Du går kun med dagrygsækken.</p></div>`;
    $('#pkList').innerHTML = html;
  }
  $('#pkList').addEventListener('click', (e) => {
    const zh = e.target.closest('[data-zh]'); if (zh) return selectZone(zh.dataset.zh);
    const off = e.target.closest('[data-off]'); if (off) { S.toggle[off.dataset.off] = false; if (sel === off.dataset.off) sel = null; return update(); }
    const on = e.target.closest('[data-on]'); if (on) { S.toggle[on.dataset.on] = true; sel = on.dataset.on; return update(); }
    const it = e.target.closest('[data-it]'); if (it) return select(sel === it.dataset.it ? null : it.dataset.it, true);
  });
  function renderClothes() {
    const parts = [CLOTHING.base, CLOTHING[S.season], ...[...S.wx].map((w) => CLOTHING[w])];
    $('#pkClothes').innerHTML = `<h3 class="pk-h">Påklædning · ${esc(SEASONS.find((s) => s.id === S.season).name.toLowerCase())}</h3>${parts.map((p) => `<p>${esc(p)}</p>`).join('')}`;
  }
  $('#pkXray').addEventListener('click', () => { S.xray = !S.xray; if (S.xray) want.th = Math.max(-0.6, Math.min(0.6, want.th)); applyXray(); kick(); });
  $('#pkZones').addEventListener('click', () => { showZones = !showZones; if (showZones && !S.xray) { S.xray = true; want.th = Math.max(-0.6, Math.min(0.6, want.th)); applyXray(); } applyZones(); kick(); });
  $('#pkReset').addEventListener('click', () => { resetCam(); select(null); });

  function update(newPack) {
    save(S); renderSet();
    if (newPack) { buildShell(); resetCam(); }
    buildItems(); renderBadges(); renderAdvice(); renderDetail(); renderList(); renderClothes(); kick();
  }
  update(true); Object.assign(cam, want); resize();
  return { close: stop };
}
