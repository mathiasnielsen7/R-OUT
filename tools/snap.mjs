// Tager skærmbilleder af appen i en hovedløs Chromium (390 px, som en telefon) til visuel kontrol.
// SNAPS: JSON-liste af { route, tab?, click?: [selector...], wait?: ms, name }
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
const ROOT = process.cwd(), PORT = 8766, OUT = 'snaps';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  try { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const f = path.join(ROOT, p === '/' ? 'index.html' : p);
    const data = await fs.readFile(f); res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(data);
  } catch (e) { res.writeHead(404); res.end(); }
}).listen(PORT);
await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const snaps = JSON.parse(process.env.SNAPS || '[]');
for (const s of snaps) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log(`[${s.name}] FEJL`, e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')));
  page.on('response', (r) => { if (/routes\/|app\.js|index\.html/.test(r.url())) console.log(`[${s.name}] svar`, r.status(), r.url().replace(/^.*8766/, ''), r.fromServiceWorker() ? 'SW' : 'net'); });
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|net::|CORS/.test(m.text())) console.log(`[${s.name}]`, m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${PORT}/index.html?route=${s.route}${s.home ? '' : '&nohome=1'}`);
  await page.waitForTimeout(s.home ? 6000 : 1500);
  if (!s.home) await page.evaluate(() => window.RHOME && window.RHOME.close());
  await page.waitForTimeout(s.wait || 12000);
  for (const c of s.click || []) { try { if (c.startsWith('js:')) await page.evaluate(c.slice(3)); else await page.click(c, { timeout: 5000 }); await page.waitForTimeout(2500); } catch (e) { console.log(`[${s.name}] klik ${c}:`, e.message.split('\n')[0]); } }
  await page.screenshot({ path: `${OUT}/${s.name}.png`, fullPage: !!s.full });
  if (s.text) console.log(`[${s.name}] TEKST:`, (await page.evaluate((sel) => document.querySelector(sel)?.innerText || '', s.text)).slice(0, 3000));
  await page.close();
}
await browser.close(); server.close();
