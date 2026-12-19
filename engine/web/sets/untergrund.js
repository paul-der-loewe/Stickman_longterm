// Set "untergrund": die Stadt unter der Lindenstraße, als lange Kette von Räumen entlang x (Kamera von +z).
//   keller (x -13)  Kellerraum von Nr. 17: Treppe, Kartoffelregal, Heizkessel, Loch in der Lehmwand
//   tunnel (x -7)   Erdtunnel mit Stützbalken, Glühbirnen-Kette, Pumpe, Fahrrad-Dynamo, Pfütze
//   kino   (x -1)   Leinwand, Beamer mit Lichtkegel, Sitzsäcke, Popcorn
//   imbiss (x  5)   Theke, Dönerspieß (dreht sich), Schild, Lüftungsrohr
//   bowling(x 10)   Bahn aus Regenrinnen, Kegel, Kugel
//   bunker (x 15)   Kaisers Raum: Werkbank, Kerzen, Modelleisenbahn (fährt), Helm
// Schienen mit Lore nur im Tunnel; Decke mit Balken über dem ganzen Gang.
export default function untergrund(c) {
  const { THREE, root, add, box, tbox, ground, M, colorMat, glowMat, sign, rng } = c;
  const r = rng(c.seed);
  // Bauphasen: Objekte mit userData.from erscheinen erst ab dieser Phase (siehe update)
  const tagFrom = (n0, st) => root.children.slice(n0).forEach((o) => { o.userData.from = st; });
  const X0 = -16.5, X1 = 18.5, ZB = -4.2, H = 3.1;
  const earth = c.toon({ map: c.P.tex(c.P.dirt(7), 1, 1), color: '#eadccb', emissive: '#30261c' }, 0.1, 0.2), lehm = colorMat('#8a6a4a'), beamM = M.beam;
  const lehmW = c.toon({ map: c.P.tex(c.P.dirt(5), 1, 1), color: '#d7ab7c', emissive: '#2a1d12' }, 0.1, 0.2);   // nackte Lehmwand im Keller
  ground(X1 - X0, 12, earth, 1.5, root, (X0 + X1) / 2, 0, 1.6);
  // Rückwand und Decke (Decke nur über dem hinteren Teil)
  add(tbox(X1 - X0, H + 0.4, 0.4, 1.5), earth, (X0 + X1) / 2, (H + 0.4) / 2, ZB - 0.2, root);
  add(tbox(X1 - X0, 0.35, 14, 1.5), earth, (X0 + X1) / 2, H + 0.18, ZB + 6.8, root);   // Decke bis über die Kamera
  for (let x = X0 + 0.8; x < X1; x += 2.2) { if (x < -15) continue; add(tbox(0.22, 0.22, 6.2, 1), beamM, x, H - 0.1, ZB + 3.0, root); }
  // Seitenwände zwischen den Räumen (mit Durchgang)
  const WALLS = [-10, -4, 2.2, 7.8, 12.6];
  for (const wx of WALLS) if (wx !== -10) add(tbox(0.5, H, 1.4, 1), earth, wx, H / 2, ZB + 0.7, root);
  for (const wx of [X0, X1]) add(tbox(0.4, H + 0.4, 18, 1.5), earth, wx, (H + 0.4) / 2, 0, root);
  // Feste Trennwand zwischen Keller (links, verputzt) und Stadt (rechts, Erde): Keller und Stadt sind nie zusammen zu sehen.
  // Einziger Weg: der Gang hinter dem Kartoffelregal (Loch in der rechten Kellerwand) -> geht direkt durch diese Wand in den ersten neuen Keller.
  { const ZW1 = 6.0, d = ZW1 - ZB; add(tbox(0.2, H + 0.2, d, 1.5), lehmW, -10.2, (H + 0.2) / 2, ZB + d / 2, root).userData.always = true;
    add(tbox(0.5, H + 0.2, d, 1.5), earth, -9.85, (H + 0.2) / 2, ZB + d / 2, root).userData.always = true; }
  // Stollen-Eingang im Tunnel (hier kommt der Gang aus dem Keller an; später fahren die Schienen hinein)
  const HZ = -2.5;   // Loch/Gang hinter dem Kartoffelregal: in der rechten Kellerwand, mündet auf der anderen Seite im ersten neuen Keller
  { const _p0 = root.children.length, PX = -8.8, PW = 1.4, PH = 1.9;    // Stollen für die Schienen (erst ab Phase 6)
    add(box(PW, PH, 0.06), colorMat('#140f0c'), PX, PH / 2, ZB + 0.03, root, { cast: false });
    for (const sx of [-1, 1]) add(tbox(0.2, PH + 0.1, 0.22, 1), beamM, PX + sx * (PW / 2 + 0.08), (PH + 0.1) / 2, ZB + 0.1, root);
    add(tbox(PW + 0.3, 0.24, 0.26, 1), beamM, PX, PH + 0.2, ZB + 0.1, root);
    root.children.slice(_p0).forEach((o) => { o.userData.from = 6; }); }
  // Ausgang des Gangs auf der Stadt-Seite der Trennwand
  add(box(0.06, 1.7, 1.3), colorMat('#140f0c'), -9.57, 0.85, HZ, root, { cast: false });
  for (const sz of [-1, 1]) add(tbox(0.22, 1.8, 0.2, 1), beamM, -9.5, 0.9, HZ + sz * 0.75, root);
  add(tbox(0.26, 0.24, 1.8, 1), beamM, -9.5, 1.9, HZ, root);
  const _r0 = root.children.length;
  // Schienen im Tunnel: rechts Prellbock, links biegen sie in einen Stollen in der Rückwand ab
  const RZ = ZB + 1.1, RXC = -8.0, RX1 = -4.75, RR = RZ - ZB;   // Gleismitte, Kurvenbeginn, Ende rechts, Kurvenradius
  for (const off of [-0.25, 0.25]) add(box(RX1 - RXC, 0.05, 0.05), M.iron, (RXC + RX1) / 2, 0.08, RZ + off, root);
  for (let x = RXC + 0.2; x < RX1; x += 0.6) add(box(0.12, 0.05, 0.9), M.woodDark, x, 0.03, RZ, root);
  for (const off of [-0.25, 0.25]) { const arc = add(new THREE.TorusGeometry(RR + off, 0.03, 5, 20, Math.PI / 2), M.iron, RXC, 0.08, ZB, root); arc.rotation.set(-Math.PI / 2, 0, Math.PI); }
  for (let a = 0.2; a < Math.PI / 2; a += 0.32) { const sl = add(box(0.12, 0.05, 0.9), M.woodDark, RXC - RR * Math.sin(a), 0.03, ZB + RR * Math.cos(a), root); sl.rotation.y = -a; }
  add(tbox(0.25, 0.45, 0.9, 1), M.woodDark, RX1 + 0.05, 0.22, RZ, root); add(box(0.08, 0.12, 0.7), M.red, RX1 - 0.1, 0.35, RZ, root);   // Prellbock
  const lore = new THREE.Group(); lore.position.set(-6.35, 0, RZ); root.add(lore);
  add(tbox(1.2, 0.6, 0.8, 1), colorMat('#7a8a94'), 0, 0.55, 0, lore); add(box(1.25, 0.08, 0.85), M.iron, 0, 0.88, 0, lore);
  for (const wx of [-0.4, 0.4]) for (const wz of [-0.25, 0.25]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12), M.black, wx, 0.15, wz, lore).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.07, 8, 6), M.gold, 0.55, 0.95, 0.3, lore);
  tagFrom(_r0, 6);   // Schienen + Lore erst ab Tag 3
  // Glühbirnen-Kette (schwingt)
  const bulbs = [];
  for (let x = X0 + 1.5; x < X1 - 1; x += 1.8) { if (WALLS.some((w) => Math.abs(w - x) < 0.6)) continue; const g = new THREE.Group(); g.position.set(x, H - 0.2, ZB + 2.0); root.add(g);
    add(box(0.015, 0.22, 0.015), M.black, 0, -0.11, 0, g); add(new THREE.SphereGeometry(0.09, 10, 8), M.lampOn, 0, -0.27, 0, g, { cast: false }); bulbs.push(g); }

  // ---- keller ----
  let reg;
  const HX = -11.2;   // Loch/Gang hinter dem Regal
  let crack;
  { const kx = -13; ground(6.5, 10, colorMat('#a59d8f'), 1, root, kx, 0.02, 0.8);
    add(tbox(6.5, H, 0.2, 2), M.plaster3, kx, H / 2, ZB + 0.1, root);       // verputzte Kellerwand
    for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.05 + r() * 0.05, 6, 4), colorMat('#6e5236'), -10.36, 0.3 + r() * 2.4, HZ - 1.4 + r() * 2.8, root, { cast: false });
    const _k0 = root.children.length;
    add(box(0.12, 1.7, 1.3), colorMat('#2a1f18'), -10.33, 0.85, HZ, root, { cast: false });   // das Loch = Gang (hinter dem Regal, rechte Wand)
    add(tbox(0.2, 0.25, 1.5, 1), beamM, -10.38, 1.75, HZ, root);
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.12 + r() * 0.08, 7, 5), lehm, -11.0 - r() * 0.5, 0.08, HZ - 0.9 + r() * 0.5, root);
    const sh = add(box(0.05, 1.6, 0.05), M.woodDark, -10.42, 0.8, ZB + 0.75, root); sh.rotation.z = 0.2;         // Schaufel (erst nachdem du sie aus dem Schuppen geholt hast)
    add(box(0.25, 0.35, 0.03), M.iron, -10.27, 0.18, ZB + 0.75, root).rotation.y = Math.PI / 2;
    tagFrom(_k0, 1); root.children.slice(_k0).forEach((o) => { o.userData.hole = true; });   // Loch, Erdhaufen, Schaufel: weg, wenn jemand nachschaut
    reg = new THREE.Group(); reg.position.set(-10.58, 0, HZ); reg.rotation.y = -Math.PI / 2; root.add(reg); reg.userData.always = true;     // Kartoffelregal (steht vor dem Loch oder zur Seite geschoben)
    for (const sx of [-0.7, 0.7]) add(box(0.06, 1.8, 0.5), M.wood, sx, 0.9, 0, reg);
    for (let sh = 0; sh < 4; sh++) { add(box(1.5, 0.05, 0.5), M.wood, 0, 0.2 + sh * 0.5, 0, reg); for (let i = 0; i < 7; i++) add(new THREE.SphereGeometry(0.08, 7, 5), colorMat('#b98a4e'), -0.55 + i * 0.18, 0.3 + sh * 0.5, (r() - 0.5) * 0.25, reg); }
    const sack = sign('KARTOFFELN', 0.9, 0.25, { bg: '#e7d7b0' }, reg); sack.position.set(0, 1.95, 0.26);
    const kessel = new THREE.Group(); kessel.position.set(kx - 2.2, 0, ZB + 0.7); root.add(kessel);
    add(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 16), colorMat('#b84a2c'), 0, 0.75, 0, kessel); add(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), M.iron, 0.2, 2.2, 0, kessel);
    const stx = kx - 2.6, stone = colorMat('#8f8a80');      // Treppe hoch ins Haus: 9 Stufen bis zur Luke in der Decke
    for (let i = 0; i < 9; i++) { const top = 0.31 * (i + 1); add(tbox(1.0, top, 0.32, 1), stone, stx, top / 2, 0.6 - i * 0.32, root); }
    const hatch = add(new THREE.PlaneGeometry(1.1, 1.9), new THREE.MeshBasicMaterial({ color: '#fff1c8', side: THREE.DoubleSide }), stx, H - 0.005, -1.45, root, { cast: false }); hatch.rotation.x = Math.PI / 2;
    for (const [w, d, x, z] of [[1.3, 0.1, stx, -0.45], [1.3, 0.1, stx, -2.45], [0.1, 2.1, stx - 0.6, -1.45], [0.1, 2.1, stx + 0.6, -1.45]]) add(box(w, 0.12, d), M.woodDark, x, H - 0.06, z, root);
    const lid = add(tbox(1.1, 0.06, 1.0, 1), M.plank, stx + 0.62, H - 0.5, -1.45, root); lid.rotation.z = 1.35;   // aufgeklappte Lukenklappe
    for (let i = 0; i < 3; i++) add(box(0.05, 0.9, 0.05), M.iron, stx + 0.48, 0.31 * (i * 3 + 1) + 0.45, 0.6 - i * 3 * 0.32, root);
    const rail = add(box(0.05, 0.05, 2.15), M.iron, stx + 0.48, 1.55, -0.04, root); rail.rotation.x = Math.atan2(0.31 * 6, 0.32 * 6);
    // Riss in der Kellerwand (nur im Keller von Herrn Kaiser: shot.crack)
    crack = new THREE.Group(); crack.userData.always = true; crack.visible = false; root.add(crack);
    { let p = [kx - 1.2, 2.6]; for (const [dx, dy] of [[0.18, -0.35], [-0.12, -0.3], [0.2, -0.32], [-0.1, -0.28], [0.16, -0.3]]) { const q = [p[0] + dx, p[1] + dy];
        const seg = add(box(0.05, Math.hypot(dx, dy) + 0.03, 0.02), colorMat('#1d1510'), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ZB + 0.22, crack, { cast: false }); seg.rotation.z = Math.atan2(-dx, dy); p = q; } } }

  // ---- tunnel ----
  const pumpParts = [];
  { const tx = -7; for (let x = tx; x <= tx + 2.6; x += 1.3) add(tbox(0.18, H, 0.18, 1), beamM, x, H / 2, ZB + 0.27, root);
    add(tbox(2.9, 0.22, 0.24, 1), beamM, tx + 1.35, 2.5, ZB + 0.27, root);   // Kappbalken auf den Pfosten
    for (let x = tx + 0.65; x <= tx + 2; x += 1.3) { const br = add(box(0.1, 0.7, 0.1), beamM, x, 2.2, ZB + 0.3, root); br.rotation.z = 0.9; }
    const _w0 = root.children.length;
    for (const [px, pz, pr] of [[0.9, -1.9, 0.55], [1.4, -1.6, 0.45], [0.6, -1.5, 0.35]]) { const pd = add(new THREE.CylinderGeometry(pr, pr, 0.01, 20), colorMat('#4a6a80'), tx + px, 0.012, pz, root, { cast: false }); pd.scale.z = 0.55; }
    const pump = new THREE.Group(); pump.position.set(tx + 2.3, 0, -2.2); root.add(pump);
    add(tbox(0.5, 0.6, 0.5, 1), M.red, 0, 0.3, 0, pump); const hose = add(new THREE.TorusGeometry(0.4, 0.05, 6, 16, Math.PI), M.black, -0.5, 0.4, 0, pump); pumpParts.push(pump);
    tagFrom(_w0, 3.5);
    const _b0 = root.children.length;
    const bike = new THREE.Group(); bike.position.set(tx - 1.1, 0, -1.5); bike.rotation.y = 0.45; root.add(bike);     // Fahrrad-Dynamo
    const tube = (a, b, mat, rad = 0.025) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      const t = add(new THREE.CylinderGeometry(rad, rad, L, 8), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, bike); t.rotation.z = Math.atan2(dx, dy) * -1; return t; };
    const RH = [-0.52, 0.36], FH = [0.52, 0.36], BB = [-0.05, 0.36], SEAT = [-0.2, 0.86], HEAD = [0.38, 0.84];
    for (const hub of [RH, FH]) { const w = new THREE.Group(); w.position.set(hub[0], hub[1], 0); bike.add(w);
      add(new THREE.TorusGeometry(0.32, 0.035, 6, 24), M.black, 0, 0, 0, w); for (let k = 0; k < 3; k++) add(box(0.6, 0.012, 0.012), M.iron, 0, 0, 0, w).rotation.z = k * Math.PI / 3; pumpParts.push(w); }
    for (const [a, b] of [[SEAT, HEAD], [HEAD, BB], [BB, SEAT], [BB, RH], [SEAT, RH]]) tube(a, b, M.red);
    tube(HEAD, FH, M.iron); tube(SEAT, [-0.24, 0.96], M.iron); add(box(0.26, 0.05, 0.12), M.black, -0.26, 0.98, 0, bike);
    tube(HEAD, [0.34, 1.02], M.iron); add(box(0.04, 0.04, 0.45), M.black, 0.34, 1.02, 0, bike);
    add(box(0.05, 0.22, 0.05), M.iron, BB[0], BB[1], 0.06, bike).rotation.z = 0.5; add(box(0.12, 0.03, 0.08), M.black, BB[0] + 0.05, BB[1] - 0.1, 0.1, bike);
    for (const sz of [-0.15, 0.15]) tube([-0.52, 0.36], [-0.62, 0.0], M.iron).position.z = sz;   // Ständer am Hinterrad
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8), M.gold, -0.6, 0.66, 0.05, bike);   // Dynamo am Hinterrad
    tagFrom(_b0, 3.2);   // Fahrrad-Dynamo
  }

  // ---- kino ----
  let screenMesh; const _c0 = root.children.length;
  { const cx = -1;
    add(box(3.6, 2.0, 0.06), M.white, cx, 1.4, ZB + 0.12, root, { cast: false });
    screenMesh = add(box(3.4, 1.85, 0.02), new THREE.MeshBasicMaterial({ color: '#9cc4f0' }), cx, 1.4, ZB + 0.16, root, { cast: false });
    const film = new THREE.Group(); film.position.set(cx, 1.4, ZB + 0.18); root.add(film);
    add(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: '#ffd84a' }), 0.9, 0.35, 0.01, film, { cast: false });
    for (const [hx, hr, hc] of [[-0.85, 0.8, '#4f9a4a'], [0.4, 1.1, '#3f8a3e']]) { const hm = add(new THREE.CircleGeometry(hr, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: hc }), hx, -0.92, 0.02 + hr * 0.001, film, { cast: false }); hm.scale.y = 0.55; }
    const k = sign('KINO', 1.0, 0.35, { bg: '#c7352f', fg: '#fff4c8' }, root); k.position.set(cx, 2.65, ZB + 0.2);
    for (const [sx, sz, col] of [[-2.1, -1.4, '#e8822e'], [-1.0, -1.0, '#3d6fb8'], [0.1, -1.4, '#7a4fa0'], [1.0, -0.8, '#3f9a5a']]) { const s = add(new THREE.SphereGeometry(0.42, 14, 10), colorMat(col), cx + sx, 0.3, sz, root); s.scale.set(1.1, 0.7, 1.0); }
    const proj = new THREE.Group(); proj.position.set(cx + 2.0, 0, 0.4); root.add(proj);
    add(tbox(0.5, 0.7, 0.5, 1), M.woodDark, 0, 0.35, 0, proj); add(box(0.4, 0.2, 0.35), M.black, 0, 0.82, 0, proj);
    const pop = new THREE.Group(); pop.position.set(cx + 1.6, 0, -0.4); root.add(pop);
    add(new THREE.CylinderGeometry(0.25, 0.18, 0.45, 12), M.red, 0, 0.23, 0, pop); for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.06, 6, 5), colorMat('#fff6d8'), (r() - 0.5) * 0.3, 0.48 + r() * 0.08, (r() - 0.5) * 0.3, pop); }
  tagFrom(_c0, 3.3);   // Kino erst, wenn es gebaut wird

  // ---- imbiss ----
  let spit;
  { const ix = 5;
    add(tbox(3.0, 1.05, 0.8, 1), colorMat('#d9cbb0'), ix, 0.52, -2.2, root); add(box(3.1, 0.06, 0.9), M.iron, ix, 1.07, -2.2, root);
    const s = sign('IMBISS UNTER NULL', 2.6, 0.5, { bg: '#f0bf3a' }, root); s.position.set(ix, 2.45, ZB + 0.2);
    add(tbox(3.0, 1.0, 0.6, 1), M.iron, ix, 0.5, -3.55, root);   // Grill-Theke hinten
    spit = new THREE.Group(); spit.position.set(ix + 0.5, 1.0, -3.5); root.add(spit);
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), M.iron, 0, 0.02, 0, spit);
    add(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), M.iron, 0, 0.55, 0, spit);
    const meat = add(new THREE.CylinderGeometry(0.16, 0.24, 0.7, 10), colorMat('#9a5a2e'), 0, 0.5, 0, spit); for (let i = 0; i < 5; i++) add(box(0.05, 0.7, 0.05), colorMat('#6e3d1c'), Math.cos(i) * 0.2, 0.5, Math.sin(i) * 0.2, spit);
    add(tbox(0.6, 0.8, 0.12, 1), colorMat('#c94b2a'), ix + 1.15, 1.4, -3.75, root);      // Grill-Rückwand (glüht)
    add(new THREE.CylinderGeometry(0.15, 0.15, 2.0, 10), M.iron, ix - 1.2, 2.1, -3.7, root);   // Lüftungsrohr
    const menu = sign('DÖNER 4,50\nAYRAN 1,50', 1.0, 0.7, { bg: '#26222a', fg: '#f6f1e2' }, root); menu.position.set(ix - 0.6, 1.9, ZB + 0.2); }

  // ---- bowling ----
  const pins = [];
  { const bx = 10.2;
    for (const s of [-1, 1]) { add(box(0.16, 0.03, 3.4), M.grey, bx + s * 0.58, 0.02, -2.0, root); add(box(0.03, 0.12, 3.4), M.grey, bx + s * 0.67, 0.06, -2.0, root); }
    ground(1.0, 3.4, M.plank, 1, root, bx, 0.03, -2.0);
    for (const [px, pz] of [[0, 0], [-0.15, -0.2], [0.15, -0.2], [-0.3, -0.4], [0, -0.4], [0.3, -0.4]]) { const p = new THREE.Group(); p.position.set(bx + px, 0.03, -3.4 + pz); root.add(p);
      add(new THREE.CylinderGeometry(0.05, 0.07, 0.32, 10), M.white, 0, 0.16, 0, p); add(new THREE.SphereGeometry(0.06, 8, 6), M.white, 0, 0.35, 0, p); add(box(0.11, 0.03, 0.11), M.red, 0, 0.27, 0, p); pins.push(p); }
    add(new THREE.SphereGeometry(0.17, 14, 10), colorMat('#3b2a6a'), bx + 1.1, 0.17, -0.3, root);
    const s = sign('BOWLING', 1.3, 0.35, { bg: '#3d6fb8', fg: '#ffffff' }, root); s.position.set(bx, 2.4, ZB + 0.2); }

  // ---- bunker (Herr Kaiser seit 1984) ----
  const flames = [], train = new THREE.Group();
  { const kx = 15.6; ground(5.4, 6, M.plank, 1, root, kx, 0.03, -1.2);
    add(tbox(5.4, H, 0.15, 1), colorMat('#8d8a7e'), kx, H / 2, ZB + 0.12, root);     // Betonwand
    const bench = new THREE.Group(); bench.position.set(kx + 1.0, 0, -3.3); root.add(bench);
    add(tbox(2.2, 0.08, 0.7, 1), M.wood, 0, 0.9, 0, bench); for (const sx of [-1, 1]) add(box(0.08, 0.9, 0.6), M.woodDark, sx, 0.45, 0, bench);
    for (let i = 0; i < 4; i++) add(box(0.05, 0.25 + r() * 0.1, 0.05), M.iron, -0.8 + i * 0.25, 1.1, -0.2, bench);
    for (const [x, z, y] of [[kx + 0.15, -3.3, 0.94], [kx + 1.9, -3.4, 0.94], [kx - 1.75, -2.2, 0.82]]) { add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M.white, x, y + 0.15, z, root);
      const fl = add(new THREE.SphereGeometry(0.05, 6, 5), M.lampOn, x, y + 0.36, z, root, { cast: false }); fl.scale.y = 1.8; flames.push(fl); }
    // Tisch mit Modelleisenbahn (Kreis)
    add(tbox(2.4, 0.08, 1.6, 1), M.wood, kx - 0.8, 0.78, -1.6, root); for (const sx of [-1.1, 1.1]) for (const sz of [-0.7, 0.7]) add(box(0.07, 0.76, 0.07), M.woodDark, kx - 0.8 + sx, 0.38, -1.6 + sz, root);
    add(new THREE.TorusGeometry(0.6, 0.02, 4, 40), M.iron, kx - 0.8, 0.83, -1.6, root).rotation.x = Math.PI / 2;
    train.position.set(kx - 0.8, 0.86, -1.6); root.add(train);
    for (let i = 0; i < 4; i++) { const w = add(box(0.16, 0.1, 0.09), colorMat(i ? ['#3f9a5a', '#c7352f', '#f0bf3a'][i - 1] : '#26222a'), 0, 0.05, 0, train); w.userData.i = i; }
    add(new THREE.ConeGeometry(0.15, 0.3, 10), M.green, kx - 1.6, 0.97, -1.2, root);
    const helm = add(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.yellow, kx + 1.6, 0.95, -3.2, root);
    const s = sign('SEIT 1984', 1.2, 0.35, { bg: '#e7d7b0' }, root); s.position.set(kx, 2.35, ZB + 0.2); }

  // ---- Farbe + Details: Wandfarben je Raum, Lichterketten, Neon, Poster, Kisten ----
  const FAIRY = ['#ff4d5e', '#ffd23a', '#4dff88', '#4dc3ff', '#ff6ad5', '#ff9a3a'];
  const fairy = (x0, x1, y, z, sag, n) => { let prev = null;
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, yy = y - sag * 4 * t * (1 - t);
      if (prev) { const dx = x - prev[0], dy = yy - prev[1]; const w = add(box(Math.hypot(dx, dy), 0.015, 0.015), M.black, (x + prev[0]) / 2, (yy + prev[1]) / 2, z, root, { cast: false }); w.rotation.z = Math.atan2(dy, dx); }
      if (i > 0 && i < n) add(new THREE.SphereGeometry(0.055, 8, 6), glowMat(FAIRY[i % FAIRY.length], 2.4), x, yy - 0.06, z, root, { cast: false });
      prev = [x, yy]; } };
  const neon = (w, h, x, y, z, col) => { const m = glowMat(col, 3.2), t = 0.045;
    for (const [bw, bh, bx, by] of [[w, t, 0, h / 2], [w, t, 0, -h / 2], [t, h, -w / 2, 0], [t, h, w / 2, 0]]) add(box(bw, bh, t), m, x + bx, y + by, z, root, { cast: false }); };
  const panel = (x0, x1, col) => add(tbox(x1 - x0 - 0.5, H - 0.12, 0.06, 1), colorMat(col, 0.25), (x0 + x1) / 2, (H - 0.12) / 2, ZB + 0.03, root);
  const poster = (txt, w, h, x, y, opts) => { const p = sign(txt, w, h, opts, root); p.position.set(x, y, ZB + 0.08); return p; };
  const crate = (x, z, sc = 1, col = '#c8873e') => { const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); add(tbox(0.6 * sc, 0.5 * sc, 0.5 * sc, 1), colorMat(col, 0.3), 0, 0.25 * sc, 0, g);
    for (const yy of [0.12, 0.38]) add(box(0.62 * sc, 0.05 * sc, 0.52 * sc), M.woodDark, 0, yy * sc, 0, g); return g; };
  // Kino: weinrote Samtwand mit goldenen Sternen, Neon um das Schild, Poster (ab Phase 3.3)
  const _d0 = root.children.length;
  panel(-4, 2.2, '#8e1f4a');
  for (let i = 0; i < 14; i++) add(new THREE.SphereGeometry(0.04, 6, 5), glowMat('#ffd86a', 2.0), -3.6 + r() * 5.4, 0.4 + r() * 2.4, ZB + 0.08, root, { cast: false });
  neon(1.15, 0.5, -1, 2.65, ZB + 0.24, '#ff4d8a');
  poster('DER\nMAULWURF', 0.7, 1.0, -3.15, 1.55, { bg: '#2a2a6a', fg: '#ffd23a', border: '#ffd23a' }); poster('HEUTE\n20 UHR', 0.6, 0.6, 1.25, 1.75, { bg: '#ffd23a', fg: '#8e1f4a' });
  tagFrom(_d0, 3.3);
  // Imbiss: türkise Kachelwand, Neon, Grünpflanze
  panel(2.2, 7.8, '#2fb7b0');
  for (let x = 2.8; x < 7.4; x += 0.35) add(box(0.015, H - 0.2, 0.01), M.white, x, (H - 0.1) / 2, ZB + 0.07, root, { cast: false });
  for (let y = 0.35; y < H - 0.2; y += 0.35) add(box(5.0, 0.015, 0.01), M.white, 5, y, ZB + 0.07, root, { cast: false });
  neon(2.75, 0.62, 5, 2.45, ZB + 0.24, '#ffe14d');
  { const pl = new THREE.Group(); pl.position.set(7.2, 0, -3.3); root.add(pl); add(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 12), M.orange, 0, 0.2, 0, pl);
    for (let i = 0; i < 6; i++) { const lf = add(new THREE.SphereGeometry(0.2, 8, 6), i % 2 ? M.leaf : M.leaf2, Math.cos(i) * 0.16, 0.55 + (i % 3) * 0.15, Math.sin(i) * 0.16, pl); lf.scale.set(0.7, 1.3, 0.7); } }
  // Bowling: lila Wand mit Neon-Streifen
  panel(7.8, 12.6, '#3b2380');
  for (const [yy, col] of [[0.55, '#ff4dd2'], [0.75, '#4dc3ff']]) add(box(4.2, 0.05, 0.04), glowMat(col, 3.0), 10.2, yy, ZB + 0.08, root, { cast: false });
  neon(1.45, 0.5, 10.2, 2.4, ZB + 0.24, '#4dc3ff');
  poster('STRIKE!', 0.9, 0.45, 8.7, 1.7, { bg: '#ff4dd2', fg: '#ffffff', border: '#ffffff' });
  // Bunker: Landkarte und Plakate, Kisten
  poster('LINDENSTR.\nUNTERGRUND', 1.3, 0.8, 13.9, 1.75, { bg: '#f6f1e2', fg: '#2a6a3a' }); poster('MODELL-\nBAHN', 0.6, 0.6, 17.6, 1.9, { bg: '#c7352f', fg: '#ffffff' });
  crate(17.9, -1.0, 0.9, '#6a8a3a'); crate(17.9, -1.0, 0.6, '#6a8a3a').position.y = 0.45;
  // Tunnel + Keller: Kisten, Eimer, Lichterketten
  add(new THREE.CylinderGeometry(0.18, 0.14, 0.35, 12), M.blue, -9.3, 0.18, -0.4, root);
  crate(-14.3, -3.5, 0.7, '#d39a4a');
  const _f0 = root.children.length;
  for (const [x0, x1] of [[-16.2, -10.3], [-9.7, -4.3], [-3.7, 1.9], [2.5, 7.5], [8.1, 12.3], [12.9, 18.2]]) fairy(x0, x1, H - 0.08, ZB + 1.3, 0.14, 16);
  root.children.slice(_f0).forEach((o) => { o.userData.fairy = true; });
  const twinkle = FAIRY.map((col) => glowMat(col, 2.4));
  // Minibagger vom Onkel (nur in Shots mit shot.bagger) + Hocker für Herrn Kaiser im Bunker
  const bagger = new THREE.Group(); bagger.position.set(-6.2, 0, -1.6); bagger.rotation.y = -0.5; root.add(bagger); bagger.userData.always = true; bagger.visible = false;
  { const Y = colorMat('#f2b51e');
    for (const sz of [-0.42, 0.42]) { add(tbox(1.5, 0.32, 0.28, 1), M.black, 0, 0.17, sz, bagger); for (const sx of [-0.6, 0, 0.6]) add(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10), M.iron, sx, 0.17, sz, bagger).rotation.x = Math.PI / 2; }
    add(tbox(1.3, 0.45, 1.0, 1), Y, 0, 0.56, 0, bagger); add(tbox(0.65, 0.75, 0.85, 1), Y, -0.3, 1.15, 0, bagger);
    add(box(0.5, 0.5, 0.86), colorMat('#9fd4f0'), -0.3, 1.2, 0.01, bagger, { cast: false });
    const arm1 = add(tbox(1.2, 0.16, 0.16, 1), Y, 0.75, 1.15, 0, bagger); arm1.rotation.z = 0.55;
    const arm2 = add(tbox(0.9, 0.14, 0.14, 1), Y, 1.55, 1.05, 0, bagger); arm2.rotation.z = -0.9;
    add(tbox(0.4, 0.3, 0.45, 1), M.iron, 1.85, 0.55, 0, bagger); }
  const hocker = new THREE.Group(); hocker.position.set(16.2, 0, -0.75); root.add(hocker);
  add(tbox(0.55, 0.06, 0.45, 1), M.wood, 0, 0.42, 0, hocker); for (const sx of [-0.22, 0.22]) for (const sz of [-0.17, 0.17]) add(box(0.05, 0.42, 0.05), M.woodDark, sx, 0.21, sz, hocker);
  // ---- Bauphasen ----
  // Phase: 0 normaler Keller, 1 Loch, 2 Tunnelanfang, 3 Tunnel 12 m + leerer Raum, 3.2 Dynamo + Licht, 3.3 Kino, 3.5 Grundwasser+Pumpe, 4 Imbiss, 5 Bowling, 6 Schienen+Lore, 7 Bunker offen
  const FRONT = [[0, -10], [2, -7.6], [3, 2.2], [4, 7.8], [5, 12.6], [7, 99]];
  const faces = {};
  for (const [, fx] of FRONT) if (fx > -10 && fx < 50) { const g = new THREE.Group(); g.position.set(fx, 0, 0); root.add(g); g.userData.always = true; g.visible = false; faces[fx] = g;
    add(tbox(0.6, H + 0.2, 7.0, 1.5), fx < -9 ? M.plaster3 : earth, 0, (H + 0.2) / 2, ZB + 3.5, g);   // am Keller: verputzte Wand
    if (fx > -9) for (let i = 0; i < 7; i++) { const rad = 0.25 + r() * 0.2; add(new THREE.SphereGeometry(rad, 7, 5), lehm, -0.32 - rad - r() * 0.3, 0.12, ZB + 0.6 + r() * 4.5, g); }
    if (fx > -9) { const sp = add(box(0.05, 1.5, 0.05), M.woodDark, -0.5, 0.75, ZB + 1.8, g); sp.rotation.z = -0.3; } }   // Schaufel an der Ortsbrust
  const info = [];
  root.children.forEach((o) => { if (o.userData.always) return; const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty()) return;
    const w = bb.max.x - bb.min.x; if (o.userData.fairy) o.userData.from = bb.max.x < -10 ? 7 : 3.2;   // Lichterketten: im Keller erst ganz am Ende (Kulturverein), sonst wenn der Dynamo Strom macht
    info.push({ o, x: (bb.min.x + bb.max.x) / 2, big: w > 8 }); });
  let stage0 = null;
  const setStage = (st, hidden) => {
    const key = st + '|' + hidden; if (key === stage0) return; stage0 = key;
    let front = -10; for (const [s0, fx] of FRONT) if (st >= s0) front = fx;
    for (const k in faces) faces[k].visible = +k === front;
    for (const it of info) it.o.visible = (it.big || it.x < front - 0.1) && st >= (it.o.userData.from ?? 0) && !(hidden && it.o.userData.hole);
    // Regal: vor dem Loch (normaler Keller, oder wenn jemand nachschaut), sonst daneben gerückt
    reg.position.z = (st < 1 || hidden) ? HZ : HZ + 1.75;
  };

  return {
    anchors: { center: [-1, 0.6], keller: [-13, -0.6], regal: [-11.0, -1.2], loch: [-11.2, -2.5], treppe: [-15.4, 0.2],
      tunnel: [-7, -0.8], pumpe: [-5.6, -1.6], dynamo: [-7.4, -0.6], kino: [-1, -0.2], leinwand: [-1, -2.8],
      imbiss: [5, -1.2], theke: [5, -1.5], bowling: [9.0, 0.0], lore: [-6.35, -2.2], bunker: [16.2, -0.4], werkbank: [16.8, -2.4], bahn: [14.6, -0.2],
      left: [-4, 0.6], right: [4, 0.6], front: [0, 2.6] },
    bounds: { x: [-15.8, 17.8], y: [0.45, 2.55], z: [-3.0, 9] },
    // Kamera bleibt im Raum des Shots: Keller (links der Trennwand) oder Stadt (rechts davon)
    boundsFor: (S) => (S.room === 'keller' ? { x: [-15.8, -10.6], y: [0.45, 2.55], z: [-3.0, 9] } : { x: [-9.4, 17.8], y: [0.45, 2.55], z: [-3.0, 9] }),
    update(f, o = {}) {
      const S = o.shot || {}; setStage(S.stage ?? 7, !!S.hideHole); crack.visible = !!S.crack; bagger.visible = !!S.bagger; reg.visible = !S.altKeller;   // Keller von Herrn Kaiser: kein Kartoffelregal
      twinkle.forEach((m, i) => { m.emissiveIntensity = 2.0 + 0.8 * Math.sin(f * 0.15 + i * 1.7); });
      bulbs.forEach((b, i) => { b.rotation.z = 0.06 * Math.sin(f * 0.04 + i * 0.9); });
      spit.rotation.y = f * 0.04;
      screenMesh.material.color.setHSL(0.58 + 0.04 * Math.sin(f * 0.05), 0.55, 0.72 + 0.06 * Math.sin(f * 0.37));
      flames.forEach((fl, i) => { const k = 1 + 0.25 * Math.sin(f * 0.6 + i * 2) + 0.1 * Math.sin(f * 1.7 + i); fl.scale.set(k, 1.8 * k, k); });
      train.children.forEach((w) => { const a = f * 0.03 - w.userData.i * 0.3; w.position.set(Math.cos(a) * 0.6, 0.05, Math.sin(a) * 0.6); w.rotation.y = -a; });
      pumpParts.forEach((p, i) => { p.rotation.z = (i ? f * 0.3 : 0); if (!i) p.position.y = 0.01 * Math.sin(f * 0.9); });
      pins.forEach((p, i) => { p.rotation.z = 0.02 * Math.sin(f * 0.1 + i); });
    },
  };
}
