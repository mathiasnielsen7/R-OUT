// R-OUT: levende natur i 3D-kortet – himmel, vand, skygger, skovbund, træer og vandreren.
// Alt tegnes i ét lag oven på MapLibres terræn med samme lys, så det hører sammen.
import * as THREE from './vendor/three.module.min.js';
import { createTrees, hash, smooth, polysOf, inside, material, U } from './trees3d.js';
import { createWalker } from './walker3d.js';

const RAD = Math.PI / 180, MLAT = 111320;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const srgb = (h) => { const c = new THREE.Color(h); return c.convertLinearToSRGB(); }; // farver til egne shadere, der skriver direkte til skærmen

// fælles for himmel og vand: himlens farve i en retning (samme farver som kortets horisont)
const SKY = `
uniform vec3 uZen,uHor,uSunC,uSun;uniform float uCloud,uNight,uT;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 skyBase(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.55,y),.7));c+=uSunC*(pow(s,8.)*.16+pow(s,64.)*.3)*(1.-uCloud*.85);return c;}`;
const FULL = 'varying vec3 vDir;uniform vec3 uA,uB,uC;void main(){vDir=uA+position.x*uB+position.y*uC;gl_Position=vec4(position.xy,1.,1.);}';

function makeSky(E) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.ShaderMaterial({ uniforms: { ...E, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() } }, vertexShader: FULL, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    fragmentShader: `varying vec3 vDir;${SKY}
    void main(){vec3 d=normalize(vDir);vec3 c=skyBase(d);
      float s=dot(d,uSun);c+=uSunC*smoothstep(.99965,.9999,s)*1.2*(1.-smoothstep(.5,.95,uCloud));
      if(d.y>.012){vec2 p=d.xz/(d.y+.09);
        if(uNight>.02){vec2 q=d.xz/(d.y+.35)*70.;float st=h2(floor(q));vec2 f=fract(q)-.5;c+=vec3(.9,.95,1.)*step(.985,st)*smoothstep(.16,.0,length(f))*uNight*(1.-uCloud)*smoothstep(.03,.2,d.y)*(.5+.5*h2(floor(q)+7.));}
        p=p*1.15+vec2(uT*.006,uT*.002);float n=vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7)*.08;
        float k=smoothstep(.69-uCloud*.5,.86-uCloud*.42,n)*smoothstep(.012,.09,d.y);
        vec3 lit=mix(uHor*1.08+.05*(1.-uNight),uSunC*.55+uHor*.5,.35*(1.-uCloud)),dark=mix(uZen,uHor,.55)*.86;c=mix(c,mix(lit,dark,smoothstep(.42,.72,n)*(.55+.4*uCloud)),k*.92);}
      gl_FragColor=vec4(c,1.);}` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -10; return q;
}

// ---------- vand ----------
function waveTex() { // bølgernes normaler: gentager sig uden kanter
  const N = 256, h = new Float32Array(N * N), W = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, f = 2 + Math.floor(r() * r() * 17), x = Math.round(Math.cos(a) * f), y = Math.round(Math.sin(a) * f); W.push([x, y, r() * 6.283, 1 / (1 + Math.hypot(x, y))]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0; for (const [x, y, p, a] of W) v += a * Math.sin((x * i + y * j) / N * 6.283 + p); h[j * N + i] = v; }
  const d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const gx = h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N], gy = h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i], k = (j * N + i) * 4; d[k] = clamp(128 + gx * 260, 0, 255); d[k + 1] = clamp(128 + gy * 260, 0, 255); d[k + 2] = 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function makeWater(ctx, E, vectors) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, // hvert punkt males kun én gang, også hvor kortfliser overlapper
    uniforms: { ...E, uN: { value: waveTex() }, uEye: { value: new THREE.Vector3() }, uRain: { value: 0 }, uWind: { value: 1 }, uDay: { value: 1 } },
    vertexShader: 'attribute vec2 flow;varying vec3 vP;varying vec2 vF;uniform vec3 uEye;void main(){vP=position;vF=flow;vec3 p=position;float d=distance(p,uEye);p.y+=clamp(d*.0022,.06,5.);gl_Position=projectionMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 vP;varying vec2 vF;uniform sampler2D uN;uniform vec3 uEye;uniform float uRain,uWind,uDay;${SKY}
    void main(){vec3 v=normalize(vP-uEye);float d=distance(vP,uEye);vec2 p=vP.xz;float fl=length(vF);
      vec2 a=fl>.01?vF*uT*.9:vec2(uT*.22,uT*.13)*uWind;
      vec2 n=(texture2D(uN,p/31.+a/31.).xy-.5)*1.1+(texture2D(uN,p.yx/11.-a.yx/14.).xy-.5)*.9+(texture2D(uN,p/3.7+a.yx/6.).xy-.5)*(.7+uRain*1.3+fl*.6);
      n+=(texture2D(uN,p/140.+vec2(uT*.0012)).xy-.5)*.9;
      float am=mix(.34,.13,smoothstep(30.,900.,d))*(.65+.5*uWind);vec3 N=normalize(vec3(n.x*am,1.,n.y*am));
      vec3 R=reflect(v,N);R.y=abs(R.y)+.015;float F=.03+.97*pow(1.-max(dot(-v,N),0.),4.2);
      vec3 sky=skyBase(normalize(R));sky=mix(sky,sky*vec3(.36,.45,.42),.72*(1.-smoothstep(.03,.2,R.y))); // bjergene spejler sig nederst
      vec3 deep=mix(vec3(.035,.09,.10),vec3(.05,.15,.17),max(dot(N,uSun),0.))*(.35+.75*uDay);if(fl>.01)deep=vec3(.10,.15,.14)*(.35+.75*uDay);
      vec3 c=mix(deep,sky,clamp(F+.06,0.,1.));float sp=pow(max(dot(normalize(R),uSun),0.),240.);c+=uSunC*sp*1.6*(1.-uCloud*.9);
      if(fl>.01){float w=texture2D(uN,p/2.1+vF*uT*.7).x*texture2D(uN,p/5.3+vF*uT*.5).y;c+=vec3(.5,.55,.55)*smoothstep(.33,.5,w)*(.3+.6*uDay);}
      float hz=.85*(1.-exp(-pow(d/7000.,1.4)));c=mix(c,uHor,hz);
      gl_FragColor=vec4(c,fl>.01?.82:mix(.8,.97,max(F,hz)));}` });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false;
  const streams = vectors.lines.filter((f) => f.properties.k === 'water').flatMap((f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates).map((c) => ({ c, w: f.properties.c === 'river' ? 5 : f.properties.c === 'canal' ? 4 : 1.7 })));
  const memo = new Map(); let sig = '', at = null, O = null;
  // overfladens højde: det laveste af en stribe punkter inde i stykket
  const level = (P, tri) => { const T = []; for (const [a, b, c] of tri) { const x = (P[a].x + P[b].x + P[c].x) / 3, y = (P[a].y + P[b].y + P[c].y) / 3; T.push([Math.abs((P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[c].x - P[a].x) * (P[b].y - P[a].y)), x, y]); } T.sort((p, q) => q[0] - p[0]); const e = T.slice(0, 9).map((t) => ctx.elev(t[1], t[2])).filter((v) => v != null).sort((p, q) => p - q); return e.length ? e[Math.floor(e.length * 0.3)] : null; };
  function rebuild(force) {
    const K = ctx.K(), map = ctx.map; if (map.getZoom() < 11.5 || map.getPitch() < 30) { const was = mesh.visible; mesh.visible = false; at = null; return was; }
    const far = !at || O !== ctx.O || Math.hypot((K.c.lat - at.lat) * MLAT, (K.c.lng - at.lng) * MLAT * 0.56) > Math.max(60, K.dist * 0.3); if (!force && !far) return false;
    let F = []; try { F = map.querySourceFeatures('omt', { sourceLayer: 'water' }).filter((f) => f.properties.class !== 'swimming_pool'); } catch (e) { /* ikke hentet endnu */ }
    const pos = [], flow = [], idx = [], seen = new Set(); ctx.lakes = [];
    for (const f of F) for (const P of polysOf([f])) {
      const key = P.bb.map((v) => v.toFixed(5)).join() + P.c[0].length; if (seen.has(key)) continue; seen.add(key); ctx.lakes.push(P);
      let q = memo.get(key);
      if (!q || q.O !== ctx.O || q.zero || q.d > K.dist * 1.6) {
        const ring = (r) => { const a = r.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y)); return a; }, sh = ring(P.c[0]), ho = P.c.slice(1).map(ring).filter((h) => h.length > 2); if (sh.length < 3 || sh.length > 6000) continue;
        const pts = sh.concat(...ho), tri = THREE.ShapeUtils.triangulateShape(sh, ho), riv = f.properties.class === 'river', e0 = level(pts, tri); if (e0 == null) continue;
        const v = []; pts.forEach((p) => { const e = riv ? ctx.elev(p.x, p.y) ?? e0 : e0, w = ctx.local(p.x, p.y, riv ? Math.min(e, e0 + 25) : e0); v.push(w.x, w.y, w.z); });
        q = { v, tri: tri.flat(), O: ctx.O, zero: e0 === 0, d: K.dist }; if (memo.size > 400) memo.clear(); memo.set(key, q);
      }
      const n = pos.length / 3; for (const x of q.v) pos.push(x); for (let i = 0; i < q.v.length / 3; i++) flow.push(0, 0); for (const i of q.tri) idx.push(i + n);
    }
    if (K.dist < 700) { // bække som smalle bånd, der løber nedad
      const kx = MLAT * Math.cos(K.c.lat * RAD), near = 420;
      for (const s of streams) {
        const pts = []; for (let i = 1; i < s.c.length; i++) { const [a, b] = [s.c[i - 1], s.c[i]], L = Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * MLAT); if (Math.hypot((a[0] - K.c.lng) * kx, (a[1] - K.c.lat) * MLAT) > near + L) continue; const n = Math.max(1, Math.ceil(L / 7)); for (let j = pts.length ? 1 : 0; j <= n; j++) { const x = lerp(a[0], b[0], j / n), y = lerp(a[1], b[1], j / n), e = ctx.elev(x, y); if (e != null) pts.push(ctx.local(x, y, e + 0.12)); } }
        if (pts.length < 2) continue; const down = pts[0].y >= pts[pts.length - 1].y ? -1 : 1, n = pos.length / 3;
        pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, w = s.w / 2 * (0.75 + 0.5 * hash(i, pts.length, 3)); for (const k of [-1, 1]) { pos.push(p.x - dz / l * w * k, p.y, p.z + dx / l * w * k); flow.push(dx / l * down, dz / l * down); } if (i) { const q = n + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx); mesh.geometry.dispose(); mesh.geometry = g; mesh.visible = idx.length > 0; at = { lat: K.c.lat, lng: K.c.lng }; O = ctx.O; return true;
  }
  return { mesh, mat, rebuild };
}

// ---------- skygger ----------
function makeShadows(ctx) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 64, 4, 32, 64, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, -64); g.scale(1, 2); g.fillStyle = gr; g.fillRect(0, 32, 64, 64); g.restore();
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0, 1, 1, 0, 1], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); q.setIndex([0, 2, 1, 1, 2, 3]);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x05080a, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.3 }), N = 420, im = new THREE.InstancedMesh(q, mat, N + 1); im.frustumCulled = false; im.renderOrder = 2; im.count = 0;
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3();
  const put = (i, x, y, e, h, r, sun, near) => { // en aflang plet fra foden og væk fra solen, lagt efter jorden
    const alt = Math.max(sun.y, 0.16), hl = Math.hypot(sun.x, sun.z) || 1, L = Math.min(h * 0.85 * hl / alt, h * 2.4) + r, dx = -sun.x / hl, dz = -sun.z / hl, a = ctx.local(x, y, e), kx = MLAT * Math.cos(ctx.O.lat * RAD), tip = ctx.elev(x + dx * L / kx, y - dz * L / MLAT) ?? e;
    a.x -= dx * r * 0.7; a.z -= dz * r * 0.7; Z.set(dx * (L + r * 0.7), tip - e, dz * (L + r * 0.7)); X.set(-dz * r, 0, dx * r); Y.set(0, 1, 0); M.makeBasis(X, Y, Z); M.setPosition(a.x, a.y + near, a.z); im.setMatrixAt(i, M);
  };
  return { im, mat, trees(used, sun) { let n = 0; for (const t of used) { if (n >= N || t.d > 420) break; put(n++, t.x, t.y, t.e, t.h, t.r * 1.15, sun, 0.32 + t.d * 0.0016); } im.userData.n = n; im.count = n; im.instanceMatrix.needsUpdate = true; },
    walker(w, sun) { const n = im.userData.n || 0; if (!w) { im.count = n; return; } put(n, w.x, w.y, w.e, 1.75 * w.s, 0.42 * w.s, sun, 0.12); im.count = n + 1; im.instanceMatrix.needsUpdate = true; } };
}

// ---------- skovbund: bregner, lyng, græs, sten og væltede stammer ----------
function plantTex(kind, month) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = kind.length * 97 + 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.lineCap = 'round';
  const brown = month >= 9 || month <= 3; // bregner er rustbrune fra oktober til april
  if (kind === 'fern') for (let f = 0; f < 6; f++) { // buede blade med fine småblade, der bliver kortere mod spidsen
    const a = lerp(-1.2, 1.2, f / 5) + (r() - 0.5) * 0.2, L = 175 + r() * 60, P = (t) => [128 + Math.sin(a) * L * (t + 0.12 * t * t), 253 - L * (Math.cos(a) * t + 0.42 * t * (1 - t) * Math.abs(Math.sin(a)) - 0.16 * t * t * Math.abs(a))], hue = brown ? 24 + r() * 16 : 82 + r() * 20, lum = brown ? 27 + r() * 13 : 24 + r() * 12;
    for (let i = 3; i < 30; i++) { const t = i / 30, [x, y] = P(t), [x2, y2] = P(t + 0.02), dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy) || 1, tx = dx / l, ty = dy / l, w = 33 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)), 0.8) * (1 - 0.35 * t);
      for (const k of [-1, 1]) { const ex = -ty * k * w + tx * w * 0.42, ey = tx * k * w + ty * w * 0.42; for (let q = 1; q < 7; q++) { const u = q / 7; g.fillStyle = `hsl(${hue + r() * 8},${brown ? 36 + r() * 14 : 34 + r() * 16}%,${lum + r() * 15 + 5 * u}%)`; g.beginPath(); g.ellipse(x + ex * u, y + ey * u, 3.1 * (1.1 - 0.75 * u), 1.7, Math.atan2(ey, ex) + 0.5, 0, 7); g.fill(); } } }
    g.strokeStyle = brown ? '#5a3a20' : '#4e5a2a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(128, 255); for (let t = 0.05; t <= 1; t += 0.05) g.lineTo(...P(t)); g.stroke(); }
  if (kind === 'heath') { const bloom = month === 7 || month === 8; for (let i = 0; i < 150; i++) { const a = (r() - 0.5) * 2, L = 120 + r() * 105, x = 128 + (r() - 0.5) * 60, ex = x + a * 70, ey = 252 - L * (1 - 0.3 * Math.abs(a)); g.strokeStyle = `hsl(${40 + r() * 50},${22 + r() * 18}%,${17 + r() * 16}%)`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 254); g.quadraticCurveTo(x, 200, ex, ey); g.stroke(); for (let k = 0; k < 7; k++) { g.fillStyle = bloom || (r() < 0.16) ? `hsl(${300 + r() * 24},${34 + r() * 22}%,${42 + r() * 20}%)` : `hsl(${brown ? 24 + r() * 26 : 80 + r() * 24},${22 + r() * 16}%,${26 + r() * 16}%)`; g.beginPath(); g.arc(lerp(x, ex, 0.55 + k * 0.07) + (r() - 0.5) * 9, lerp(254, ey, 0.55 + k * 0.07) + (r() - 0.5) * 7, 3 + r() * 2.6, 0, 7); g.fill(); } } }
  if (kind === 'grass') for (let i = 0; i < 95; i++) { const a = (r() - 0.5) * 2, L = (110 + r() * 130) * (1 - 0.35 * Math.abs(a)), x = 128 + a * 16 + (r() - 0.5) * 18; g.strokeStyle = `hsl(${brown ? 44 + r() * 26 : 66 + r() * 30},${26 + r() * 22}%,${28 + r() * 24}%)`; g.lineWidth = 2 + r() * 1.8; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + a * 18, 256 - L * 0.75, x + a * 96, 256 - L); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function cards(n, w, h, lean) { const p = [], no = [], uv = [], ix = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = Math.cos(a), s = Math.sin(a), k = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = (u - 0.5) * w, z = v * lean * (i % 2 ? 1 : -1); p.push(x * c - z * s, v * h, x * s + z * c); no.push(-s * 0.3, 1, c * 0.3); uv.push(u, v); } ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; }
function stoneTex(moss) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let s = 11 + (moss ? 5 : 0); const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = moss ? '#5b4a38' : '#7b7d7a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.24 ? `hsla(${74 + r() * 26},32%,${26 + r() * 14}%,.55)` : `hsla(${moss ? 26 : 60},${moss ? 20 : 4}%,${22 + r() * 46}%,.35)`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 1 + r() * (v < 0.24 ? 9 : 4), 1 + r() * 4, r() * 3, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
function makeGround(ctx, vectors, route, dflt) {
  const month = new Date().getMonth(), mk = (g, t, n) => { const m = new THREE.InstancedMesh(g, material(t, { see: false }), n); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); return m; };
  const rock = new THREE.IcosahedronGeometry(1, 2), rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + 0.28 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + 0.16 * Math.sin(y * 5 + x * 4); rp.setXYZ(i, x * k, y * k * 0.72, z * k * 0.85); } rock.computeVertexNormals(); const rg = rock.index ? rock : (() => { const g = rock; g.setIndex([...Array(rp.count).keys()]); return g; })();
  const log = new THREE.CylinderGeometry(0.16, 0.2, 1, 9, 5); log.rotateZ(Math.PI / 2); const lp = log.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i); lp.setY(i, lp.getY(i) + 0.05 * Math.sin(x * 5) + 0.012 * Math.sin(x * 31 + lp.getZ(i) * 20)); } log.computeVertexNormals();
  const I = { fern: mk(cards(4, 1.35, 0.85, 0.34), plantTex('fern', month), 1100), heath: mk(cards(3, 1.15, 0.62, 0.12), plantTex('heath', month), 1300), grass: mk(cards(3, 1.1, 0.55, 0.1), plantTex('grass', month), 1500), rock: mk(rg, stoneTex(false), 160), log: mk(log, stoneTex(true), 60) };
  const group = new THREE.Group(); group.add(...Object.values(I)); group.visible = false;
  const land = polysOf(vectors.land), wet = polysOf(vectors.water), ways = []; const add = (c, w) => { for (let i = 1; i < c.length; i++) ways.push([c[i - 1][0], c[i - 1][1], c[i][0], c[i][1], w]); }; add(route.map(([a, b]) => [b, a]), 1.15); for (const f of vectors.lines) { const p = f.properties; for (const c of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) add(c, p.k === 'water' ? (p.c === 'river' ? 3 : 1.1) : p.c === 'path' ? 0.9 : p.c === 'track' ? 1.6 : 3.6); }
  let at = null; const o = new THREE.Object3D(), col = new THREE.Color(), ORDER = { wood: 5, scrub: 4, bog: 3, heath: 2, rock: 6 };
  return { group, rebuild(force, thin) {
    const K = ctx.K(), map = ctx.map; if (K.dist > 125 || map.getPitch() < 35 || !map.getTerrain()) { const was = group.visible; group.visible = false; at = null; return was; }
    if (!force && at && at.O === ctx.O && Math.hypot((K.c.lat - at.lat) * MLAT, (K.c.lng - at.lng) * at.kx) < 7) return false;
    const { lat, lng } = K.c, kx = MLAT * Math.cos(Math.round(lat * 50) / 50 * RAD), R = 62, hit = (b) => b[2] > lng - R / kx && b[0] < lng + R / kx && b[3] > lat - R / MLAT && b[1] < lat + R / MLAT; at = { lat, lng, kx, O: ctx.O };
    const L = land.filter((p) => hit(p.bb)).sort((a, b) => (ORDER[b.k] || 1) - (ORDER[a.k] || 1)), Q = wet.concat(ctx.lakes || []).filter((p) => hit(p.bb)), Wy = ways.filter((w) => Math.max(w[0], w[2]) > lng - R / kx && Math.min(w[0], w[2]) < lng + R / kx && Math.max(w[1], w[3]) > lat - R / MLAT && Math.min(w[1], w[3]) < lat + R / MLAT);
    for (const m of Object.values(I)) m.count = 0; const st = thin ? 2.5 : 1.75, i0 = Math.floor((lng * kx - R) / st), j0 = Math.floor((lat * MLAT - R) / st), n = Math.ceil(2 * R / st);
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) {
      const X = (i + hash(i, j, 21)) * st, Y = (j + hash(i, j, 22)) * st, d = Math.hypot(X - lng * kx, Y - lat * MLAT), q = hash(i, j, 23); if (d > R || q > 1.15 - 0.55 * (d / R)) continue; const x = X / kx, y = Y / MLAT;
      const P = L.find((p) => x > p.bb[0] && x < p.bb[2] && y > p.bb[1] && y < p.bb[3] && inside(p, x, y)), k = P ? P.k : dflt; if (k === 'town' || k === 'farm' || k === 'sand') continue;
      let near = false; for (const w of Wy) { const ax = (w[0] - x) * kx, ay = (w[1] - y) * MLAT, ux = (w[2] - w[0]) * kx, uy = (w[3] - w[1]) * MLAT, t = clamp(-(ax * ux + ay * uy) / (ux * ux + uy * uy || 1)); if (Math.hypot(ax + ux * t, ay + uy * t) < w[4]) { near = true; break; } } if (near || Q.some((p) => inside(p, x, y))) continue;
      const pat = smooth(X / 9, Y / 9, 31), v = hash(i, j, 24), u = hash(i, j, 25); let kind;
      if (v < 0.018 + (k === 'rock' ? 0.12 : k === 'heath' ? 0.02 : 0)) kind = 'rock'; else if (k === 'wood' && v > 0.991) kind = 'log'; else if (k === 'wood') kind = pat > 0.47 && v < 0.8 ? 'fern' : v < 0.42 ? 'grass' : null; else if (k === 'scrub') kind = pat > 0.5 ? 'fern' : 'grass'; else if (k === 'heath' || k === 'rock') kind = pat > 0.4 ? 'heath' : 'grass'; else if (k === 'bog') kind = pat > 0.6 ? 'heath' : 'grass'; else kind = pat > 0.45 ? 'grass' : null;
      if (!kind) continue; const m = I[kind]; if (m.count >= m.instanceMatrix.count) continue; const e = ctx.elev(x, y); if (e == null) continue;
      o.position.copy(ctx.local(x, y, e - 0.05)); o.rotation.set(0, u * 6.283, 0); const z = 0.7 + 0.65 * hash(i, j, 26); if (kind === 'rock') o.scale.setScalar(0.18 + 0.55 * u * u * u + 0.1 * z); else if (kind === 'log') o.scale.set(2.4 + 3 * u, 1.2, 1.2); else o.scale.set(z, z * (0.85 + 0.35 * u), z); o.updateMatrix();
      m.setMatrixAt(m.count, o.matrix); const b = 0.8 + 0.4 * hash(i, j, 27); col.setRGB(b * (0.96 + 0.1 * u), b, b * 0.95); m.setColorAt(m.count, col); m.count++;
    }
    for (const m of Object.values(I)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.visible = m.count > 0; } group.visible = true; return true;
  }, count: () => Object.values(I).reduce((a, m) => a + m.count, 0) };
}

// ---------- det hele samlet ----------
// walker(): { lat, lon, heading, dist (meter gået) } eller null
export async function createNature({ map, vectors, route, needles, ground = 'heath', beforeId, level = 0, onLevel, walker, onWalker, trees: treesOn = true, nature: natureOn = true, reduce = false }) {
  const T = map.transform, scene = new THREE.Scene(), cam = new THREE.Camera(); let renderer = null;
  const ctx = { map, scene, O: null,
    K() { const c = map.getCenter(), mpp = 40075016.7 * Math.cos(c.lat * RAD) / T.worldSize, dist = T.cameraToCenterDistance * mpp, back = dist * Math.sin(map.getPitch() * RAD), b = map.getBearing() * RAD; return { c, mpp, dist, b, lat: c.lat - back * Math.cos(b) / MLAT, lon: c.lng - back * Math.sin(b) / (MLAT * Math.cos(c.lat * RAD)) }; },
    elev(lon, lat) { const e = map.queryTerrainElevation([lon, lat]); return e == null ? null : e + (T.elevation || 0); },
    local(lon, lat, e) { return new THREE.Vector3((lon - ctx.O.lng) * ctx.O.kx, e, -(lat - ctx.O.lat) * MLAT); } };
  const origin = () => { const c = map.getCenter(); if (!ctx.O || Math.hypot((c.lat - ctx.O.lat) * MLAT, (c.lng - ctx.O.lng) * ctx.O.kx) > 2500) ctx.O = { lng: c.lng, lat: c.lat, kx: MLAT * Math.cos(c.lat * RAD), m: maplibregl.MercatorCoordinate.fromLngLat(c, 0) }; };
  origin();
  const E = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uCloud: { value: 0 }, uNight: { value: 0 }, uT: { value: 0 } };
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun);
  const sky = makeSky(E), water = makeWater(ctx, E, vectors), shade = makeShadows(ctx), floor = makeGround(ctx, vectors, route, ground), man = createWalker(THREE); scene.add(sky, water.mesh, shade.im, floor.group, man.group);
  const trees = await createTrees({ ctx, vectors, route, needles, level }); trees.setOn(treesOn);
  let shown = null, idleAt = performance.now(), wPos = null;
  function check(force) {
    origin(); let ch = trees.check(force); if (ch) shade.trees(trees.used, E.uSun.value);
    if (natureOn) { ch = water.rebuild(force) || ch; ch = floor.rebuild(force, trees.level > 0) || ch; } else { ch = ch || water.mesh.visible || floor.group.visible; water.mesh.visible = floor.group.visible = false; }
    if (ch) map.triggerRepaint();
  }
  function placeWalker() {
    const w = natureOn && walker ? walker() : null, K = ctx.K(); let vis = false; wPos = null;
    if (w && K.dist < 260 && map.getPitch() > 25 && map.getTerrain()) { const e = ctx.elev(w.lon, w.lat); if (e != null) { const px = T.cameraToCenterDistance / (K.dist / K.mpp) / K.mpp, s = clamp(78 / (1.8 * px), 1.05, 6); man.set(ctx.local(w.lon, w.lat, e), w.heading, w.dist, s); wPos = { x: w.lon, y: w.lat, e, s }; vis = true; } }
    man.group.visible = vis; shade.walker(wPos, E.uSun.value); if (vis !== shown) { shown = vis; if (onWalker) onWalker(vis); }
  }
  let tPrev = 0, slow = 0, seen = 0; const eye = new THREE.Vector4(), inv = new THREE.Matrix4(), v4 = new THREE.Vector4();
  const layer = { id: 'nature3d', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) { renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: false }); renderer.autoClear = false; },
    render(gl, matrix) {
      if (!map.getTerrain() || !ctx.O) return; const now = performance.now(), dt = now - tPrev; tPrev = now;
      if (map.isMoving() && dt < 400) { seen++; if (dt > 48) slow++; if (seen >= 60) { if (slow > 36 && trees.level < trees.maxLevel) { trees.level++; if (onLevel) onLevel(trees.level); setTimeout(() => check(true), 0); } seen = slow = 0; } }
      const O = ctx.O, s = O.m.meterInMercatorCoordinateUnits(), K = ctx.K();
      cam.projectionMatrix.fromArray(matrix).multiply(inv.set(s, 0, 0, O.m.x, 0, 0, s, O.m.y, 0, s, 0, -s * (T.elevation || 0), 0, 0, 0, 1)); inv.copy(cam.projectionMatrix).invert(); cam.projectionMatrixInverse.copy(inv);
      eye.set(0, 0, 1, 0).applyMatrix4(inv).divideScalar(eye.w || 1); E.uT.value = (now / 1000) % 3600; water.mat.uniforms.uEye.value.set(eye.x, eye.y, eye.z);
      sky.visible = natureOn && map.getPitch() > 45; if (sky.visible) { const D = (x, y) => { v4.set(x, y, 0.6, 1).applyMatrix4(inv).divideScalar(v4.w); return new THREE.Vector3(v4.x - eye.x, v4.y - eye.y, v4.z - eye.z); }; const a = D(0, 0), k = a.length(), u = sky.material.uniforms; u.uA.value.copy(a).divideScalar(k); u.uB.value.copy(D(1, 0)).sub(a).divideScalar(k); u.uC.value.copy(D(0, 1)).sub(a).divideScalar(k); }
      placeWalker(); trees.frame(K, cam, gl); if (map.getZoom() < 15.9) U.uFade.value = 1; shade.im.visible = trees.used.length > 0 || !!wPos;
      renderer.resetState(); renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); renderer.clearStencil(); renderer.render(scene, cam); renderer.resetState(); map.painter.currentStencilSource = undefined;
    } };
  map.addLayer(layer, beforeId && map.getLayer(beforeId) ? beforeId : undefined);
  let busy = 0, settled = false; const awake = () => { idleAt = performance.now(); };
  map.on('move', () => { awake(); settled = false; const t = performance.now(); if (t - busy > 120) { busy = t; check(); } });
  map.on('idle', () => { if (!settled) { settled = true; check(true); } }); // terrænet er nu hentet helt: sæt alt præcist på jorden
  // vand, skyer og vandrer bevæger sig roligt, og holder pause, når telefonen har ligget stille (batteri)
  if (!reduce) setInterval(() => { if (!natureOn || document.hidden || map.isMoving() || performance.now() - idleAt > 45000 || !map.getTerrain() || map.getPitch() < 40) return; if (water.mesh.visible || man.group.visible) map.triggerRepaint(); }, 66);
  for (const ev of ['touchstart', 'mousedown', 'wheel']) map.getCanvas().addEventListener(ev, awake, { passive: true });
  const api = {
    // lyset: { sun: [x,y,z], sunColor, sunPower, zenith, horizon, fog, hemi, hemiGround, hemiPower, cloud, night, rain, wind, day }
    setEnv(e) { E.uSun.value.set(...e.sun).normalize(); E.uZen.value.copy(srgb(e.zenith)); E.uHor.value.copy(srgb(e.horizon)); E.uSunC.value.copy(srgb(e.sunColor)).multiplyScalar(e.sunPower / 2.2); E.uCloud.value = e.cloud; E.uNight.value = e.night; const w = water.mat.uniforms; w.uRain.value = e.rain; w.uWind.value = e.wind; w.uDay.value = e.day;
      hemi.color.set(e.hemi); hemi.groundColor.set(e.hemiGround); hemi.intensity = e.hemiPower; sun.color.set(e.sunColor); sun.intensity = e.sunPower; sun.position.copy(E.uSun.value); U.uFog.value.copy(srgb(e.fog)); shade.mat.opacity = 0.34 * clamp(e.sunPower / 2) * (1 - 0.7 * e.cloud); shade.trees(trees.used, E.uSun.value); awake(); map.triggerRepaint(); },
    setTrees(v) { trees.setOn(v); check(true); map.triggerRepaint(); }, setNature(v) { natureOn = v; check(true); map.triggerRepaint(); }, setLevel(l) { trees.level = l; check(true); },
    dress: (o) => man.dress(o), stats: () => ({ ...trees.stats(), ground: floor.count(), water: water.mesh.visible, walker: !!wPos })
  };
  check(true); return api;
}
