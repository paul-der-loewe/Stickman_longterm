
// ---------- story additions, same locked look (thick FC ink, soft shade, painted detail) ----------
OUTFIT.dress = (g, b, o) => {
  const c = o.top ?? "#8a4f7d"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  // white collar, buttons, belt, skirt pleats
  for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 6], [b.cx + s * 40, b.y0 - 6], [b.cx + s * 30, b.y0 + 26]]); fillLine(g, "#f6f1e6", 3); }
  for (const k of [50, 80]) ell(g, b.cx, b.y0 + k, 5, 5, "#f6f1e6", 2.5);
  g.fillStyle = mulc(c, 0.7); g.fillRect(b.x0 - 20, b.y0 + 108, b.w + 40, 14); line(g, [[b.x0 - 20, b.y0 + 108], [b.x1 + 20, b.y0 + 108]], 2.5); line(g, [[b.x0 - 20, b.y0 + 122], [b.x1 + 20, b.y0 + 122]], 2.5);
  for (let i = -2; i <= 2; i++) line(g, [[b.cx + i * 22, b.y0 + 130], [b.cx + i * 30, b.y1 + 10]], 2.2, mulc(c, 0.72));
};
HATS.flatcap = (g, cx, cy, o) => { const c = o.hatCol ?? "#6b5a48"; g.save(); g.translate(cx, cy - 12); g.rotate(-5 * D2R);
  const top = [[-84, -62], ...qc([-84, -62], [-92, -128], [10, -126]), ...qc([10, -126], [104, -120], [96, -62]), ...qc([96, -62], [10, -74], [-84, -62])];
  softShade(g, top, 0, -100, 95, c, mulc(c, 0.7)); clip(g, top, () => { for (let i = -5; i <= 5; i++) line(g, [[i * 18, -130], [i * 20, -60]], 1.6, mulc(c, 0.8)); });
  inkRing(g, top, 9, 0.3, Math.PI * 0.5, FC); ell(g, 6, -124, 8, 5, mulc(c, 0.85), 3.5);
  const vis = [...qc([-66, -66], [10, -78], [86, -66]), ...qc([86, -66], [20, -46], [-66, -66])]; softShade(g, vis, 0, -60, 70, mulc(c, 0.9), mulc(c, 0.62)); inkRing(g, vis, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
HATS.bowler = (g, cx, cy, o) => { const c = o.hatCol ?? "#2a2428"; g.save(); g.translate(cx, cy - 14); g.rotate(-4 * D2R);
  const dome = [[-74, -70], ...qc([-74, -70], [-80, -170], [0, -168]), ...qc([0, -168], [80, -170], [74, -70])];
  softShade(g, dome, 0, -120, 85, c, mulc(c, 0.6)); clip(g, dome, () => { g.fillStyle = "#4a2a2e"; g.fillRect(-90, -96, 180, 22); line(g, [[-30, -150], [-20, -110]], 6, mulc(c, 1.8)); }); inkRing(g, dome, 9, 0.3, Math.PI * 0.5, FC);
  const br = sup(0, -70, 112, 15, 2, 2); softShade(g, br, 0, -70, 110, mulc(c, 1.1), mulc(c, 0.7)); inkRing(g, br, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
HATS.gendarme = (g, cx, cy, o) => { const c = "#26304d"; g.save(); g.translate(cx, cy - 10);
  const top = [[-82, -62], [-90, -146], ...qc([-90, -146], [0, -158], [90, -146]), [82, -62]]; softShade(g, top, 0, -110, 95, c, mulc(c, 0.65));
  clip(g, top, () => { g.fillStyle = "#b52a32"; g.fillRect(-100, -150, 200, 16); g.fillStyle = "#e5c158"; g.fillRect(-100, -86, 200, 8); }); inkRing(g, top, 9, 0.3, Math.PI * 0.5, FC);
  ell(g, 0, -114, 11, 13, "#e5c158", 4);
  const vis = [...qc([-70, -64], [0, -72], [70, -64]), ...qc([70, -64], [0, -40], [-70, -64])]; softShade(g, vis, 0, -58, 70, "#141826", "#0b0d16"); inkRing(g, vis, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
OUTFIT.uniform = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: "#26304d", tie: "#141826", trim: "#e5c158" }); for (const k of [120, 150, 180]) ell(g, b.cx, b.y0 + k, 5, 5, "#e5c158", 2.5); P(g, [[b.cx + 30, b.y0 + 40], [b.cx + 52, b.y0 + 40], [b.cx + 52, b.y0 + 62], [b.cx + 41, b.y0 + 70], [b.cx + 30, b.y0 + 62]]); fillLine(g, "#e5c158", 2.5); };
OUTFIT.apron = (g, b, o) => { OUTFIT.tee(g, b, o); P(g, [[b.cx - 46, b.y0 + 40], [b.cx + 46, b.y0 + 40], [b.cx + 56, b.y1 + 20], [b.cx - 56, b.y1 + 20]]); fillLine(g, "#f1ece0", 3); line(g, [[b.cx - 46, b.y0 + 40], [b.cx - 40, b.y0 - 10]], 3); line(g, [[b.cx + 46, b.y0 + 40], [b.cx + 40, b.y0 - 10]], 3); P(g, [[b.cx - 22, b.y0 + 110], [b.cx + 22, b.y0 + 110], [b.cx + 22, b.y0 + 140], [b.cx - 22, b.y0 + 140]]); fillLine(g, "#e6dfd0", 2.5); };
PROPS.envelope = (g, x, y) => { P(g, [[x - 34, y - 22], [x + 34, y - 22], [x + 34, y + 22], [x - 34, y + 22]]); fillLine(g, "#efe3c4", 4, FC); line(g, [[x - 34, y - 22], [x, y + 4], [x + 34, y - 22]], 3.5, FC); ell(g, x, y + 4, 7, 7, "#b52a32", 2.5); P(g, [[x - 20, y - 30], [x + 18, y - 30], [x + 18, y - 22], [x - 20, y - 22]]); fillLine(g, "#7fae5a", 2.5, FC); };
PROPS.bill = (g, x, y) => { P(g, [[x - 26, y - 30], [x + 26, y - 30], [x + 30, y + 190], [x - 22, y + 196]]); fillLine(g, "#fbf6e8", 4, FC); for (let i = 0; i < 12; i++) line(g, [[x - 16, y - 14 + i * 16], [x + 16 + (i % 3) * 3, y - 14 + i * 16]], 3, "#8a8a9a"); g.fillStyle = "#c0392b"; g.font = "bold 30px sans-serif"; g.fillText("$$$", x - 22, y + 184); ell(g, x, y - 32, 30, 8, "#e8dfc8", 3.5); };
PROPS.cash = (g, x, y) => { for (let i = 0; i < 3; i++) { P(g, [[x - 34, y - 14 + i * 7], [x + 34, y - 18 + i * 7], [x + 36, y + 10 + i * 7], [x - 32, y + 14 + i * 7]]); fillLine(g, "#8fbf6a", 3.5, FC); } ell(g, x, y + 4, 9, 9, "#5f8a3c", 2.5); };
PROPS.cigar = (g, x, y) => { line(g, [[x, y], [x + 34, y + 6]], 11, FC); line(g, [[x, y], [x + 34, y + 6]], 6.5, "#7a4a2a"); ell(g, x + 36, y + 6, 5, 5, "#ff8a3d", 0); };
// Zollstock (gelber Klappmeterstab, halb aufgeklappt)
PROPS.zollstock = (g, x, y) => { const seg = [[x, y], [x + 8, y - 46], [x + 40, y - 70], [x + 82, y - 66]];
  for (let i = 0; i < seg.length - 1; i++) { line(g, [seg[i], seg[i + 1]], 15, FC); line(g, [seg[i], seg[i + 1]], 10, "#f2c230");
    for (let k = 1; k < 4; k++) { const t = k / 4, px = seg[i][0] + (seg[i + 1][0] - seg[i][0]) * t, py = seg[i][1] + (seg[i + 1][1] - seg[i][1]) * t; ell(g, px, py, 1.8, 1.8, FC, 0); } }
  for (const p of seg.slice(1, -1)) ell(g, p[0], p[1], 5, 5, "#b6bec7", 2); };
// Schaufel
PROPS.shovel = (g, x, y) => { line(g, [[x, y + 120], [x, y - 110]], 11, FC); line(g, [[x, y + 120], [x, y - 110]], 6, "#a8743f"); line(g, [[x - 14, y - 110], [x + 14, y - 110]], 8, FC);
  P(g, [[x - 22, y + 118], [x + 22, y + 118], [x + 20, y + 170], [x, y + 186], [x - 20, y + 170]]); fillLine(g, "#9aa3ad", 4, FC); };
// ---------- Requisiten und Kleidung für die Logik der Geschichte (Stirnlampe, Lehm, Spitzhacke, Schlafanzug ...) ----------
// Stirnlampe: Gummiband über die Stirn, Lampe mit Lichtschein (wird ÜBER Mütze/Haare gezeichnet: o.headlamp)
HATS.headlamp = (g, cx, cy, o) => { const y = cy - 52;
  line(g, qc([cx - 104, y + 14], [cx, y - 12], [cx + 104, y + 14]), 16, FC); line(g, qc([cx - 104, y + 14], [cx, y - 12], [cx + 104, y + 14]), 9, "#2d2f3a");
  const gl = g.createRadialGradient(cx, y - 4, 4, cx, y - 4, 70); gl.addColorStop(0, "rgba(255,248,190,0.85)"); gl.addColorStop(1, "rgba(255,248,190,0)"); g.fillStyle = gl; g.fillRect(cx - 70, y - 74, 140, 140);
  P(g, sup(cx, y - 4, 24, 19, 2.2, 2.2)); fillLine(g, "#f2c230", 4.5, FC); ell(g, cx, y - 3, 12, 11, "#fff8c8", 3.5); };
// Lehm-Flecken auf der Kleidung (o.mud)
const MUD = (g, b) => { g.fillStyle = "rgba(118,82,48,0.78)";
  for (const [dx, dy, rx, ry] of [[-30, 40, 22, 14], [26, 90, 26, 16], [-12, 150, 30, 18], [34, 180, 16, 11], [-40, 110, 12, 9], [8, 20, 10, 8]]) {
    g.beginPath(); g.ellipse(b.cx + dx, b.y0 + dy * b.h / 225, rx, ry, dx * 0.02, 0, 7); g.fill(); } };
// Schlafanzug: hellblau mit Sternen und Knopfleiste
OUTFIT.pajama = (g, b, o) => { const c = o.pjCol ?? "#9cc8f0"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  for (let i = 0; i < 9; i++) { const x = b.x0 + 10 + ((i * 37) % (b.w - 10)), y = b.y0 + 18 + ((i * 53) % (b.h - 20)); g.fillStyle = "#fff6c8"; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 4 : 10; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.fill(); }
  line(g, [[b.cx, b.y0], [b.cx, b.y1]], 3, mulc(c, 0.7)); for (const k of [0.25, 0.5, 0.75]) ell(g, b.cx + 8, b.y0 + b.h * k, 5, 5, "#ffffff", 2);
  for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 4], [b.cx + s * 42, b.y0 - 6], [b.cx + s * 32, b.y0 + 30]]); fillLine(g, mulc(c, 1.12), 3); } };
// Spitzhacke (über der Schulter: R=holdUp/pickaxe)
PROPS.pickaxe = (g, x, y) => { line(g, [[x, y + 60], [x, y - 150]], 12, FC); line(g, [[x, y + 60], [x, y - 150]], 7, "#a8743f");
  const hd = [...qc([x - 82, y - 128], [x, y - 176], [x + 82, y - 128]), [x + 78, y - 120], ...qc([x + 72, y - 132], [x, y - 156], [x - 72, y - 132]), [x - 78, y - 120]];
  P(g, hd); fillLine(g, "#9aa3ad", 4.5, FC); };
// Taschenlampe mit Lichtkegel
PROPS.flashlight = (g, x, y) => { const gl = g.createLinearGradient(x, y, x + 160, y - 40); gl.addColorStop(0, "rgba(255,246,190,0.75)"); gl.addColorStop(1, "rgba(255,246,190,0)");
  g.fillStyle = gl; g.beginPath(); g.moveTo(x + 22, y - 12); g.lineTo(x + 180, y - 80); g.lineTo(x + 190, y + 20); g.closePath(); g.fill();
  P(g, [[x - 26, y - 8], [x + 14, y - 12], [x + 24, y - 20], [x + 26, y + 10], [x + 14, y + 4], [x - 26, y + 8]]); fillLine(g, "#3d6fb8", 4, FC); ell(g, x + 25, y - 5, 4, 13, "#fff8c8", 3); };
// Stethoskop
PROPS.stethoscope = (g, x, y) => { line(g, qc([x - 18, y - 70], [x - 40, y - 10], [x, y + 10]), 6, "#3a3f4a"); line(g, qc([x + 18, y - 70], [x + 40, y - 10], [x, y + 10]), 6, "#3a3f4a");
  line(g, qc([x, y + 10], [x + 6, y + 40], [x + 30, y + 50]), 6, "#3a3f4a"); ell(g, x + 36, y + 52, 15, 15, "#b6bec7", 4); ell(g, x + 36, y + 52, 7, 7, "#dfe5ea", 2); };
// Bodenradar (Gerät mit Bildschirm und Griff)
PROPS.radar = (g, x, y) => { line(g, [[x, y], [x + 30, y + 150]], 11, FC); line(g, [[x, y], [x + 30, y + 150]], 6, "#2d2f3a");
  P(g, [[x - 10, y + 140], [x + 80, y + 140], [x + 84, y + 196], [x - 14, y + 196]]); fillLine(g, "#f2c230", 4, FC);
  P(g, [[x - 22, y - 20], [x + 26, y - 20], [x + 26, y + 16], [x - 22, y + 16]]); fillLine(g, "#22232b", 3.5, FC); P(g, [[x - 16, y - 14], [x + 20, y - 14], [x + 20, y + 10], [x - 16, y + 10]]); fillLine(g, "#4dff88", 0);
  for (const wx of [0, 70]) ell(g, x + wx, y + 200, 12, 12, "#22232b", 3); };
// Döner im Fladenbrot
PROPS.doener = (g, x, y) => { P(g, [[x - 26, y + 30], [x - 34, y - 30], [x + 34, y - 30], [x + 26, y + 30]]); fillLine(g, "#e8c17a", 4, FC);
  for (const [dx, c] of [[-16, "#4f9a4a"], [0, "#9a5a2e"], [14, "#e2453c"]]) ell(g, x + dx, y - 30, 11, 9, c, 2.5); line(g, [[x - 30, y], [x + 30, y]], 2.5, "#c99a50"); };
// Eintrittskarte
PROPS.ticket = (g, x, y) => { P(g, [[x - 30, y - 18], [x + 30, y - 18], [x + 30, y + 18], [x - 30, y + 18]]); fillLine(g, "#ffd23a", 4, FC);
  line(g, [[x + 12, y - 16], [x + 12, y + 16]], 2.5, "#8e1f4a"); g.fillStyle = "#8e1f4a"; g.font = "bold 15px sans-serif"; g.fillText("KINO", x - 25, y + 6); };
// Bauhelm in der Hand
PROPS.helmet = (g, x, y) => { const d = [[x - 46, y], ...qc([x - 46, y], [x - 46, y - 58], [x, y - 58]), ...qc([x, y - 58], [x + 46, y - 58], [x + 46, y])];
  P(g, d); fillLine(g, "#f5c02e", 4.5, FC); P(g, [[x - 58, y], [x + 58, y], [x + 54, y + 10], [x - 54, y + 10]]); fillLine(g, "#e0ab1c", 4, FC); };
