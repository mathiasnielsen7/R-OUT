// Finder de bedste fotos langs ruten til startskærmens panorering.
// Kun billeder, som Wikimedia Commons' egne bedømmere har kåret som
// "Featured picture", "Quality image" eller "Valued image" – altså ikke tilfældige snapshots.
// Kører i GitHub Actions (der er adgang til Commons) og skriver pkg/<rute>/hero/.
import fs from 'node:fs';
import vm from 'node:vm';

const ROUTE = process.env.ROUTE || 'west-highland-way';
const MAX_OFF_M = Number(process.env.MAX_OFF_M || 6000); // højst så langt fra ruten
const PICKS = Number(process.env.PICKS || 14);
const OUT = `pkg/${ROUTE}/hero`;
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'R-OUT/1.0 (https://github.com/mathiasnielsen7/R-OUT; hiking app hero photos)';

const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(`routes/${ROUTE}.js`, 'utf8'), ctx);
const R = ctx.window.ROUTES[ROUTE];

function decode(str) {
  let i = 0, lat = 0, lon = 0; const out = [];
  while (i < str.length) {
    for (const k of [0, 1]) {
      let b, shift = 0, res = 0;
      do { b = str.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      const d = res & 1 ? ~(res >> 1) : res >> 1; if (k === 0) lat += d; else lon += d;
    }
    out.push([lat / 1e5, lon / 1e5]);
  }
  return out;
}
const line = decode(R.track);
const toRad = (d) => d * Math.PI / 180;
function dist(a, b) { // meter
  const dLa = toRad(b[0] - a[0]), dLo = toRad(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + dist(line[i - 1], line[i]));
const total = cum.at(-1);
function nearest(p) { // [km langs ruten, afstand i m] (groft: nærmeste punkt)
  let best = Infinity, bi = 0;
  for (let i = 0; i < line.length; i++) { const d = dist(p, line[i]); if (d < best) { best = d; bi = i; } }
  return [cum[bi] / 1000, best];
}

async function api(params) {
  const u = new URL(API); u.search = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let t = 0; t < 4; t++) {
    try { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (r.ok) return r.json(); } catch (e) {}
    await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
  }
  throw new Error('Commons svarer ikke: ' + u);
}

// 1) alle fotos med koordinater inden for ~6 km af ruten (geosøgning hver 3. km)
const ids = new Set();
for (let km = 0; km <= total / 1000; km += 3) {
  const i = cum.findIndex((c) => c >= km * 1000); const p = line[i < 0 ? line.length - 1 : i];
  const j = await api({ action: 'query', list: 'geosearch', gscoord: `${p[0]}|${p[1]}`, gsradius: String(Math.min(10000, MAX_OFF_M)), gsnamespace: '6', gslimit: '500' });
  for (const g of j.query?.geosearch || []) ids.add(g.pageid);
  process.stdout.write(`\rgeosøgning km ${km.toFixed(0)}: ${ids.size} filer`);
}
console.log();

// 2) hvilke af dem er kåret af Commons' bedømmere?
const RANK = { 'Category:Featured pictures on Wikimedia Commons': 3, 'Category:Quality images': 2, 'Category:Valued images sorted by promotion date': 1, 'Category:Valued images': 1 };
// kåringerne sættes med skabeloner på filsiden; kategorierne alene fanger ikke alle
const TPL = { 'Template:Assessments': 3, 'Template:QualityImage': 2, 'Template:VI': 1, 'Template:Valued image': 1 };
const good = [];
const list = [...ids];
for (let i = 0; i < list.length; i += 50) {
  const j = await api({ action: 'query', pageids: list.slice(i, i + 50).join('|'), prop: 'categories|templates|coordinates|imageinfo',
    clcategories: Object.keys(RANK).join('|'), cllimit: 'max', tltemplates: Object.keys(TPL).join('|'), tllimit: 'max', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1920',
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ObjectName|DateTimeOriginal|ImageDescription' });
  for (const p of j.query?.pages || []) {
    const cats = [...(p.categories || []).map((c) => c.title), ...(p.templates || []).map((t) => t.title)]; if (!cats.length) continue;
    const ii = p.imageinfo?.[0], co = p.coordinates?.[0]; if (!ii || !co) continue;
    if (!/jpeg/.test(ii.mime) || ii.width < 1600 || ii.width / ii.height < 1.2) continue; // kun liggende fotos i høj opløsning
    const [km, off] = nearest([co.lat, co.lon]); if (off > MAX_OFF_M) continue;
    const md = ii.extmetadata || {}, strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    good.push({ title: p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''), rank: Math.max(...cats.map((c) => RANK[c] || TPL[c] || 0)), cats,
      km: +km.toFixed(2), off: Math.round(off), w: ii.width, h: ii.height, thumb: ii.thumburl, page: ii.descriptionurl,
      author: strip(md.Artist?.value), license: strip(md.LicenseShortName?.value), licenseUrl: md.LicenseUrl?.value || '',
      desc: strip(md.ImageDescription?.value).slice(0, 200), date: strip(md.DateTimeOriginal?.value).slice(0, 10), lat: co.lat, lon: co.lon });
  }
  process.stdout.write(`\rtjekket ${Math.min(i + 50, list.length)}/${list.length}: ${good.length} kårede`);
}
console.log();
good.sort((a, b) => a.km - b.km);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/candidates.json`, JSON.stringify(good, null, 1));

// 3) vælg spredt langs ruten: del ruten i lige store stykker og tag det bedste i hvert
const manual = fs.existsSync(`${OUT}/pick.json`) ? JSON.parse(fs.readFileSync(`${OUT}/pick.json`, 'utf8')) : null; // håndplukket liste af titler
let picks;
if (manual) picks = manual.map((t) => good.find((g) => g.title === t)).filter(Boolean);
else {
  picks = [];
  const n = PICKS, seg = total / 1000 / n;
  for (let s = 0; s < n; s++) {
    const inSeg = good.filter((g) => g.km >= s * seg && g.km < (s + 1) * seg);
    inSeg.sort((a, b) => b.rank - a.rank || a.off - b.off || b.w - a.w);
    if (inSeg[0]) picks.push(inSeg[0]);
  }
}
// 4) hent billederne i 1920 px bredde og gem dem sammen med kreditering
const hero = [];
for (const [i, g] of picks.entries()) {
  const r = await fetch(g.thumb, { headers: { 'User-Agent': UA } }); if (!r.ok) { console.log('kunne ikke hente', g.title); continue; }
  const file = `${String(i + 1).padStart(2, '0')}.jpg`;
  fs.writeFileSync(`${OUT}/${file}`, Buffer.from(await r.arrayBuffer()));
  hero.push({ file, title: g.title, km: g.km, author: g.author, license: g.license, licenseUrl: g.licenseUrl, page: g.page, rank: g.rank });
}
for (const f of fs.readdirSync(OUT)) if (/^\d+\.jpg$/.test(f) && !hero.some((h) => h.file === f)) fs.unlinkSync(`${OUT}/${f}`);
fs.writeFileSync(`${OUT}/hero.json`, JSON.stringify(hero, null, 1));
console.log(`${good.length} kårede fotos fundet, ${hero.length} valgt:`); for (const h of hero) console.log(` km ${h.km.toFixed(1)}  [${h.rank}] ${h.title} – ${h.author}`);
