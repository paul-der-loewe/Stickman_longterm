// Rendert Frames eines Projekts im Browser (Cloud: SwiftShader, nur fuer Standbilder/Vorschau; PC: GPU via render_pc.mjs).
// usage: node tools/render.mjs <project-dir> <outdir> <frames: "a-b", "a-b:step" oder "1,2,3" oder "mid" (Mitte jedes Shots)> [scale]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const [,, proj, outdir, spec = 'mid', scale = '1'] = process.argv;
const root = path.resolve(proj, 'web'); fs.mkdirSync(outdir, { recursive: true });
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
pg.on('console', m => { if (/ERR|rror/.test(m.text())) console.log('PAGE', m.text()); }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
if (await pg.evaluate(() => window.err)) { console.log('page error:', await pg.evaluate(() => window.err)); process.exit(1); }
let frames = [];
if (spec === 'mid') frames = (await pg.evaluate(() => window.SHOTS)).map(s => Math.round((s.a + s.b) / 2));
else for (const part of spec.split(',')) { const [rg, st = '1'] = part.split(':'); if (rg.includes('-')) { const [a, z] = rg.split('-').map(Number); for (let f = a; f <= z; f += +st) frames.push(f); } else frames.push(+rg); }
const t0 = Date.now();
for (const f of frames) {
  const out = path.join(outdir, `f${String(f).padStart(5, '0')}.jpg`);
  if (process.env.RESUME && fs.existsSync(out)) continue;
  const d = await pg.evaluate(([f, s]) => { window.renderFrame(f); const c = document.getElementById('c'); if (s === 1) return c.toDataURL('image/jpeg', 0.92);
    const o = document.createElement('canvas'); o.width = c.width * s; o.height = c.height * s; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.9); }, [f, +scale]);
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / Math.max(1, frames.length) / 1000).toFixed(2)} s/frame`);
await b.close(); srv.close();
