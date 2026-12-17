// Design-Blatt der Besetzung: jede Figur in mehreren Ausdrücken + Name, Geschlecht/Alter, Stimme.
// usage: node tools/castsheet.mjs projects/<slug> [out.jpg]     (Standard: projects/<slug>/castsheet.jpg)
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, proj, outArg] = process.argv;
const S = JSON.parse(fs.readFileSync(path.join(proj, 'scene.json'), 'utf8'));
const out = outArg || path.join(proj, 'castsheet.jpg');
const cast = S.cast || {};
for (const c of Object.values(cast)) if (S.style && !c.skin) c.skin = S.style;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'castsheet-'));
fs.writeFileSync(path.join(dir, 'toon.js'), ['engine/web/toonbase.js', 'engine/characters/rick.js', 'engine/characters/rick_ext.js']
  .map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n'));
fs.copyFileSync(path.join(ROOT, 'tools/fonts/LilitaOne.ttf'), path.join(dir, 'font.ttf'));
const POSES = [
  { expr: 'neutral', label: 'neutral' }, { expr: 'grin', label: 'grinst', R: 'thumb' },
  { expr: 'angry', label: 'wütend', L: 'hip', R: 'point' }, { expr: 'shock', label: 'Schock', L: 'up', R: 'up' },
  { expr: 'smirk', label: 'spricht', talk: 1, R: 'wave' },
];
const W = 1920, rowH = 600, H = 120 + rowH * Object.keys(cast).length;
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><canvas id="c" width="${W}" height="${H}"></canvas>
<script type="module">
import { rick } from './toon.js';
const CAST = ${JSON.stringify(cast)}, POSES = ${JSON.stringify(POSES)}, TITLE = ${JSON.stringify(S.title || '')};
const f = new FontFace('Lilita', 'url(font.ttf)'); await f.load(); document.fonts.add(f);
const g = document.getElementById('c').getContext('2d');
g.fillStyle = '#efe9df'; g.fillRect(0, 0, ${W}, ${H});
g.fillStyle = '#2b2430'; g.font = '44px Lilita'; g.fillText('Besetzung – ' + TITLE, 40, 76);
const AGE = { kind: 'Kind', jung: 'jung', mittel: 'mittel', alt: 'alt' };
Object.entries(CAST).forEach(([id, c], r) => {
  const y0 = 120 + r * ${rowH};
  g.fillStyle = r % 2 ? '#e6dfd3' : '#f6f2ea'; g.fillRect(0, y0, ${W}, ${rowH});
  g.fillStyle = '#2b2430'; g.font = '46px Lilita'; g.fillText(c.name || id, 30, y0 + 70);
  g.font = '28px Lilita'; g.fillStyle = '#5d5560';
  g.fillText((c.gender === 'w' ? 'weiblich' : 'männlich') + ', ' + (AGE[c.age] || '?'), 30, y0 + 112);
  if (c.voice) { g.fillText('Stimme:', 30, y0 + 160); g.font = '24px Lilita'; const n = c.voice.name; g.fillText(n.length > 30 ? n.slice(0, 30) + '…' : n, 30, y0 + 194); }
  g.font = '24px Lilita'; g.fillStyle = '#8a8290'; g.fillText('id: ' + id, 30, y0 + ${rowH} - 24);
  POSES.forEach((p, i) => {
    const x = 470 + i * 290, s = 0.66 * (c.size || 1);
    g.save(); g.translate(x, y0 + ${rowH} - 40); g.scale(s, s);
    rick(g, c, { expr: p.expr, L: p.L || 'hang', R: p.R || 'hang', talk: p.talk, look: 0 }); g.restore();
    g.fillStyle = '#8a8290'; g.font = '22px Lilita'; g.textAlign = 'center'; g.fillText(p.label, x, y0 + 34); g.textAlign = 'left';
  });
});
window.ready = true;
</script></body></html>`);
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(dir, q.url.split('?')[0]); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready, null, { timeout: 60000 });
await pg.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 90 });
console.log('geschrieben:', out); await b.close(); srv.close();
