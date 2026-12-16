// GPU-Render auf Windows (Edge/Brave mit D3D11):  node render_pc.mjs frames 0-17999
// Setzt nach einem Abbruch fort (vorhandene Frames werden uebersprungen).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, outdir = 'frames', spec = '0-0'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const [a, b] = spec.split('-').map(Number);
const root = path.resolve('web');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const BRAVE = [process.env['ProgramFiles'] + '\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', process.env['LOCALAPPDATA'] + '\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'];
let br = null;
try { br = await chromium.launch({ channel: 'msedge', args: ARGS }); console.log('Browser: Microsoft Edge'); } catch (e) { console.log('Edge nicht verfuegbar, versuche Brave...'); }
for (const p of BRAVE) { if (br) break; if (fs.existsSync(p)) { try { br = await chromium.launch({ executablePath: p, args: ARGS }); console.log('Browser: Brave'); } catch (e) {} } }
if (!br) br = await chromium.launch({ args: ARGS });
const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } });
pg.on('pageerror', e => console.log('FEHLER', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
if (await pg.evaluate(() => window.err)) { console.log('Seitenfehler:', await pg.evaluate(() => window.err)); process.exit(1); }
console.log('GPU:', await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unbekannt'; }));
const t0 = Date.now(); let n = 0;
for (let f = a; f <= b; f++) {
  const out = path.join(outdir, `f${String(f).padStart(5, '0')}.jpg`);
  if (fs.existsSync(out)) continue;
  const d = await pg.evaluate((f) => { window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, f);
  fs.writeFileSync(out + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(out + '.tmp', out); n++;
  if (n % 100 === 0) { const sp = (Date.now() - t0) / n / 1000; console.log(`Frame ${f}/${b}  ${sp.toFixed(2)} s/Frame  Rest ca. ${Math.round((b - f) * sp / 60)} min`); }
}
console.log(`fertig: ${n} Frames neu gerendert`); await br.close(); srv.close();
