// Set "reihenhaus": Reihenhauszeile (Nr. 15, 17, 19, 21) mit Vorgärten, Hecke zwischen 17 und 19, Mülltonnen,
// Bollerwagen, Tulpenbeete, Briefkästen, Straße mit Gehweg, Laterne, Straßenschild "LINDENSTRASSE".
// Koordinaten: Häuser stehen hinten (z ≈ -7), Vorgärten z -4..-1, Gehweg z ~0, Straße z 1..6. Kamera von +z.
export default function reihenhaus(c) {
  const { THREE, root, add, box, tbox, ground, M, colorMat, glowMat, sign, rng } = c;
  const r = rng(c.seed);
  // Straße, Gehweg, Bordstein, Wiese hinter den Häusern
  ground(70, 6, colorMat('#5b5a60'), 2, root, 0, 0, 3.6);
  for (let x = -30; x <= 30; x += 4) add(box(1.6, 0.012, 0.14), M.white, x, 0.006, 3.6, root, { cast: false });
  ground(70, 2.2, M.stone, 1.2, root, 0, 0.1, -0.3);
  add(tbox(70, 0.14, 0.2, 1), M.grey, 0, 0.07, 0.8, root);
  ground(200, 200, M.grass, 3, root, 0, -0.02, -60);

  const facade = (seed, col) => c.toon({ map: c.P.tex(c.P.plaster(seed, 40), 1, 1), color: col }, 0.15, 0.2);
  const HOUSES = [{ n: '15', x: -9, wall: facade(18, '#ffd0a8'), door: '#2f7ae8' }, { n: '17', x: -3, wall: facade(8, '#ffe58a'), door: '#e23a32' },
                  { n: '19', x: 3, wall: facade(28, '#a8eccf'), door: '#2f8a4a' }, { n: '21', x: 9, wall: facade(38, '#ffb8c8'), door: '#8a52c8' }];
  const W = 6, D = 7, H = 6.2, ZF = -7;   // Hausbreite, Tiefe, Traufhöhe, Fassade bei z = ZF + D/2
  const front = ZF + D / 2;
  const lit = [];
  for (const h of HOUSES) {
    const g = new THREE.Group(); g.position.set(h.x, 0, ZF); root.add(g);
    add(tbox(W - 0.06, H, D, 2), h.wall, 0, H / 2, 0, g);
    // Satteldach (Prisma)
    const roof = new THREE.Shape(); roof.moveTo(-D / 2 - 0.3, 0); roof.lineTo(0, 2.6); roof.lineTo(D / 2 + 0.3, 0); roof.lineTo(-D / 2 - 0.3, 0);
    const rg = new THREE.ExtrudeGeometry(roof, { depth: W, bevelEnabled: false }); rg.translate(0, 0, -W / 2);
    const rm = add(rg, M.roof, 0, H, 0, g); rm.rotation.y = Math.PI / 2;
    add(tbox(0.6, 1.6, 0.6, 1), M.brick, W * 0.25, H + 1.8, -1.2, g);
    // Tür mit Vordach, Fenster unten und oben
    add(box(1.0, 2.1, 0.1), colorMat(h.door), -1.6, 1.05, D / 2 + 0.03, g, { cast: false });
    add(new THREE.SphereGeometry(0.05, 8, 6), M.gold, -1.25, 1.05, D / 2 + 0.1, g);
    add(box(1.5, 0.08, 0.8), M.woodDark, -1.6, 2.35, D / 2 + 0.4, g);
    const num = sign(h.n, 0.5, 0.4, { bg: '#f6f1e2' }, g); num.position.set(-0.75, 2.0, D / 2 + 0.06);
    add(box(2.0, 1.4, 0.08), M.glass, 1.2, 1.5, D / 2 + 0.03, g, { cast: false });
    for (const [fw, fh, fx, fy] of [[2.2, 0.1, 1.2, 2.25], [0.1, 1.5, 0.15, 1.5], [0.1, 1.5, 2.25, 1.5], [0.08, 1.4, 1.2, 1.5]]) add(box(fw, fh, 0.12), M.white, fx, fy, D / 2 + 0.07, g);
    for (const cx of [0.45, 1.95]) add(box(0.5, 1.3, 0.04), colorMat('#efe6d2'), cx, 1.52, D / 2 + 0.06, g, { cast: false });
    add(box(2.2, 0.1, 0.2), M.white, 1.2, 0.76, D / 2 + 0.08, g);
    for (const sx of [-1.4, 1.4]) {
      const win = add(box(1.4, 1.2, 0.08), M.glass, sx, 4.3, D / 2 + 0.03, g, { cast: false }); lit.push(win);
      for (const [fw, fh, fx, fy] of [[1.6, 0.1, sx, 4.95], [0.1, 1.3, sx - 0.75, 4.3], [0.1, 1.3, sx + 0.75, 4.3], [0.07, 1.2, sx, 4.3]]) add(box(fw, fh, 0.12), M.white, fx, fy, D / 2 + 0.07, g);
      add(box(1.6, 0.1, 0.2), M.white, sx, 3.66, D / 2 + 0.08, g);
      const fb = add(box(1.4, 0.22, 0.25), M.woodDark, sx, 3.85, D / 2 + 0.18, g);
      for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.1, 8, 6), colorMat(['#e2453c', '#f0bf3a', '#e07a9a'][i % 3]), sx - 0.5 + i * 0.33, 4.02, D / 2 + 0.2, g);
    }
    // Kellerfenster (wichtig für die Geschichte)
    add(box(0.8, 0.35, 0.06), colorMat('#3a3640'), 1.2, 0.25, D / 2 + 0.03, g, { cast: false });
    // Weg zur Tür, Briefkasten
    ground(1.1, 3.4, M.stone, 0.8, root, h.x - 1.6, 0.04, -1.9);
    const mb = new THREE.Group(); mb.position.set(h.x - 2.45, 0, -0.7); root.add(mb);
    add(box(0.06, 1.0, 0.06), M.iron, 0, 0.5, 0, mb); add(tbox(0.4, 0.32, 0.26, 1), colorMat('#2f4f8f'), 0, 1.1, 0, mb);
  }
  // Vorgärten: Rasen, Beete mit Tulpen (Erde aus dem Tunnel!)
  const tulips = [];
  for (const h of HOUSES) {
    ground(W - 1.2, 3.0, M.grass, 1.5, root, h.x + 0.9, 0.03, -2.4);
    const bw = h.n === '17' ? 2.1 : 2.6;   // bei 17 steht rechts der Geräteschuppen
    const bed = add(tbox(bw, 0.18, 0.7, 1), M.dirt, h.x + 1.3 - (2.6 - bw) / 2, 0.09, -3.2, root);
    for (let i = 0; i < (h.n === '17' ? 6 : 7); i++) { const t = new THREE.Group(); t.position.set(h.x + 0.2 + i * 0.36, 0.18, -3.2 + (r() - 0.5) * 0.3); root.add(t);
      add(box(0.025, 0.45, 0.025), M.leaf, 0, 0.22, 0, t); add(new THREE.SphereGeometry(0.07, 8, 6), colorMat(['#e2453c', '#f0bf3a', '#e07a9a', '#f4f2ee'][i % 4]), 0, 0.48, 0, t).scale.set(1, 1.3, 1); tulips.push(t); }
  }
  // Geräteschuppen von Nr. 17 (rechts neben dem Fenster, vor der Hecke): hier holt Ben die Schaufel
  { const sg = new THREE.Group(); sg.position.set(-0.4, 0, -3.12); root.add(sg);
    add(tbox(0.6, 1.45, 0.62, 1), M.wood, 0, 0.73, 0, sg);
    const rf = add(tbox(0.74, 0.07, 0.78, 1), M.woodDark, 0, 1.52, 0.02, sg); rf.rotation.x = -0.18;
    add(box(0.42, 1.15, 0.03), M.woodDark, 0, 0.62, 0.32, sg, { cast: false });
    add(new THREE.SphereGeometry(0.035, 8, 6), M.gold, 0.14, 0.65, 0.35, sg);
    const tag = sign('GERÄTE', 0.42, 0.14, { bg: '#e7d7b0' }, sg); tag.position.set(0, 1.3, 0.34); }
  // Hecke zwischen 17 und 19 (Herr Kaiser misst sie), Zäune zwischen den anderen
  add(tbox(0.55, 0.7, 3.2, 1), M.leaf2, 0, 0.35, -2.3, root);
  for (let i = 0; i < 9; i++) for (const yy of [0.45, 0.85]) { const b = add(new THREE.SphereGeometry(0.42 - yy * 0.12, 10, 8), (i + (yy > 0.5)) % 2 ? M.leaf2 : M.leaf, (r() - 0.5) * 0.12, yy + r() * 0.08, -3.75 + i * 0.36, root); b.scale.set(0.9, 0.85, 1); }
  for (const fx of [-6, 6]) for (let z = -3.8; z <= -0.9; z += 0.3) add(box(0.06, 0.8, 0.06), M.white, fx, 0.4, z, root);
  for (const fx of [-6, 6]) add(box(0.05, 0.06, 3.0), M.white, fx, 0.7, -2.35, root);
  // Wimpelkette an den Fassaden (bunt), Blumenkübel an den Türen
  { const FL = ['#e23a32', '#ffc72e', '#2f7ae8', '#36b25e', '#f27aa8', '#ff8a26'], tri = new THREE.Shape(); tri.moveTo(-0.13, 0); tri.lineTo(0.13, 0); tri.lineTo(0, -0.32); tri.lineTo(-0.13, 0);
    const tg = new THREE.ShapeGeometry(tri), x0 = -11.6, x1 = 11.6, n = 58, y0 = 3.15, zF = front + 0.12; let prev = null;
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, ph = ((x - x0) % 6) / 6, y = y0 - 0.35 * 4 * ph * (1 - ph);
      if (prev) { const dx = x - prev[0], dy = y - prev[1]; const w = add(box(Math.hypot(dx, dy), 0.015, 0.015), M.black, (x + prev[0]) / 2, (y + prev[1]) / 2, zF, root, { cast: false }); w.rotation.z = Math.atan2(dy, dx); }
      if (ph > 0.02) add(tg, colorMat(FL[i % FL.length], 0.4), x, y, zF + 0.01, root, { cast: false }).material.side = THREE.DoubleSide;
      prev = [x, y]; } }
  for (const h of HOUSES) { const k = new THREE.Group(); k.position.set(h.x - 0.75, 0, front + 0.35); root.add(k);
    add(new THREE.CylinderGeometry(0.22, 0.16, 0.45, 12), M.orange, 0, 0.22, 0, k); for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.1, 8, 6), colorMat(['#e23a32', '#ffc72e', '#f27aa8', '#ffffff', '#8a52c8'][i]), Math.cos(i * 1.3) * 0.12, 0.52 + (i % 2) * 0.07, Math.sin(i * 1.3) * 0.12, k); }
  // Mülltonnen, Bollerwagen, Gartenzwerg
  for (const [x, col] of [[-5.5, '#2a2a30'], [-4.85, '#3d6fb8'], [5.3, '#6b4a2a']]) { const t = new THREE.Group(); t.position.set(x, 0, -1.0); root.add(t);
    add(tbox(0.55, 1.0, 0.6, 1), colorMat(col), 0, 0.5, 0, t); add(box(0.6, 0.08, 0.66), colorMat(col), 0, 1.04, 0, t); }
  const wagon = new THREE.Group(); wagon.position.set(-5.0, 0, -2.9); root.add(wagon);
  add(tbox(1.1, 0.35, 0.6, 1), M.red, 0, 0.42, 0, wagon); for (const wx of [-0.38, 0.38]) for (const wz of [-0.32, 0.32]) add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12), M.black, wx, 0.15, wz, wagon).rotation.x = Math.PI / 2;
  add(box(0.05, 0.05, 0.9), M.black, 0.75, 0.55, 0, wagon).rotation.y = Math.PI / 2;
  const gnome = new THREE.Group(); gnome.position.set(4.2, 0.03, -2.0); root.add(gnome);
  add(new THREE.ConeGeometry(0.16, 0.3, 10), M.blue, 0, 0.15, 0, gnome); add(new THREE.SphereGeometry(0.1, 8, 6), M.skin, 0, 0.36, 0, gnome); add(new THREE.ConeGeometry(0.1, 0.25, 10), M.red, 0, 0.55, 0, gnome);
  // Laterne, Straßenschild, Bäume auf der anderen Straßenseite
  const lamp = new THREE.Group(); lamp.position.set(-8.6, 0, 0.5); root.add(lamp);
  add(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), M.iron, 0, 2.1, 0, lamp); const bulb = add(new THREE.SphereGeometry(0.2, 10, 8), M.lampOn, 0, 4.3, 0, lamp, { cast: false });
  const st = sign('LINDENSTRASSE', 1.9, 0.38, { bg: '#f6f1e2' }, root); st.position.set(12.4, 2.6, -0.4);
  add(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), M.iron, 12.4, 1.4, -0.45, root);
  for (const tx of [-15, 15]) { const t = new THREE.Group(); t.position.set(tx, 0, 7.5); root.add(t);
    add(new THREE.CylinderGeometry(0.15, 0.2, 2.4, 8), M.trunk, 0, 1.2, 0, t); for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.9, 10, 8), i % 2 ? M.leaf : M.leaf2, (r() - 0.5) * 1.2, 2.9 + r() * 0.8, (r() - 0.5) * 1.0, t); }
  // Gully vor Nr. 17 (dort läuft das Grundwasser hin)
  add(box(0.5, 0.02, 0.35), M.iron, -3.0, 0.02, 1.0, root);
  // Vögel, Rauch
  const birds = []; for (let i = 0; i < 4; i++) { const b = new THREE.Group(); root.add(b); for (const s of [-1, 1]) { const w = add(box(0.35, 0.03, 0.1), M.black, s * 0.17, 0, 0, b, { cast: false }); w.userData.s = s; } birds.push(b); }
  const smoke = []; for (let i = 0; i < 6; i++) smoke.push(add(new THREE.SphereGeometry(0.3, 8, 6), colorMat('#e9e6ee'), 0, 0, 0, root, { cast: false }));

  return {
    anchors: { center: [0, -0.4], benDoor: [-4.3, -2.0], ben: [-2.2, -1.8], kaiserDoor: [1.4, -2.6], kaiser: [2.0, -1.4],
      hedge: [0.9, -0.1], benGarden: [-2.2, -2.2], kaiserGarden: [3.4, -2.2], tonne: [-3.0, -0.3], wagon: [-4.0, -2.0],
      street: [0, 2.6], left: [-6.5, -0.4], right: [6.5, -0.4], gully: [-3.0, 1.4], front: [0, 3.4] },
    bounds: { x: [-14, 14], y: [0.4, 9], z: [-3.2, 16] },
    update(f, o = {}) {
      // Bollerwagen (gehört Murat): shot.wagon = "off" (noch nicht da) | "out" (vor dem Haus) | "hide" (hinter der Mülltonne) | "move" (wird dorthin geschoben)
      { const S = o.shot || {}, w = S.wagon ?? 'hide', OUT = [-3.4, -2.5], HIDE = [-5.0, -2.9];
        let t = w === 'out' ? 0 : 1; if (w === 'move' && S.b > S.a) t = Math.min(1, Math.max(0, (f - S.a - 10) / Math.max(1, (S.b - S.a) * 0.6)));
        wagon.visible = w !== 'off'; wagon.position.set(OUT[0] + (HIDE[0] - OUT[0]) * t, 0, OUT[1] + (HIDE[1] - OUT[1]) * t); }
      tulips.forEach((t, i) => { t.rotation.z = 0.08 * Math.sin(f * 0.05 + i); });
      birds.forEach((b, i) => { const u = (f * 0.0025 + i * 0.27) % 1; b.position.set(-16 + u * 32, 8.5 + i * 0.6 + Math.sin(f * 0.05 + i) * 0.3, -9 - i * 2);
        b.children.forEach((w) => { w.rotation.z = w.userData.s * 0.5 * Math.sin(f * 0.4 + i); }); });
      smoke.forEach((s, i) => { const u = (f * 0.006 + i / 6) % 1; s.position.set(-3 + 1.5 + Math.sin(u * 5 + i) * 0.4, 9.0 + u * 3.5, -8.2); s.scale.setScalar(0.5 + u * 1.4); s.visible = u < 0.95; });
      bulb.material.emissiveIntensity = 3.0 + 0.3 * Math.sin(f * 0.2);
    },
  };
}
