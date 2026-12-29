// R-OUT: 3D-træer langs ruten. Hentes først, når man er helt tæt på i 3D.
// Skovene kommer fra OpenStreetMap (korridorkortet). Træerne står i et fast gitter med lidt tilfældighed,
// så de altid står samme sted. De viser, at der er skov – ikke de enkelte træer i virkeligheden.
import * as THREE from './vendor/three.module.min.js';

const RAD = Math.PI / 180, MLAT = 111320, STEP = 7.2, SCRUB_STEP = 9;
const LEVELS = [{ n: 1100, fine: 150, r: 480 }, { n: 650, fine: 80, r: 360 }, { n: 320, fine: 35, r: 260 }]; // antal træer; skrues ned, hvis telefonen er presset
const FINE = [['birk0', 'birk1', 'birk_lp'], ['gran_B', 'gran_C', 'gran_D', 'fyr', 'fyr3']], FAR = [['birk_lp2'], ['aedelgran', 'gran', 'fyr', 'aedelgran2', 'fyr3']];
const LIGHT = { dag: [0xeaf2ee, 0x59604a, 2.3, 0xfff3dc, 1.9], aften: [0xf3d9c0, 0x4a4438, 1.7, 0xffc27a, 2.2], graa: [0xdfe6e8, 0x565b50, 2.2, 0xeef1f2, 0.7] };
const hash = (i, j, k) => { let n = (Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483629)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j); return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v; };

// ---------- skovdata ----------
const polysOf = (fs) => fs.flatMap((f) => { const g = f.geometry; return (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).map((c) => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const [x, y] of c[0]) { if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; } return { c, k: f.properties && f.properties.k, bb: [a, b, d, e] }; }); });
function inside(P, x, y) { let r = false; for (const ring of P.c) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; }
function forest(v, route) { // route: [[lat, lon], …]
  const woods = polysOf(v.land.filter((f) => f.properties.k === 'wood' || f.properties.k === 'scrub')).sort((a, b) => (a.k === 'scrub') - (b.k === 'scrub')), wet = polysOf(v.water), houses = polysOf(v.buildings);
  const lines = []; const add = (cs, keep) => { for (let i = 1; i < cs.length; i++) lines.push([cs[i - 1][0], cs[i - 1][1], cs[i][0], cs[i][1], keep]); };
  add(route.map(([la, lo]) => [lo, la]), 5);
  for (const f of v.lines) { const p = f.properties, keep = p.k === 'water' ? (p.c === 'river' ? 6 : 1.8) : p.c === 'path' || p.c === 'track' ? 3 : 6.5; for (const cs of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) add(cs, keep); }
  const memo = new Map();
  // alle træer inden for r meter af et punkt
  return function around(lat, lon, r, needles) {
    const kx = MLAT * Math.cos(lat * RAD), dx = r / kx, dy = r / MLAT, hit = (b, m = 0) => b[2] > lon - dx - m && b[0] < lon + dx + m && b[3] > lat - dy - m && b[1] < lat + dy + m;
    const W = woods.filter((p) => hit(p.bb)), Q = wet.filter((p) => hit(p.bb)), B = houses.filter((p) => hit(p.bb, 0.0002));
    if (!W.length) return [];
    const cell = 0.0005, near = new Map(); // linjerne lægges i felter, så afstanden er hurtig at finde
    for (const l of lines) { if (Math.max(l[0], l[2]) < lon - dx || Math.min(l[0], l[2]) > lon + dx || Math.max(l[1], l[3]) < lat - dy || Math.min(l[1], l[3]) > lat + dy) continue; for (let i = Math.floor((Math.min(l[0], l[2]) - 0.00012) / cell); i <= Math.floor((Math.max(l[0], l[2]) + 0.00012) / cell); i++) for (let j = Math.floor((Math.min(l[1], l[3]) - 0.00007) / cell); j <= Math.floor((Math.max(l[1], l[3]) + 0.00007) / cell); j++) { const k = i * 1e6 + j; (near.get(k) || near.set(k, []).get(k)).push(l); } }
    const free = (x, y) => { const L = near.get(Math.floor(x / cell) * 1e6 + Math.floor(y / cell)); if (L) for (const l of L) { const ax = (l[0] - x) * kx, ay = (l[1] - y) * MLAT, ux = (l[2] - l[0]) * kx, uy = (l[3] - l[1]) * MLAT, t = Math.max(0, Math.min(1, -(ax * ux + ay * uy) / (ux * ux + uy * uy || 1))); if (Math.hypot(ax + ux * t, ay + uy * t) < l[4]) return false; } return true; };
    const out = [], seen = new Set();
    for (const P of W) {
      const scrub = P.k === 'scrub', st = scrub ? SCRUB_STEP : STEP, sy = st / MLAT;
      for (let j = Math.floor(Math.max(P.bb[1], lat - dy) / sy); j <= Math.floor(Math.min(P.bb[3], lat + dy) / sy); j++) {
        const sx = st / (MLAT * Math.cos(Math.round(j * sy * 100) / 100 * RAD));
        for (let i = Math.floor(Math.max(P.bb[0], lon - dx) / sx); i <= Math.floor(Math.min(P.bb[2], lon + dx) / sx); i++) {
          const id = `${i},${j}${scrub ? 's' : ''}`; if (seen.has(id)) continue;
          const x = (i + 0.5 + (hash(i, j, 1) - 0.5) * 0.85) * sx, y = (j + 0.5 + (hash(i, j, 2) - 0.5) * 0.85) * sy, d = Math.hypot((x - lon) * kx, (y - lat) * MLAT); if (d > r) continue;
          let ok = memo.get(id);
          if (ok === undefined) { if (!inside(P, x, y)) continue; ok = free(x, y) && !Q.some((q) => inside(q, x, y)) && !B.some((q) => x > q.bb[0] - 0.00005 && x < q.bb[2] + 0.00005 && y > q.bb[1] - 0.00003 && y < q.bb[3] + 0.00003); if (memo.size > 60000) memo.clear(); memo.set(id, ok); }
          seen.add(id); if (!ok) continue;
          const naal = !scrub && smooth(x * kx / 130, y * MLAT / 130, 3) * 0.75 + hash(i, j, 4) * 0.25 < needles, age = 0.72 + 0.45 * smooth(x * kx / 60, y * MLAT / 60, 5), q = hash(i, j, 6);
          out.push({ x, y, naal, h: scrub ? 1.8 + 2 * q : (naal ? 15 : 10.5) * age * (0.8 + 0.4 * q), a: hash(i, j, 7), b: hash(i, j, 8), c: hash(i, j, 9) });
        }
      }
    }
    return out;
  };
}

// ---------- modeller ----------
const U = { uW: { value: 1 }, uFade: { value: 1 }, uFog: { value: new THREE.Color(0xc9d6dc) }, uFogD: { value: 900 }, uSee: { value: 1 }, uR: { value: Array.from({ length: 13 }, () => new THREE.Vector4(0, 0, -1, 0)) } };
function material(t) {
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vD;varying float vUp;uniform float uW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvD=gl_Position.w*uW;vUp=position.y;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(normal.x,normal.y*0.4+0.75,normal.z));'); // bladene får lys som en samlet krone
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;varying float vUp;uniform float uFade,uFogD;\n#define NR 13\nuniform float uSee;uniform vec4 uR[NR];uniform vec3 uFog;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 tx=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+lod*.3; // bladene bliver ikke tynde på afstand
        diffuseColor.rgb*=.62+.5*smoothstep(0.,.9,vUp); // mørkere inde under kronerne
        float bn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float open=1.; // kun dér, hvor træet dækker selve ruten på skærmen
        for(int i=0;i<NR-1;i++){vec4 a=uR[i],b=uR[i+1];if(a.z<=0.||b.z<=0.)continue;vec2 e=b.xy-a.xy,g=gl_FragCoord.xy-a.xy;float k=clamp(dot(g,e)/max(dot(e,e),1.),0.,1.),dp=1./mix(1./a.z,1./b.z,k),w=clamp(uSee/dp,uSee*.012,uSee*.12);if(vD<dp-.5)open=min(open,smoothstep(w,w*1.7,length(g-e*k)));}
        if(bn>uFade*smoothstep(9.,15.,vD)*open)discard; // træer lige foran kameraet og mellem kameraet og stien tones væk`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uFog,.75*(1.-exp(-pow(vD/uFogD,1.5))));');
  };
  return m;
}
async function loadKit() {
  const base = new URL('../trees/', import.meta.url), d = await (await fetch(new URL('traeer.json', base))).json();
  const mats = await Promise.all(d.teksturer.map(async (f) => { const t = await new THREE.TextureLoader().loadAsync(new URL(f, base).href); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return material(t); }));
  const kit = {}; for (const m of d.modeller) kit[m.name] = m.parts.map((p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.u, 2)); g.setIndex(p.i); return { g, mat: mats[p.t] }; });
  return kit;
}

// ---------- laget ----------
export async function createTrees({ map, vectors, route, needles = 0.4, beforeId, level = 0, onLevel }) {
  const kit = await loadKit(), around = forest(vectors, route), scene = new THREE.Scene(), cam = new THREE.Camera(); let renderer = null;
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.position.set(-0.5, 1, 0.35); scene.add(hemi, sun);
  const IM = {}; for (const [name, parts] of Object.entries(kit)) IM[name] = parts.map(({ g, mat }) => { const m = new THREE.InstancedMesh(g, mat, 1100); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m; });
  let origin = null, last = null, on = true, count = 0, lv = level, tris = 0;
  const T = map.transform;
  const camInfo = () => { const c = map.getCenter(), mpp = 40075016.7 * Math.cos(c.lat * RAD) / T.worldSize, dist = T.cameraToCenterDistance * mpp, back = dist * Math.sin(map.getPitch() * RAD), b = map.getBearing() * RAD; return { c, mpp, dist, b, lat: c.lat - back * Math.cos(b) / MLAT, lon: c.lng - back * Math.sin(b) / (MLAT * Math.cos(c.lat * RAD)) }; };
  const wanted = () => on && map.getZoom() >= 15.9 && map.getPitch() >= 35 && !!map.getTerrain();
  const o = new THREE.Object3D(), col = new THREE.Color();
  // rutens forløb tæt på det, man ser på (13 punkter, 11 m imellem) – bruges til at holde stien synlig
  let path = []; const cum = [0]; for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot((route[i][0] - route[i - 1][0]) * MLAT, (route[i][1] - route[i - 1][1]) * MLAT * Math.cos(route[i][0] * RAD)));
  function pathNear(lat, lon, kx, base) {
    let best = 90, at = null; // længere væk end 90 m: ingen rute i billedet
    for (let i = 1; i < route.length; i++) { const ax = (route[i - 1][1] - lon) * kx, ay = (route[i - 1][0] - lat) * MLAT; if (Math.abs(ax) > 3000 || Math.abs(ay) > 3000) continue; const ux = (route[i][1] - route[i - 1][1]) * kx, uy = (route[i][0] - route[i - 1][0]) * MLAT, t = Math.max(0, Math.min(1, -(ax * ux + ay * uy) / (ux * ux + uy * uy || 1))), d = Math.hypot(ax + ux * t, ay + uy * t); if (d < best) { best = d; at = cum[i - 1] + t * (cum[i] - cum[i - 1]); } }
    if (at == null) return [];
    const out = []; let i = 1; for (let k = -6; k <= 6; k++) { const m = Math.max(0, Math.min(cum[cum.length - 1], at + k * 11)); while (i < cum.length - 1 && cum[i] < m) i++; const t = (m - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), la = route[i - 1][0] + (route[i][0] - route[i - 1][0]) * t, lo = route[i - 1][1] + (route[i][1] - route[i - 1][1]) * t, e = map.queryTerrainElevation([lo, la]); if (e == null) return []; out.push(new THREE.Vector3((lo - lon) * kx, e + base, -(la - lat) * MLAT)); }
    return out;
  }
  function rebuild() {
    const K = camInfo(), L = LEVELS[lv], kx = MLAT * Math.cos(K.c.lat * RAD), base = T.elevation || 0;
    // midt i det, man kigger på – men aldrig længere fremme, end træerne når tilbage til kameraet
    const list = around(K.c.lat, K.c.lng, L.r, needles), sx = Math.sin(K.b), sy = Math.cos(K.b);
    for (const t of list) { const ex = (t.x - K.lon) * kx, ey = (t.y - K.lat) * MLAT; t.d = Math.hypot(ex, ey); t.f = ex * sx + ey * sy; }
    const use = list.filter((t) => t.f > -8).sort((p, q) => p.d - q.d).slice(0, L.n);
    path = K.dist < 260 ? pathNear(K.c.lat, K.c.lng, kx, base) : [];
    origin = { lng: K.c.lng, lat: K.c.lat, m: maplibregl.MercatorCoordinate.fromLngLat(K.c, 0) }; for (const a of Object.values(IM)) for (const m of a) m.count = 0; tris = 0; let fine = 0; count = 0;
    for (const t of use) {
      const e = map.queryTerrainElevation([t.x, t.y]); if (e == null) continue;
      const isFine = fine < L.fine && t.d < 190; if (isFine) fine++;
      const S = (isFine ? FINE : FAR)[t.naal ? 1 : 0], name = S[Math.floor(t.a * S.length)], r = t.naal ? t.h * 0.2 : t.h * 0.36;
      o.position.set((t.x - origin.lng) * kx, e + base - 0.2, -(t.y - origin.lat) * MLAT); o.rotation.set(0, t.b * 6.283, 0); o.scale.set(r * (0.9 + 0.2 * t.c), t.h, r * (1.1 - 0.2 * t.c)); o.updateMatrix();
      if (t.naal) col.setRGB(0.68 + 0.25 * t.c, 1 + 0.3 * t.b, 0.66 + 0.2 * t.a); else col.setRGB(0.95 + 0.4 * t.c, 1.02 + 0.22 * t.b, 0.75 + 0.25 * t.a);
      for (const m of IM[name]) { if (m.count >= 1100) continue; m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count, col); m.count++; tris += m.geometry.index.count / 3; } count++;
    }
    for (const a of Object.values(IM)) for (const m of a) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.visible = m.count > 0; }
    last = { lat: K.lat, lon: K.lon, b: K.b, z: map.getZoom(), dist: K.dist };
  }
  function check(force) {
    if (!wanted()) { if (last) { last = null; map.triggerRepaint(); } return; }
    if (!force && last) { const K = camInfo(), lim = Math.max(12, K.dist * 0.12); if (Math.hypot((K.lat - last.lat) * MLAT, (K.lon - last.lon) * MLAT * Math.cos(K.lat * RAD)) < lim && Math.abs(((K.b - last.b) / RAD + 540) % 360 - 180) < 18) return; }
    rebuild(); map.triggerRepaint();
  }
  // bliver kortet tungt, mens man bevæger sig, vises færre træer
  let tPrev = 0, slow = 0, seen = 0;
  const layer = {
    id: 'trees3d', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) { renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: false }); renderer.autoClear = false; renderer.info.autoReset = true; },
    render(gl, matrix) {
      if (!last || !origin || !count) return;
      const now = performance.now(), dt = now - tPrev; tPrev = now;
      if (map.isMoving() && dt < 400) { seen++; if (dt > 48) slow++; if (seen >= 60) { if (slow > 36 && lv < LEVELS.length - 1) { lv++; if (onLevel) onLevel(lv); setTimeout(() => check(true), 0); } seen = slow = 0; } }
      const s = origin.m.meterInMercatorCoordinateUnits(), K = camInfo();
      const l = new THREE.Matrix4().set(s, 0, 0, origin.m.x, 0, 0, s, origin.m.y, 0, s, 0, -s * (T.elevation || 0), 0, 0, 0, 1);
      cam.projectionMatrix.fromArray(matrix).multiply(l); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      U.uW.value = K.mpp; U.uFade.value = Math.min(1, Math.max(0, (map.getZoom() - 15.9) / 0.25)); const bw = gl.drawingBufferWidth, bh = gl.drawingBufferHeight; U.uSee.value = T.cameraToCenterDistance * bw / T.width * 2.6;
      for (let i = 0; i < 13; i++) { const q = U.uR.value[i]; if (!path[i]) { q.z = -1; continue; } q.set(path[i].x, path[i].y, path[i].z, 1).applyMatrix4(cam.projectionMatrix); const w = q.w; q.set((q.x / w + 1) / 2 * bw, (q.y / w + 1) / 2 * bh, w * K.mpp, 0); }
      U.uFogD.value = Math.max(1300, K.dist * 3);
      renderer.resetState(); renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); renderer.render(scene, cam); renderer.resetState();
    }
  };
  map.addLayer(layer, beforeId && map.getLayer(beforeId) ? beforeId : undefined);
  let busy = 0; const onMove = () => { const t = performance.now(); if (t - busy > 120) { busy = t; check(); } }; map.on('move', onMove);
  map.on('idle', () => { if (wanted() && origin && last && !last.settled) { check(true); last.settled = true; } }); // terrænet er nu hentet helt: sæt træerne præcist på jorden
  const api = {
    setOn(v) { on = v; check(true); map.triggerRepaint(); },
    setMood(k, fog) { const a = LIGHT[k] || LIGHT.dag; hemi.color.set(a[0]); hemi.groundColor.set(a[1]); hemi.intensity = a[2]; sun.color.set(a[3]); sun.intensity = a[4]; if (fog) U.uFog.value.set(fog).convertLinearToSRGB(); map.triggerRepaint(); },
    stats: () => ({ count, tris, level: lv, on: !!last }), refresh: () => check(true)
  };
  api.setMood('dag'); check(true); return api;
}
