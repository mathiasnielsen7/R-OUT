// Træer til three.js – overført fra MOSAIC (bevogtningsdelen), kun trædelen.
// Modulet tager THREE som parameter, så det virker med den three.js-udgave, appen allerede har (testet med r160).
//
//   import * as THREE from '../../js/vendor/three.module.min.js';
//   import { indlaesTraeer, placerTraeer, enkleTraeer } from './traeer.js';
//   const kit = await indlaesTraeer(THREE, new URL('./', import.meta.url));
//   const gruppe = placerTraeer(THREE, kit, liste, { jord: (x, z) => 0 });
//   scene.add(gruppe);
//
// En liste er træer i meter i three.js' koordinater (y op):
//   { x, z, h, r, naal }   h = højde, r = kroneradius, naal = true for nåletræ
// Jordhøjden under hvert træ kommer fra funktionen opts.jord(x, z) (standard 0).

// Indlæser modeller/traeer.json og teksturer/*.webp. baseUrl peger på mappen import/traeer/.
export async function indlaesTraeer(THREE, baseUrl) {
  const base = new URL(baseUrl, location.href);
  const data = await (await fetch(new URL('modeller/traeer.json', base))).json();
  const loader = new THREE.TextureLoader();
  const tex = data.teksturer.map((fn) => {
    const t = loader.load(new URL('teksturer/' + fn, base).href);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; // r152+; i r128 bruges standard
    t.anisotropy = 4;
    return t;
  });
  // Samme materiale som i MOSAIC: alfa-afskæring for bladene, dobbeltsidet, let dæmpet farve
  const mats = tex.map((t) => new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xdcdfd4 }));
  const geoms = data.modeller.map((m) =>
    m.parts.map((pt) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pt.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pt.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(pt.u, 2));
      g.setIndex(pt.i);
      return { g, mat: mats[pt.t] };
    })
  );
  return { modeller: data.modeller, geoms, mats, tex };
}

// Placerer træerne som InstancedMesh (én pr. modeldel). Valg af model, drejning og skalering som i MOSAIC:
// - løvtræer (naal=false) vælger blandt modeller af type 0, nåletræer blandt type 1; vægten w gør de to birke dobbelt så hyppige
// - tilfældig drejning om lodret akse og ±10 % variation i kronebredde (fast frø, så det samme træ ser ens ud hver gang)
// - kroneradius begrænses til højst den målte radius og mindst 1,2 m eller 42 % af højden
// - foden sænkes 0,15 m, så stammen ikke svæver på skrånende jord
export function placerTraeer(THREE, kit, liste, opts = {}) {
  const jord = opts.jord || (() => 0);
  const gruppe = new THREE.Group();
  const byType = [[], []];
  kit.modeller.forEach((m, mi) => { for (let w = 0; w < (m.w || 1); w++) byType[m.type].push(mi); });
  let seed = opts.seed || 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = [], cnt = kit.modeller.map(() => 0);
  for (const t of liste) {
    const L = byType[t.naal ? 1 : 0].length ? byType[t.naal ? 1 : 0] : byType[0];
    const mi = L[Math.floor(rnd() * L.length)];
    pick.push(mi); cnt[mi]++;
  }
  const IMs = kit.geoms.map((parts, mi) => parts.map(({ g, mat }) => {
    const im = new THREE.InstancedMesh(g, mat, Math.max(1, cnt[mi]));
    im.count = 0; im.frustumCulled = false; gruppe.add(im); return im;
  }));
  const o = new THREE.Object3D();
  liste.forEach((t, i) => {
    const rr = Math.min(t.r, Math.max(1.2, t.h * 0.42));
    o.position.set(t.x, jord(t.x, t.z) - 0.15, t.z);
    o.rotation.set(0, rnd() * 6.28, 0);
    o.scale.set(rr * (0.9 + rnd() * 0.2), t.h * 1.02, rr * (0.9 + rnd() * 0.2));
    o.updateMatrix();
    for (const im of IMs[pick[i]]) { im.setMatrixAt(im.count, o.matrix); im.count++; }
  });
  IMs.flat().forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  return gruppe;
}

// Enkle træer uden modelfiler (MOSAICs reserveudgave): løvtræ = stamme + knoldet kugle, nåletræ = stamme + tre kegler.
// Bruges i MOSAIC, når modellerne ikke er indlæst. De er meget lette (ca. 90 og 60 flader) og egner sig også på afstand.
export function enkleTraeer(THREE, liste, opts = {}) {
  const jord = opts.jord || (() => 0);
  const geomLoev = () => {
    const tr = new THREE.CylinderGeometry(0.06, 0.09, 0.42, 6); tr.translate(0, 0.21, 0);
    const cr = new THREE.IcosahedronGeometry(1, 1); const p = cr.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.13 * Math.sin(x * 7.1 + z * 3.3) * Math.cos(y * 5.2); p.setXYZ(i, x * n, y * 0.36 + 0.62, z * n); }
    cr.computeVertexNormals(); return [tr, cr];
  };
  const geomNaal = () => {
    const tr = new THREE.CylinderGeometry(0.04, 0.06, 0.2, 6); tr.translate(0, 0.1, 0); const parts = [tr];
    [[0.55, 0.12, 0.62], [0.42, 0.38, 0.5], [0.28, 0.62, 0.4]].forEach(([r, y, h]) => { const c = new THREE.ConeGeometry(r * 1.8, h, 9); c.translate(0, y + h / 2, 0); parts.push(c); });
    return parts;
  };
  // samler delene i én geometri; stammen får brun farve, kronen hvid (farves pr. træ)
  const merge = (arr) => {
    const P = [], N = [], C = [];
    arr.forEach((g, gi) => {
      const gg = g.index ? g.toNonIndexed() : g; const pa = gg.attributes.position, na = gg.attributes.normal;
      for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); N.push(na.getX(i), na.getY(i), na.getZ(i)); C.push(...(gi === 0 ? [0.32, 0.24, 0.17] : [1, 1, 1])); }
    });
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return b;
  };
  const geo = [merge(geomLoev()), merge(geomNaal())];
  const cnt = [0, 0]; liste.forEach((t) => cnt[t.naal ? 1 : 0]++);
  const mats = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshLambertMaterial({ vertexColors: true })];
  const IM = [0, 1].map((k) => { const m = new THREE.InstancedMesh(geo[k], mats[k], Math.max(1, cnt[k])); m.count = cnt[k]; m.frustumCulled = false; return m; });
  const n = [0, 0], o = new THREE.Object3D(), col = new THREE.Color();
  let seed = opts.seed || 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const t of liste) {
    const k = t.naal ? 1 : 0; const rr = Math.min(t.r, Math.max(1.2, t.h * 0.45));
    o.position.set(t.x, jord(t.x, t.z), t.z); o.rotation.set(0, rnd() * 6.28, 0); o.scale.set(rr * (0.9 + rnd() * 0.2), t.h, rr * (0.9 + rnd() * 0.2)); o.updateMatrix();
    IM[k].setMatrixAt(n[k], o.matrix);
    if (k) col.setHSL(0.33 + rnd() * 0.04, 0.38 + rnd() * 0.12, 0.16 + rnd() * 0.06); else col.setHSL(0.2 + rnd() * 0.07, 0.3 + rnd() * 0.15, 0.24 + rnd() * 0.08);
    IM[k].setColorAt(n[k], col); n[k]++;
  }
  const gruppe = new THREE.Group();
  IM.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; gruppe.add(m); });
  return gruppe;
}
