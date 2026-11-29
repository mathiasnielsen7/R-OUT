// R-OUT pakkeguide med 3D-rygsæk. Indlæses først, når man åbner guiden.
import * as THREE from './vendor/three.module.min.js';
import { STAYS, SEASONS, WEATHER, PACKS, ZONES, CATS, ITEMS, LUGGAGE_EXTRA, CLOTHING } from './pack-data.js';

const KEY = 'r-out:pack';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const val = (v, s) => (typeof v === 'function' ? v(s) : v);
const kg = (g) => (g / 1000).toFixed(1).replace('.', ',');

function defaultSeason() { const m = new Date().getMonth(); return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; }
function load() {
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  const season = st.season || defaultSeason();
  return { stay: st.stay || 'mixed', season, wx: new Set(st.wx || (season === 'summer' ? ['rain', 'midges'] : ['rain'])), pack: st.pack || 'trek',
    body: st.body || 80, toggle: st.toggle || {}, place: st.place || {}, xray: st.xray !== false };
}
function save(S) { try { localStorage.setItem(KEY, JSON.stringify({ ...S, wx: [...S.wx] })); } catch (e) {} }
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
  if (P.ext.includes('outside')) out.outside = P.lid ? [[-W * 0.46, W * 0.46, -0.1, -0.005, D * 0.15, D * 0.85]] : [[-W * 0.4, W * 0.4, H * 0.06, H * 0.14, D + 0.03, D + 0.1]];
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
  for (const [z, bs] of Object.entries(boxes)) cap[z] = bs.reduce((a, b) => a + boxVolL(b), 0) * (z === 'outside' ? 1.6 : z === 'side' ? 1.3 : 0.95);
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
  const order = [...list].sort((a, b) => b.g / b.L - a.g / a.L);
  for (const it of order) {
    const want = S.place[it.id];
    const tries = [...(want && boxes[want] ? [want] : []), ...it.z.filter((z) => boxes[z]), 'mid', 'top', 'core', 'bottom', 'outside'].filter((z) => boxes[z]);
    let z = tries.find((t) => free[t] >= it.L * 0.9 || t === want) || tries[0];
    free[z] -= it.L; place[it.id] = z;
  }
  // 3D-positioner: hver ting får en naturlig form og pakkes i rækker og lag i sin zone,
  // bagfra (mod ryggen) og nedefra. Er der for meget, skaleres zonens indhold ned, så det passer.
  const byZone = {};
  for (const it of list) (byZone[place[it.id]] = byZone[place[it.id]] || []).push(it);
  const pos = {};
  for (const [z, items] of Object.entries(byZone)) {
    const bs = boxes[z], per = bs.map(() => []);
    items.sort((a, b) => b.g - a.g).forEach((it, i) => per[i % bs.length].push(it));
    per.forEach((its, bi) => layoutBox(its, bs[bi], z, pos));
  }
  // tyngdepunkt (inkl. selve rygsækken)
  const P = PACKS[S.pack];
  let m = P.empty, cx = 0, cy = P.H * 0.45 * P.empty, cz = P.D * 0.45 * P.empty, total = P.empty;
  for (const it of list) { const c = pos[it.id].c, w = it.g; total += w; m += w; cx += c[0] * w; cy += c[1] * w; cz += c[2] * w; }
  const cog = [cx / m, cy / m, cz / m];
  const over = Object.entries(free).filter(([z, f]) => f < -0.4 && byZone[z]).map(([z]) => z);
  return { boxes, list, luggage, hidden, place, pos, cog, total, over, cap };
}

function balance(S, R) {
  const P = PACKS[S.pack], [x, y, z] = R.cog, fy = y / P.H, fz = z / P.D, tips = [];
  const heavyOut = R.list.filter((it) => it.g >= 300 && ['front', 'outside'].includes(R.place[it.id]));
  if (heavyOut.length) tips.push(`${heavyOut.map((i) => i.n).join(', ')} ligger udenpå eller i frontlommen. Tungt yderst trækker dig bagover – flyt det ind mod ryggen.`);
  if (fz > 0.55) tips.push('Tyngdepunktet ligger langt fra ryggen. Flyt mad, vand og køkkengrej ind i zonen "Midt ved ryggen".');
  if (fy < 0.36) tips.push('Tyngdepunktet ligger lavt. Det tunge skal op i skulderbladshøjde – lad soveposen tage bunden.');
  if (fy > 0.8) tips.push('Rygsækken er toptung. Flyt tunge ting ned i midten.');
  if (Math.abs(x) > 0.025) tips.push(`Der er mere vægt i ${x < 0 ? 'venstre' : 'højre'} side. Fordel flaskerne i begge sidelommer.`);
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
        <button class="pk-tool" id="pkXray" title="Gennemsigtig rygsæk">Røntgen</button>
        <button class="pk-tool" id="pkZones" title="Vis zoner">Zoner</button>
        <button class="pk-tool" id="pkReset" title="Nulstil visning">↺</button>
      </div>
      <div class="pk-hint" id="pkHint">Træk for at dreje · knib for at zoome · tryk på en ting</div>
      <div class="pk-label" id="pkLabel" hidden></div>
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
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.02, 20);
  scene.add(new THREE.HemisphereLight(0xe6f2ea, 0x2a3a30, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-1.2, 2, 1.6); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.6); rim.position.set(1.5, 0.6, -1.4); scene.add(rim);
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

  const shellMats = [];
  function buildShell() {
    root.remove(shell); shell = new THREE.Group(); root.add(shell); shellMats.length = 0;
    const P = PACKS[S.pack], { W, H, D } = P, col = new THREE.Color(P.color);
    const mat = (c, o = 1) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.02, transparent: true, opacity: o }); m.userData.o = o; shellMats.push(m); return m; };
    const body = new THREE.Mesh(rbox(W, H, D, 0.045), mat(col, 0.95)); body.position.set(0, H / 2, D / 2); body.userData.shell = 'body'; shell.add(body);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(rbox(W, H, D, 0.045), 30), new THREE.LineBasicMaterial({ color: 0xbfe8bb, transparent: true, opacity: 0.6 }));
    edges.position.copy(body.position); edges.userData.edge = true; shell.add(edges);
    // ryglist
    const back = new THREE.Mesh(rbox(W * 0.9, H * 0.92, 0.03, 0.012), mat(new THREE.Color('#1e2c26'))); back.position.set(0, H * 0.48, -0.016); shell.add(back);
    // låg / rulletop
    if (P.lid) { const lid = new THREE.Mesh(rbox(W * 0.94, 0.1, D + 0.05, 0.04), mat(col.clone().multiplyScalar(0.85), 0.95)); lid.position.set(0, H + 0.055, D / 2 + 0.012); lid.userData.shell = 'lid'; shell.add(lid); }
    else if (!P.toppocket) { const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, W * 0.96, 18), mat(col.clone().multiplyScalar(0.8))); roll.rotation.z = Math.PI / 2; roll.position.set(0, H + 0.02, D / 2); shell.add(roll); }
    else { const tp = new THREE.Mesh(rbox(W * 0.66, H * 0.16, 0.035, 0.012), mat(col.clone().multiplyScalar(0.8), 0.95)); tp.position.set(0, H * 0.91, D + 0.016); tp.userData.shell = 'lid'; shell.add(tp); }
    // frontlomme (net)
    if (P.ext.includes('front')) { const fr = new THREE.Mesh(rbox(W * 0.74, H * (P.lid ? 0.54 : 0.66), P.lid ? 0.045 : 0.06, 0.02), mat(new THREE.Color('#9fb7a8'), 0.55)); fr.position.set(0, H * (P.lid ? 0.4 : 0.46), D + (P.lid ? 0.026 : 0.034)); fr.userData.shell = 'front'; shell.add(fr); }
    // sidelommer
    if (P.ext.includes('side')) { const h = Math.min(0.26, H * 0.48); for (const s of [-1, 1]) { const sp = new THREE.Mesh(rbox(0.07, h, D * 0.78, 0.02), mat(new THREE.Color('#9fb7a8'), 0.5)); sp.position.set(s * (W / 2 + 0.038), h / 2 + 0.015, D / 2); sp.userData.shell = 'side'; shell.add(sp); } }
    // skulderremme og hoftebælte
    const strapM = mat(new THREE.Color('#33433b'));
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.06, H * 0.9, -0.03), new THREE.Vector3(s * 0.09, H * 0.98, -0.12), new THREE.Vector3(s * 0.11, H * 0.86, -0.24),
        new THREE.Vector3(s * 0.12, H * 0.6, -0.26), new THREE.Vector3(s * 0.14, H * 0.38, -0.2), new THREE.Vector3(s * (W / 2 - 0.01), 0.12, -0.04)]);
      shell.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.014, 8), strapM));
    }
    if (P.ext.includes('hip')) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.07, 0.07, -0.25), new THREE.Vector3(-W / 2 - 0.06, 0.07, -0.16), new THREE.Vector3(-W / 2 - 0.02, 0.075, -0.02),
        new THREE.Vector3(0, 0.08, 0.0), new THREE.Vector3(W / 2 + 0.02, 0.075, -0.02), new THREE.Vector3(W / 2 + 0.06, 0.07, -0.16), new THREE.Vector3(0.07, 0.07, -0.25)]);
      shell.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.03, 10), strapM));
      for (const s of [-1, 1]) { const hp = new THREE.Mesh(rbox(0.07, 0.075, 0.08, 0.02), mat(new THREE.Color('#9fb7a8'), 0.5)); hp.position.set(s * (W / 2 + 0.055), 0.073, -0.1); hp.userData.shell = 'hip'; shell.add(hp); }
    }
    // en svag silhuet af ryggen, så man kan se, hvilken side der vender ind mod kroppen
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.32, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc8d6cc, transparent: true, opacity: 0.1, depthWrite: false }));
    torso.scale.set(1.25, 1, 0.75); torso.position.set(0, H * 0.55, -0.17); shell.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), torso.material); head.position.set(0, H * 0.55 + 0.42, -0.15); shell.add(head);
    applyXray();
  }
  function applyXray() {
    for (const m of shellMats) { m.opacity = S.xray ? Math.min(m.userData.o, 0.26) : m.userData.o; m.depthWrite = !S.xray; }
    shell.traverse((o) => { if (o.userData.edge) o.visible = S.xray; });
    $('#pkXray').classList.toggle('on', S.xray);
  }

  let R = null;
  function buildItems() {
    R = compute(S);
    const old = new Map(meshes); meshes.clear();
    root.remove(itemsG); itemsG = new THREE.Group(); root.add(itemsG);
    for (const it of R.list) {
      const P0 = R.pos[it.id], [w, h, d] = P0.d;
      let geo;
      if (it.shape === 'cyl') { const rad = Math.min(h, d) / 2 * 0.96; geo = new THREE.CapsuleGeometry(rad, Math.max(0.001, w - 2 * rad), 6, 20); geo.rotateZ(Math.PI / 2); }
      else if (it.shape === 'bottle') { const rad = Math.min(w, d) / 2 * 0.96; geo = new THREE.CylinderGeometry(rad, rad, h * 0.97, 24); }
      else geo = rbox(w * 0.97, h * 0.96, d * 0.97, Math.min(0.018, h * 0.3, w * 0.3));
      const mat = new THREE.MeshStandardMaterial({ color: CATS[it.c].color, roughness: 0.6, metalness: 0.02, transparent: true, opacity: 1, emissive: 0x000000 });
      const mesh = new THREE.Mesh(geo, mat); mesh.userData.id = it.id;
      const target = new THREE.Vector3(...P0.c);
      const prev = old.get(it.id); mesh.position.copy(prev ? prev.position : target.clone().add(new THREE.Vector3(0, 0.5, 0.4)));
      mesh.userData.target = target; itemsG.add(mesh); meshes.set(it.id, mesh);
    }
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
    for (const [id, m] of meshes) {
      const on = !sel || sel === id, inZone = !selZone || R.place[id] === selZone;
      m.material.opacity = on && inZone ? 1 : 0.22; m.material.depthWrite = on && inZone;
      m.material.emissive.setHex(sel === id ? 0x3a3a3a : 0x000000);
    }
  }
  function applyZones() { zonesG.children.forEach((g) => { g.visible = showZones || g.userData.zone === selZone; }); $('#pkZones').classList.toggle('on', showZones); }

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
    const hits = ray.intersectObjects([...meshes.values()].filter((m) => m.material.opacity > 0.5), false);
    select(hits[0] ? hits[0].object.userData.id : null);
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
    for (const m of meshes.values()) { const t = m.userData.target; if (m.position.distanceToSquared(t) > 1e-7) { m.position.lerp(t, 0.16); busy = true; } }
    cogG.children.forEach((o) => { if (o.userData.spin) { o.lookAt(camera.position); } });
    placeCam(); renderer.render(scene, camera);
    if (sel && meshes.get(sel)) {
      v.copy(meshes.get(sel).position).project(camera);
      const r = canvas.getBoundingClientRect(); label.hidden = false;
      label.style.transform = `translate(${(v.x + 1) / 2 * r.width}px, ${(1 - v.y) / 2 * r.height}px)`;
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
  let setOpen = !localStorage.getItem(KEY);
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
    $('#pkBal').innerHTML = `<b>${B.ok ? 'God balance' : 'Kan bedre'}</b><span>Tyngdepunkt ${B.fz <= 0.45 ? 'tæt på ryggen' : 'langt fra ryggen'}</span>`;
    $('#pkBal').classList.toggle('warn', !B.ok);
  }
  function renderAdvice() {
    const B = balance(S, R);
    $('#pkAdvice').innerHTML = B.tips.length ? `<div class="pk-tips"><b>Forslag</b><ul>${B.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
      : `<div class="pk-tips ok"><b>Rygsækken er pakket godt</b><p>Det hvide punkt (tyngdepunktet) ligger i det grønne område: tæt på ryggen i skulderbladshøjde.</p></div>`;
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
        ${S.place[it.id] ? '<button class="pk-link" id="pkAuto">Brug den anbefalede plads</button>' : ''}`;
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
  $('#pkXray').addEventListener('click', () => { S.xray = !S.xray; save(S); applyXray(); kick(); });
  $('#pkZones').addEventListener('click', () => { showZones = !showZones; applyZones(); kick(); });
  $('#pkReset').addEventListener('click', () => { resetCam(); select(null); });

  function update(newPack) {
    save(S); renderSet();
    if (newPack) { buildShell(); resetCam(); }
    buildItems(); renderBadges(); renderAdvice(); renderDetail(); renderList(); renderClothes(); kick();
  }
  update(true); Object.assign(cam, want); resize();
  return { close: stop };
}
