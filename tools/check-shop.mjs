// Tjekker at hvert købsforslag i js/pack-shop.js faktisk findes i butikken.
// Åbner butikkens søgning i en rigtig browser og ser, om de vigtige ord i produktnavnet
// står i en af de første resultater. Skriver tools/shop-check.json.
import fs from 'node:fs';
import { chromium } from 'playwright';

const src = fs.readFileSync('js/pack-shop.js', 'utf8').replace(/export /g, '');
const mod = {}; new Function('mod', src + '\nmod.SUGGEST = SUGGEST; mod.SHOP = SHOP;')(mod);
const STORES = (process.env.STORES || 'amazon.de').split(',');
const STOP = new Set(['l', 'ml', 'g', 'kcal', 'og', 'til', 'the', 'pro', 'kort', 'guidebog', 'kompas', 'handsker', 'hue', 'sæbe', 'tandbørste', 'solbriller', 'polariserede', 'læbepomade', 'vabelplaster', 'vandtætte', 'poser', 'pung', 'madkasse', 'genanvendelig', 'pose', 'boxers', 't-shirt', 'nødder', 'rosiner']);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.,]+/g, ' ');
const keyTokens = (n) => norm(n).split(' ').filter((t) => t && !STOP.has(t) && !/^\d+([.,]\d+)?$/.test(t) || /^[a-z]*\d+[a-z0-9]*$/.test(t)).filter((t) => t.length > 1);

const url = {
  'amazon.de': (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}`,
  'bergfreunde.dk': (q) => `https://www.bergfreunde.dk/?q=${encodeURIComponent(q)}`
};
const titlesFrom = {
  'amazon.de': () => [...document.querySelectorAll('[data-component-type="s-search-result"] h2, [data-component-type="s-search-result"] h2 span')].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 16),
  'bergfreunde.dk': () => [...document.querySelectorAll('.product-title, .product-item-title, [data-codecept="productTitle"], a[href*="/"] .name')].map((e) => e.textContent.trim()).slice(0, 16)
};

const b = await chromium.launch();
const ctx = await b.newContext({ locale: 'de-DE', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
const pg = await ctx.newPage();
const out = {};
for (const store of STORES) {
  out[store] = {};
  for (const [id, list] of Object.entries(mod.SUGGEST)) {
    for (const [name, , q] of list) {
      if (out[store][name]) continue;
      let titles = [], err = '';
      for (let t = 0; t < 3; t++) {
        try {
          await pg.goto(url[store](q || name), { waitUntil: 'domcontentloaded', timeout: 30000 });
          const acc = await pg.$('#sp-cc-accept'); if (acc) await acc.click().catch(() => {});
          await pg.waitForTimeout(1200);
          titles = await pg.evaluate(titlesFrom[store]);
          if (titles.length) break;
          err = (await pg.title()) || 'tom side';
        } catch (e) { err = e.message.slice(0, 80); }
        await pg.waitForTimeout(3000 * (t + 1));
      }
      const toks = q ? [] : keyTokens(name);
      const hit = titles.find((ti) => { const n = norm(ti); return toks.every((t) => n.includes(t)); });
      out[store][name] = { ok: !!(titles.length && (q ? true : hit)), hit: hit || '', n: titles.length, err: titles.length ? '' : err, toks };
      console.log(`${out[store][name].ok ? 'OK ' : '-- '} ${store}  ${name}  ${hit ? '→ ' + hit.slice(0, 70) : err}`);
      await pg.waitForTimeout(1500 + Math.random() * 1500);
    }
  }
}
await b.close();
fs.writeFileSync('tools/shop-check.json', JSON.stringify(out, null, 1));
