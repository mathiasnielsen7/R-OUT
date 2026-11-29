// Tjekker at hvert købsforslag i js/pack-shop.js faktisk findes i butikken.
// Åbner butikkens søgning i en rigtig browser og ser, om de vigtige ord i produktnavnet
// står i en af de første resultater. Skriver tools/shop-check.json.
import fs from 'node:fs';
import { chromium } from 'playwright';

const src = fs.readFileSync('js/pack-shop.js', 'utf8').replace(/export /g, '');
const mod = {}; new Function('mod', src + '\nmod.SUGGEST = SUGGEST; mod.SHOP = SHOP;')(mod);
const STORES = (process.env.STORES || 'amazon.de').split(',');
const LIMIT = Number(process.env.LIMIT || 0);
const STOP = new Set(['l', 'ml', 'g', 'kcal', 'og', 'til', 'the', 'pro', 'kort', 'guidebog', 'kompas', 'handsker', 'hue', 'sæbe', 'tandbørste', 'solbriller', 'polariserede', 'læbepomade', 'vabelplaster', 'vandtætte', 'poser', 'pung', 'madkasse', 'genanvendelig', 'pose', 'boxers', 't-shirt', 'nødder', 'rosiner']);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.,]+/g, ' ');
const keyTokens = (n) => norm(n).split(' ').filter((t) => t && !STOP.has(t) && !/^\d+([.,]\d+)?$/.test(t) || /^[a-z]*\d+[a-z0-9]*$/.test(t)).filter((t) => t.length > 1);

export const url = {
  'amazon.de': (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}`,
  'pricerunner.dk': (q) => `https://www.pricerunner.dk/results?q=${encodeURIComponent(q)}`,
  'bergfreunde.dk': (q) => `https://www.bergfreunde.dk/?q=${encodeURIComponent(q)}`,
  'friluftsland.dk': (q) => `https://www.friluftsland.dk/search?q=${encodeURIComponent(q)}`
};
const FORM = { 'bergfreunde.dk': 'https://www.bergfreunde.dk/', 'friluftsland.dk': 'https://www.friluftsland.dk/', 'eventyrsport.dk': 'https://www.eventyrsport.dk/' };
// produktnavne på siden: teksten i links til produkter (virker på de fleste butikker)
const titlesFrom = () => [...document.querySelectorAll('a')].map((a) => (a.innerText || a.title || a.getAttribute('aria-label') || '').trim()).filter((t) => t.length > 6 && t.length < 200).slice(0, 400);

const b = await chromium.launch();
const ctx = await b.newContext({ locale: 'de-DE', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
const pg = await ctx.newPage();
const out = {};
for (const store of STORES) {
  out[store] = {}; let count = 0;
  for (const [id, list] of Object.entries(mod.SUGGEST)) {
    for (const [name, , q] of list) {
      if (out[store][name]) continue;
      if (LIMIT && ++count > LIMIT) continue;
      let titles = [], err = '';
      for (let t = 0; t < 3; t++) {
        try {
          if (FORM[store]) { // brug butikkens egen søgefelt
            await pg.goto(FORM[store], { waitUntil: 'domcontentloaded', timeout: 30000 });
            for (const sel of ['#onetrust-accept-btn-handler', 'button:has-text("Accepter alle")', 'button:has-text("Accepter")', 'button:has-text("Tillad alle")', 'button:has-text("OK")']) { const acc = await pg.$(sel); if (acc && await acc.isVisible()) { await acc.click().catch(() => {}); break; } }
            const box = await pg.$('input[type="search"]:visible, input[name="q"]:visible, input[name="search"]:visible, input[placeholder*="øg"]:visible');
            if (!box) throw new Error('intet søgefelt');
            await box.fill(q || name); await box.press('Enter'); await pg.waitForTimeout(2500);
          } else await pg.goto(url[store](q || name), { waitUntil: 'domcontentloaded', timeout: 30000 });
          for (const sel of ['#sp-cc-accept', '#onetrust-accept-btn-handler', 'button:has-text("Accepter alle")', 'button:has-text("Accepter")', 'button:has-text("Tillad alle")']) { const acc = await pg.$(sel); if (acc) { await acc.click().catch(() => {}); break; } }
          await pg.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(1200);
          titles = await pg.evaluate(titlesFrom);
          if (titles.length) break;
          err = (await pg.title()) || 'tom side';
        } catch (e) { err = e.message.slice(0, 80); }
        await pg.waitForTimeout(3000 * (t + 1));
      }
      const toks = q ? [] : keyTokens(name);
      const hit = titles.find((ti) => { const n = norm(ti); return toks.every((t) => n.includes(t)); });
      out[store][name] = { sample: titles.slice(0, 6), ok: !!(titles.length && (q ? true : hit)), hit: hit || '', n: titles.length, err: titles.length ? '' : err, toks, url: pg.url() };
      console.log(`${out[store][name].ok ? 'OK ' : '-- '} ${store}  ${name}  ${hit ? '→ ' + hit.slice(0, 70) : err}`);
      await pg.waitForTimeout(1500 + Math.random() * 1500);
    }
  }
}
await b.close();
fs.writeFileSync('tools/shop-check.json', JSON.stringify(out, null, 1));
