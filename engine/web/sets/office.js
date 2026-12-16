// Set "office": Buero mit Schreibtisch, Bildschirm, Regal, Pflanze, Wasserspender, Wanduhr, Deckenventilator, Fenster mit Stadt.
// Raum: x -6..6, z -5..(offen nach vorne), Hoehe 3.4 m. Die Kamera steht vorne (+z).
export default function office(c) {
  const { THREE, root, add, box, tbox, ground, M, colorMat, sign, rng } = c;
  const r = rng(c.seed);
  const H = 3.4;
  ground(12, 14, M.plank, 1.4, root, 0, 0, 2);
  // back wall with two windows (built around the openings)
  const wallM = M.plaster3;
  const wz = -5;
  add(tbox(12, 0.9, 0.2, 2), wallM, 0, 0.45, wz, root); add(tbox(12, 0.8, 0.2, 2), wallM, 0, H - 0.4, wz, root);
  for (const [x0, x1] of [[-6, -4.2], [-1.2, 1.2], [4.2, 6]]) add(tbox(x1 - x0, H - 1.7, 0.2, 2), wallM, (x0 + x1) / 2, 0.9 + (H - 1.7) / 2, wz, root);
  for (const wx of [-2.7, 2.7]) { add(box(3.0, 0.1, 0.3), M.white, wx, 0.92, wz + 0.05, root); add(box(0.08, H - 1.7, 0.12), M.white, wx, 0.9 + (H - 1.7) / 2, wz, root); }
  // side walls, skirting
  for (const s of [-1, 1]) { add(tbox(0.2, H, 10, 2), wallM, s * 6, H / 2, 0, root); add(box(0.06, 0.15, 10), M.woodDark, s * 5.88, 0.08, 0, root); }
  add(box(12, 0.15, 0.06), M.woodDark, 0, 0.08, wz + 0.13, root);
  // city outside the windows
  ground(80, 60, M.grass, 4, root, 0, -0.5, -40);
  const rc = rng(c.seed + 7);
  for (let i = 0; i < 16; i++) { const h = 6 + rc() * 18, w = 3 + rc() * 4; const b = add(tbox(w, h, 4, 2), [M.plaster, M.plaster2, M.brick][i % 3], -22 + i * 3 + rc(), h / 2 - 0.5, -18 - rc() * 10, root); for (let y = 2; y < h - 1; y += 2.2) add(box(w * 0.7, 0.8, 0.05), M.glass, b.position.x, y, b.position.z + 2.03, root, { cast: false }); }
  // desk with monitor, keyboard, papers, lamp, mug
  const desk = new THREE.Group(); desk.position.set(0, 0, -2.5); root.add(desk);
  add(tbox(2.6, 0.1, 1.1, 1), M.wood, 0, 0.78, 0, desk); for (const sx of [-1.2, 1.2]) for (const sz of [-0.45, 0.45]) add(box(0.08, 0.76, 0.08), M.woodDark, sx, 0.38, sz, desk);
  add(tbox(0.8, 0.7, 1.0, 1), M.woodDark, 0.85, 0.38, 0, desk);
  add(box(0.9, 0.55, 0.05), M.black, -0.2, 1.2, -0.3, desk); const screen = add(box(0.82, 0.47, 0.02), M.screen, -0.2, 1.2, -0.27, desk, { cast: false });
  add(box(0.08, 0.3, 0.08), M.black, -0.2, 0.95, -0.32, desk); add(box(0.6, 0.03, 0.2), M.grey, -0.2, 0.845, 0.1, desk);
  for (let i = 0; i < 6; i++) { const p = add(box(0.3, 0.012, 0.4), M.paper, 0.75 + (r() - 0.5) * 0.05, 0.84 + i * 0.013, 0.1, desk, { cast: false }); p.rotation.y = (r() - 0.5) * 0.3; }
  { const g = new THREE.Group(); g.position.set(1.05, 0.83, -0.3); desk.add(g); add(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12), M.green, 0, 0.02, 0, g); const arm = add(box(0.03, 0.45, 0.03), M.green, 0, 0.24, 0, g); arm.rotation.z = 0.3; add(new THREE.ConeGeometry(0.12, 0.16, 12, 1, true), M.green, -0.08, 0.48, 0, g).rotation.z = 2.4; }
  add(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 12), M.red, -0.85, 0.89, 0.15, desk);
  // chair
  { const g = new THREE.Group(); g.position.set(0.6, 0, -3.5); root.add(g); add(box(0.55, 0.08, 0.55), M.black, 0, 0.5, 0, g); add(box(0.55, 0.7, 0.08), M.black, 0, 0.9, -0.25, g); add(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), M.iron, 0, 0.25, 0, g); }
  // bookshelf on the left wall
  { const g = new THREE.Group(); g.position.set(-5.6, 0, -1.2); g.rotation.y = Math.PI / 2; root.add(g);
    add(tbox(2.4, 2.4, 0.5, 1), M.woodDark, 0, 1.2, 0, g);
    const bc = ['#c7352f', '#3d6fb8', '#f0bf3a', '#3f9a5a', '#7a4fa0', '#e8822e', '#f4f2ee'];
    for (let shelf = 0; shelf < 4; shelf++) { add(box(2.3, 0.04, 0.46), M.wood, 0, 0.3 + shelf * 0.55, 0.03, g); let bx = -1.08;
      while (bx < 1.0) { const bw = 0.06 + r() * 0.07, bh = 0.32 + r() * 0.15; const b = add(box(bw, bh, 0.32), colorMat(bc[(r() * bc.length) | 0]), bx + bw / 2, 0.32 + shelf * 0.55 + bh / 2, 0.06, g); if (r() < 0.1) b.rotation.z = 0.25; bx += bw + 0.01; } } }
  // plant, filing cabinet, water cooler, poster, clock, door
  { const g = new THREE.Group(); g.position.set(-4.6, 0, -4.2); root.add(g); add(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), M.orange, 0, 0.25, 0, g);
    for (let i = 0; i < 9; i++) { const l = add(new THREE.SphereGeometry(0.28, 10, 8), i % 2 ? M.leaf : M.leaf2, (r() - 0.5) * 0.6, 0.75 + r() * 0.9, (r() - 0.5) * 0.5, g); l.scale.set(0.6, 1.3, 0.6); } }
  add(tbox(0.7, 1.4, 0.7, 1), M.grey, 2.7, 0.7, -4.4, root); for (let i = 0; i < 3; i++) add(box(0.25, 0.04, 0.03), M.iron, 2.7, 0.35 + i * 0.45, -4.04, root);
  const cooler = new THREE.Group(); cooler.position.set(4.6, 0, -3.8); root.add(cooler);
  add(tbox(0.5, 1.0, 0.5, 1), M.white, 0, 0.5, 0, cooler); const bottle = add(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 14), colorMat('#a8d8f5'), 0, 1.3, 0, cooler, { cast: false });
  const bubbles = []; for (let i = 0; i < 5; i++) bubbles.push(add(new THREE.SphereGeometry(0.035, 8, 6), M.white, 0, 0, 0, cooler, { cast: false }));
  const poster = sign('ZIEL:\nREICH WERDEN', 1.2, 0.9, { bg: '#ffe9a8' }, root); poster.position.set(-5.88, 2.0, 1.2); poster.rotation.y = Math.PI / 2;
  const clock = new THREE.Group(); clock.position.set(0, 2.75, wz + 0.15); root.add(clock);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24), M.white, 0, 0, 0, clock).rotation.x = Math.PI / 2;
  const hour = add(box(0.03, 0.16, 0.02), M.black, 0, 0.07, 0.04, clock), minute = add(box(0.02, 0.24, 0.02), M.black, 0, 0.11, 0.05, clock);
  const door = new THREE.Group(); door.position.set(5.88, 0, 1.5); root.add(door); add(box(0.1, 2.2, 1.0), M.door, 0, 1.1, 0, door); add(new THREE.SphereGeometry(0.05, 8, 6), M.gold, -0.07, 1.05, 0.35, door);
  // ceiling fan hanging from above (ceiling left open for the camera)
  const fan = new THREE.Group(); fan.position.set(0, H - 0.25, -1); root.add(fan); add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), M.iron, 0, 0.25, 0, fan);
  const blades = new THREE.Group(); fan.add(blades); add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), M.iron, 0, 0, 0, blades);
  for (let i = 0; i < 4; i++) { const b = add(box(0.7, 0.02, 0.14), M.wood, Math.cos(i * Math.PI / 2) * 0.4, 0, Math.sin(i * Math.PI / 2) * 0.4, blades); b.rotation.y = -i * Math.PI / 2; }
  // dust motes (3D) in the window light
  const motes = []; for (let i = 0; i < 14; i++) motes.push(add(new THREE.SphereGeometry(0.015, 6, 4), colorMat('#fff6d8'), 0, 0, 0, root, { cast: false }));

  return {
    anchors: { center: [0, 0.6], desk: [0, -1.55], behindDesk: [0.6, -3.2], left: [-2.2, 0.4], right: [2.2, 0.4], door: [4.9, 1.5], window: [-2.7, -4.1], cooler: [4.0, -3.3], shelf: [-4.6, -1.2], front: [0, 2.4] },
    bounds: { x: [-5.6, 5.6], y: [0.45, 3.15], z: [-4.6, 9] },
    update(f) {
      blades.rotation.y = f * 0.22;
      minute.rotation.z = -f * 0.02; hour.rotation.z = -f * 0.0017;
      minute.position.set(Math.sin(f * 0.02) * 0.11, Math.cos(f * 0.02) * 0.11, 0.05); hour.position.set(Math.sin(f * 0.0017) * 0.07, Math.cos(f * 0.0017) * 0.07, 0.04);
      screen.material.emissive.setHSL(0.58, 0.6, 0.18 + 0.04 * Math.sin(f * 0.3));
      bubbles.forEach((b, i) => { const u = (f * 0.012 + i / 5) % 1; b.position.set(Math.sin(i * 2 + u * 6) * 0.08, 1.05 + u * 0.5, 0.05); b.visible = u < 0.95; });
      motes.forEach((m, i) => { const u = (f * 0.002 + i / 14) % 1; m.position.set(-3.5 + (i % 5) * 0.5 + Math.sin(f * 0.02 + i) * 0.2, 0.8 + u * 2.0, -3.6 + (i % 3) * 0.5); });
    },
  };
}
