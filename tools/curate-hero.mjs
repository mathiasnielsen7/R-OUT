// Finder de bedste fotos langs ruten til startskærmens panorering.
// Kun billeder, som Wikimedia Commons' egne bedømmere har kåret som
// "Featured picture", "Quality image" eller "Valued image" – altså ikke tilfældige snapshots.
// Kører i GitHub Actions (der er adgang til Commons) og skriver pkg/<rute>/hero/.
import fs from 'node:fs';
import vm from 'node:vm';

const ROUTE = process.env.ROUTE || 'west-highland-way';
const MAX_OFF_M = Number(process.env.MAX_OFF_M || 10000); // højst så langt fra ruten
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
    await new Promise((r) => setTimeout(r, 3000 * (t + 1)));
  }
  throw new Error('Commons svarer ikke: ' + u);
}

// 1) søg direkte efter kårede billeder nær ruten (Commons-søgning: incategory + nearcoord)
const KINDS = [['Featured_pictures_on_Wikimedia_Commons', 3], ['Quality_images', 2], ['Valued_images_sorted_by_promotion_date', 1]];
const rankOf = new Map();
const R_KM = Math.round(MAX_OFF_M / 1000);
for (let km = 0; km <= total / 1000 + 1; km += 4) {
  const i = cum.findIndex((c) => c >= km * 1000); const p = line[i < 0 ? line.length - 1 : i];
  for (const [cat, rank] of KINDS) {
    let off = 0;
    for (let page = 0; page < 4; page++) {
      let j; try { j = await api({ action: 'query', list: 'search', srnamespace: '6', srlimit: '50', sroffset: String(off), srsearch: `incategory:${cat} nearcoord:${R_KM}km,${p[0].toFixed(4)},${p[1].toFixed(4)}` }); } catch (e) { console.log('\n', e.message); break; }
      for (const r of j.query?.search || []) rankOf.set(r.pageid, Math.max(rankOf.get(r.pageid) || 0, rank));
      if (!j.continue) break; off = j.continue.sroffset;
    }
  }
  process.stdout.write(`\rsøgning km ${km}: ${rankOf.size} kårede`);
}
console.log();

// 1b) hovedbilleder (P18) fra Wikidata for steder, søer og bjerge nær ruten – udvalgt af redaktører som det bedste billede af stedet
const titles = new Set(), itemCo = new Map();
for (let km = 0; km <= total / 1000 + 1; km += 6) {
  const i = cum.findIndex((c) => c >= km * 1000); const p = line[i < 0 ? line.length - 1 : i];
  const q = `SELECT ?img ?c WHERE { SERVICE wikibase:around { ?item wdt:P625 ?c. bd:serviceParam wikibase:center "Point(${p[1]} ${p[0]})"^^geo:wktLiteral. bd:serviceParam wikibase:radius "7". } ?item wdt:P18 ?img. }`;
  try {
    const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
    const j = await r.json();
    for (const b of j.results.bindings) {
      const t = 'File:' + decodeURIComponent(b.img.value.split('/Special:FilePath/')[1]).replace(/_/g, ' ');
      titles.add(t); const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.c.value); if (m) itemCo.set(t, { lat: +m[2], lon: +m[1] });
    }
  } catch (e) { console.log('wikidata fejl', e.message); }
  process.stdout.write(`\rwikidata km ${km}: ${titles.size} hovedbilleder`);
}
console.log();
const tl = [...titles];
for (let i = 0; i < tl.length; i += 50) {
  const j = await api({ action: 'query', titles: tl.slice(i, i + 50).join('|') });
  for (const p of j.query?.pages || []) if (p.pageid && !rankOf.has(p.pageid)) rankOf.set(p.pageid, 0.5);
}

// 1c) landskabsfotos i meget høj opløsning nær ruten (gennemses i hånden bagefter)
const LAND = R.heroWords || 'loch|glen|ben|view|falls|waterfall|river|mountain|moor|rannoch|buachaille|staircase|nevis|conic|lomond|valley|landscape|sunset|sunrise|panorama';
for (let km = 0; km <= total / 1000 + 1; km += 5) {
  const i = cum.findIndex((c) => c >= km * 1000); const p = line[i < 0 ? line.length - 1 : i];
  try {
    const j = await api({ action: 'query', list: 'search', srnamespace: '6', srlimit: '20', srsearch: `nearcoord:3km,${p[0].toFixed(4)},${p[1].toFixed(4)} filew:>3000 filetype:bitmap intitle:/${LAND}/i` });
    for (const r of j.query?.search || []) if (!rankOf.has(r.pageid)) rankOf.set(r.pageid, 0.2);
  } catch (e) {}
  process.stdout.write(`\rlandskab km ${km}: ${rankOf.size}`);
}
console.log();

// 2) hent detaljer for dem
const good = [];
const list = [...rankOf.keys()];
for (let i = 0; i < list.length; i += 50) {
  const j = await api({ action: 'query', pageids: list.slice(i, i + 50).join('|'), prop: 'coordinates|imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1920', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ObjectName|DateTimeOriginal|ImageDescription' });
  for (const p of j.query?.pages || []) {
    const ii = p.imageinfo?.[0], co = p.coordinates?.[0] || itemCo.get(p.title); if (!ii || !co) continue;
    if (!/jpeg/.test(ii.mime) || ii.width < 1600 || ii.width / ii.height < 1.2) continue; // kun liggende fotos i høj opløsning
    const [km, off] = nearest([co.lat, co.lon]); if (off > (rankOf.get(p.pageid) >= 1 ? MAX_OFF_M : 4000)) continue;
    const md = ii.extmetadata || {}, strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    good.push({ title: p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''), rank: rankOf.get(p.pageid),
      km: +km.toFixed(2), off: Math.round(off), w: ii.width, h: ii.height, thumb: ii.thumburl, page: ii.descriptionurl,
      author: strip(md.Artist?.value), license: strip(md.LicenseShortName?.value), licenseUrl: md.LicenseUrl?.value || '',
      desc: strip(md.ImageDescription?.value).slice(0, 200), date: strip(md.DateTimeOriginal?.value).slice(0, 10), lat: co.lat, lon: co.lon });
  }
}
console.log(`${good.length} liggende fotos i høj opløsning (kårede + hovedbilleder)`);
good.sort((a, b) => a.km - b.km);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/candidates.json`, JSON.stringify(good, null, 1));

// små udgaver af alle kandidater til gennemsyn (lægges i en midlertidig mappe, som ikke publiceres)
if (process.env.SHEET) {
  fs.rmSync(`${OUT}/_sheet`, { recursive: true, force: true }); fs.mkdirSync(`${OUT}/_sheet`, { recursive: true });
  for (const [i, g] of good.entries()) {
    const u = g.thumb.replace(/\/(\d+)px-/, '/250px-');
    for (let t = 0; t < 4; t++) {
      try { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (r.ok) { fs.writeFileSync(`${OUT}/_sheet/${String(i).padStart(3, '0')}.jpg`, Buffer.from(await r.arrayBuffer())); break; } } catch (e) {}
      await new Promise((r) => setTimeout(r, 2000 * (t + 1)));
    }
    await new Promise((r) => setTimeout(r, 250));
  }
}
// 3) vælg spredt langs ruten: del ruten i lige store stykker og tag det bedste i hvert
const manual = fs.existsSync(`${OUT}/pick.json`) ? JSON.parse(fs.readFileSync(`${OUT}/pick.json`, 'utf8')) : null; // håndplukket liste af titler
let picks;
if (manual) picks = manual.map((t) => good.find((g) => g.title === t)).filter(Boolean);
else {
  picks = [];
  const n = PICKS, seg = total / 1000 / n;
  for (let s = 0; s < n; s++) {
    const inSeg = good.filter((g) => g.rank >= 1 && g.km >= s * seg && g.km < (s + 1) * seg);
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
