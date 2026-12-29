// Bygger R-OUT's korridorkort og faste data én gang og lægger dem i pkg/<rute>/.
// Kører appen selv i en hovedløs Chromium (samme kode som på telefonen), så resultatet er identisk.
// Bruges af .github/workflows/build-corridor.yml. Lokalt: npm i playwright && node tools/export-corridor.mjs
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const [ROUTE, PART] = (process.env.ROUTE || 'west-highland-way').split(':'); // fx "oehavsstien:vectors" bygger kun skov, vand, stier og huse
const OUT = path.join(ROOT, 'pkg', ROUTE);
const PORT = 8765;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp' };

const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!f.startsWith(ROOT)) throw new Error('forbidden');
    const data = await fs.readFile(f);
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  } catch (e) { res.writeHead(404); res.end(); }
}).listen(PORT);

if (!PART) await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
let files = 0, bytes = 0;
page.on('console', (m) => { const t = m.text(); if (/progress|Overpass|fejl|error/i.test(t)) console.log('[app]', t); });
page.on('pageerror', (e) => console.log('[app-fejl]', e.message));
await page.exposeFunction('__rexport', async (rel, data, b64) => {
  const f = path.join(OUT, rel);
  await fs.mkdir(path.dirname(f), { recursive: true });
  const buf = b64 ? Buffer.from(data, 'base64') : Buffer.from(data, 'utf8');
  await fs.writeFile(f, buf);
  files++; bytes += buf.length;
});
await page.goto(`http://localhost:${PORT}/index.html?export=1&route=${ROUTE}${PART ? `&part=${PART}` : ''}`);
const t0 = Date.now();
const timer = setInterval(() => console.log(`… ${Math.round((Date.now() - t0) / 60000)} min, ${files} filer, ${(bytes / 1e6).toFixed(1)} MB`), 60000);
await page.waitForFunction(() => window.__exportDone, null, { timeout: 80 * 60 * 1000, polling: 3000 });
clearInterval(timer);
const res = await page.evaluate(() => window.__exportDone);
console.log('Resultat:', JSON.stringify(res), `${files} filer, ${(bytes / 1e6).toFixed(1)} MB`);
await browser.close();
server.close();
if (!res.ok || !res.tiles) process.exit(1);
