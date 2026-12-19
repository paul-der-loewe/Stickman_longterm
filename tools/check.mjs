// Prüft alle Shots eines Projekts ohne zu rendern: node tools/check.mjs projects/<slug>
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const [,, proj, from = '0', to = '99999'] = process.argv;
const root = path.resolve(proj, 'web');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 640, height: 360 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
const res = await pg.evaluate(([a, z]) => window.checkShots(a, z), [+from, +to]);
console.log(res.join('\n')); console.log(`${res.length} Shots mit Hinweisen`);
const mv = await pg.evaluate(() => window.moved); console.log(`${mv.length} Figuren automatisch aus Gegenständen gerückt`);
const wl = await pg.evaluate(() => window.checkWalls()); console.log(wl.join('\n')); console.log(`${wl.length} Gegenstände in Wänden`);
await b.close(); srv.close();
