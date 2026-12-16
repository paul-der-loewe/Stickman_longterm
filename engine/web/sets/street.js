// Set "street": Kleinstadtstrasse mit Laeden, Laternen, Baeumen, Marktstand, Rauch aus Schornsteinen, Voegeln.
// Lokale Koordinaten: Strasse entlang x, Kamera schaut standardmaessig von +z nach -z.
export default function street(c) {
  const { THREE, root, add, box, tbox, ground, M, colorMat, sign, rng } = c;
  const r = rng(c.seed);
  // ground: cobble road, sidewalks, curbs, grass behind
  ground(80, 9, M.cobble, 1.2, root, 0, 0.0, 0);
  for (const z of [-5.75, 5.75]) { ground(80, 2.5, M.stone, 1.6, root, 0, 0.12, z); add(tbox(80, 0.14, 0.18, 1), M.grey, 0, 0.07, z > 0 ? 4.55 : -4.55, root); }
  ground(400, 400, M.grass, 3, root, 0, -0.02, -60);
  // back row of houses / shops
  const shopNames = ['BÄCKEREI', 'BANK', 'POST', 'CAFÉ', 'APOTHEKE', 'LOTTO', 'UHREN', 'HOTEL'];
  const walls = [M.plaster, M.plaster2, M.plaster3, M.brick];
  const awnCols = ['#c7352f', '#3d6fb8', '#3f9a5a', '#e8822e', '#7a4fa0', '#2f9a96'];
  let x = -34, k = 0;
  while (x < 34) {
    const w = 5 + r() * 3, h = 5 + r() * 4, d = 6, g = new THREE.Group(); g.position.set(x + w / 2, 0, -10); root.add(g);
    add(tbox(w - 0.1, h, d, 2), walls[k % walls.length], 0, h / 2, 0, g);
    // roof
    const rf = add(new THREE.CylinderGeometry(0.01, d * 0.62, 2.2, 4, 1), M.roof, 0, h + 1.1, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w / d * 1.0, 1, 1);
    // chimney (+ smoke handled in update)
    if (k % 2 === 0) add(tbox(0.6, 1.6, 0.6, 1), M.brick, w * 0.25, h + 1.6, -1, g);
    // ground floor: shop window, door, awning, sign
    add(box(w * 0.42, 1.7, 0.1), M.glass, -w * 0.18, 1.45, d / 2 + 0.03, g, { cast: false });
    add(box(w * 0.46, 0.12, 0.16), M.woodDark, -w * 0.18, 0.55, d / 2 + 0.06, g);
    add(box(1.0, 2.1, 0.1), M.door, w * 0.27, 1.05, d / 2 + 0.03, g, { cast: false });
    add(new THREE.SphereGeometry(0.05, 8, 6), M.gold, w * 0.27 + 0.35, 1.05, d / 2 + 0.1, g);
    const aw = add(box(w * 0.9, 0.08, 1.3), colorMat(awnCols[k % awnCols.length]), 0, 2.75, d / 2 + 0.6, g); aw.rotation.x = 0.25;
    const s = sign(shopNames[k % shopNames.length], Math.min(3.2, w * 0.6), 0.6, { bg: '#f6f1e2' }, g); s.position.set(0, 3.35, d / 2 + 0.06);
    // upper windows with shutters and flower boxes
    for (let fy = 4.3; fy < h - 0.6; fy += 1.9) for (const sx of [-1, 1]) {
      add(box(0.9, 1.1, 0.1), M.glass, sx * w * 0.24, fy, d / 2 + 0.03, g, { cast: false });
      add(box(1.1, 0.1, 0.14), M.white, sx * w * 0.24, fy - 0.6, d / 2 + 0.07, g);
      for (const ss of [-1, 1]) add(box(0.3, 1.1, 0.05), colorMat(awnCols[(k + 2) % awnCols.length]), sx * w * 0.24 + ss * 0.62, fy, d / 2 + 0.06, g);
      if (r() < 0.6) { add(box(0.9, 0.2, 0.25), M.woodDark, sx * w * 0.24, fy - 0.72, d / 2 + 0.15, g); for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.09, 8, 6), [M.red, M.pink, M.yellow][i % 3], sx * w * 0.24 - 0.33 + i * 0.22, fy - 0.55, d / 2 + 0.17, g, { cast: false }); }
    }
    x += w; k++;
  }
  // far houses and hills for depth
  for (let i = 0; i < 18; i++) { const hx = -60 + i * 7 + r() * 3, hh = 4 + r() * 5; const g = new THREE.Group(); g.position.set(hx, 0, -24 - r() * 8); root.add(g); add(tbox(5, hh, 5, 2), walls[i % 4], 0, hh / 2, 0, g); const rf = add(new THREE.ConeGeometry(3.8, 2, 4), M.roof, 0, hh + 1, 0, g); rf.rotation.y = Math.PI / 4; }
  for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.9 + i * 0.2, d = 140 + r() * 60; const h = add(new THREE.SphereGeometry(40 + r() * 30, 18, 10), i % 2 ? M.leaf : M.leaf2, Math.cos(a) * d, -14, Math.sin(a) * d * 0.6 - 60, root, { cast: false }); h.scale.y = 0.5; }
  // street furniture: lamps, trees, benches, bins, barrels, crates, hydrant
  const lamps = [];
  for (let lx = -24; lx <= 24; lx += 8) {
    const g = new THREE.Group(); g.position.set(lx, 0.12, -4.9); root.add(g);
    add(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), M.iron, 0, 1.8, 0, g); add(box(0.32, 0.4, 0.32), M.iron, 0, 3.75, 0, g);
    lamps.push(add(box(0.24, 0.3, 0.24), M.lampOn, 0, 3.75, 0, g, { cast: false }));
  }
  const trees = [];
  for (const tx of [-20, -12, 4, 14, 22]) {
    const g = new THREE.Group(); g.position.set(tx + r(), 0.12, -6.3); root.add(g);
    add(new THREE.CylinderGeometry(0.14, 0.2, 2.4, 8), M.trunk, 0, 1.2, 0, g);
    const crown = new THREE.Group(); crown.position.y = 3; g.add(crown);
    for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.7 + r() * 0.3, 12, 8), i % 2 ? M.leaf : M.leaf2, (r() - 0.5) * 1.1, (r() - 0.3) * 0.8, (r() - 0.5) * 0.8, crown);
    trees.push(crown);
  }
  const bench = (bx, bz) => { const g = new THREE.Group(); g.position.set(bx, 0.12, bz); root.add(g); add(tbox(1.8, 0.08, 0.5, 1), M.wood, 0, 0.5, 0, g); add(tbox(1.8, 0.4, 0.06, 1), M.wood, 0, 0.85, -0.25, g); for (const s of [-0.8, 0.8]) add(box(0.08, 0.5, 0.5), M.iron, s, 0.25, 0, g); };
  bench(-9.5, -5.8); bench(9, -5.8);
  for (const [bx, bz] of [[-15.5, -5.2], [6.5, -5.3], [17.5, -5.1]]) { add(new THREE.CylinderGeometry(0.32, 0.28, 0.9, 12), M.woodDark, bx, 0.57, bz, root); add(new THREE.TorusGeometry(0.32, 0.03, 6, 16), M.iron, bx, 0.8, bz, root).rotation.x = Math.PI / 2; }
  for (let i = 0; i < 5; i++) add(tbox(0.6, 0.5, 0.6, 1), M.wood, 12.5 + (i % 3) * 0.65, 0.37 + Math.floor(i / 3) * 0.5, -5.6, root);
  add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 10), M.red, -3.5, 0.47, -4.8, root);
  // market stall with fruit
  { const g = new THREE.Group(); g.position.set(-4, 0.12, -6); root.add(g); add(tbox(2.6, 0.9, 1.1, 1), M.wood, 0, 0.45, 0, g);
    for (const s of [-1.2, 1.2]) add(box(0.08, 2.4, 0.08), M.woodDark, s, 1.2, 0.5, g);
    const canopy = add(box(2.8, 0.06, 1.6), M.red, 0, 2.4, 0.2, g); canopy.rotation.x = 0.18;
    const fr = rng(c.seed + 3); for (let i = 0; i < 24; i++) add(new THREE.SphereGeometry(0.09, 8, 6), [M.red, M.orange, M.yellow, M.green][i % 4], -1.1 + (i % 12) * 0.2, 0.98, -0.2 + Math.floor(i / 12) * 0.3 + fr() * 0.05, g, { cast: false }); }
  // smoke puffs (3D, inked) above the chimneys, birds circling
  const puffs = []; for (let i = 0; i < 12; i++) puffs.push(add(new THREE.IcosahedronGeometry(0.35, 1), colorMat('#e9e6e0'), 0, 0, 0, root, { cast: false }));
  const birds = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); root.add(g); add(new THREE.ConeGeometry(0.08, 0.35, 6), M.black, 0, 0, 0, g).rotation.z = Math.PI / 2; const wl = add(box(0.06, 0.01, 0.4), M.black, 0, 0, 0.2, g), wr = add(box(0.06, 0.01, 0.4), M.black, 0, 0, -0.2, g); birds.push({ g, wl, wr }); }
  const flag = new THREE.Group(); flag.position.set(1.5, 0, -13.5); root.add(flag); add(new THREE.CylinderGeometry(0.06, 0.06, 11, 8), M.iron, 0, 5.5, 0, flag);
  const cloth = add(new THREE.PlaneGeometry(1.8, 1.1, 8, 4), M.yellow, 0.95, 10.2, 0, flag); cloth.material = cloth.material.clone(); cloth.material.side = THREE.DoubleSide; const base = cloth.geometry.attributes.position.array.slice();

  return {
    anchors: { center: [0, 1], left: [-2.5, 1], right: [2.5, 1], far: [0, -3], shop: [-6, -5.2], bank: [6, -5.2], stall: [-4, -4.6], bench: [-9.5, -5.2], crates: [12.5, -4.6], front: [0, 3] },
    bounds: { x: [-28, 28], y: [0.35, 14], z: [-6.3, 22] },
    update(f, { light }) {
      const night = light === 'night';
      for (const l of lamps) l.material = night ? M.lampOn : M.lampOn;
      trees.forEach((t, i) => { t.rotation.z = 0.04 * Math.sin(f * 0.05 + i); t.rotation.x = 0.03 * Math.sin(f * 0.043 + i * 2); });
      puffs.forEach((p, i) => { const src = i % 3, u = ((f * 0.006 + i / 12) % 1); const cx = [-31.5 + 1.6, -15, 3][src] ?? 0;
        p.position.set(cx + u * 1.2 + Math.sin(u * 6 + i) * 0.2, 9 + u * 4, -11); p.scale.setScalar(0.4 + u * 1.3); p.visible = u < 0.92; });
      birds.forEach((b, i) => { const a = f * 0.012 + i * 1.6, R = 9 + i * 2; b.g.position.set(Math.cos(a) * R, 11 + i * 0.8 + Math.sin(f * 0.05 + i), -14 + Math.sin(a) * 5); b.g.rotation.y = -a; const fl = Math.sin(f * 0.6 + i) * 0.6; b.wl.rotation.x = fl; b.wr.rotation.x = -fl; });
      const pa = cloth.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const px = base[i * 3], py = base[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.2 + px * 3 + py) * 0.12 * (px + 0.9)); } pa.needsUpdate = true;
    },
  };
}
