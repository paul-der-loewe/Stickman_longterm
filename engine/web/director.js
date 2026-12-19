// Director: wertet die Szenenbeschreibung (scene.js) Frame fuer Frame aus.
// Liefert Kamera, Licht, Schaerfentiefe, Figuren (2D-Karten) und 3D-Effekte fuer jeden Frame.
// Alles ist deterministisch: Frame f kann in beliebiger Reihenfolge gerendert werden (Standbilder, Fortsetzen nach Abbruch).
import SCENE from './scene.js';
import { rick } from './toon.js';
import { M as E, clamp, lerp, lerp3, ramp, blinkAt, q } from './motion.js';

export const FPS = SCENE.fps || 30;
export const WIDTH = SCENE.width || 1920, HEIGHT = SCENE.height || 1080;
export const SHOTS = SCENE.shots;
export const TOTAL = SCENE.frames || (SHOTS[SHOTS.length - 1].b + 1);
export const SETS_USED = [...new Set(SHOTS.map((s) => s.set))];
export const SET_SPACING = 400;
const CAST = SCENE.cast || {};
export const CASTS = CAST;
// Figuren-Sprache: SPEECH[castId] = [[f0, f1], ...], MOUTH = "0123..." (Öffnung pro Frame aus der Lautstärke)
const SPEECH = SCENE.speech || {}, MOUTH = SCENE.mouth || '';
const MOUTH_OPEN = [0, 0.3, 0.65, 1];
const speaking = (who, f) => (SPEECH[who] || []).some(([a, b]) => f >= a && f <= b);
const VFOV = 32, ASPECT = WIDTH / HEIGHT, TAN_H = Math.tan((VFOV / 2) * Math.PI / 180) * ASPECT;

let lastShot = 0;
export const shotAt = (f) => {
  const s = SHOTS[lastShot]; if (s && f >= s.a && f <= s.b) return s;
  const i = SHOTS.findIndex((x) => f >= x.a && f <= x.b); lastShot = i < 0 ? SHOTS.length - 1 : i; return SHOTS[lastShot];
};
const shotIndex = (S) => SHOTS.indexOf(S);

// ---------- light presets ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.4, sun: '#fff1dc', sunI: 2.7, fog: '#cadcf0', fogNear: 60, fogFar: 700,
    skyTop: '#2f7ae8', skyHor: '#bfe0ff', sat: 1.32, gain: '#fffaf2', vig: 0.16, shadowExt: 22 },
  golden: { az: 20, el: 12, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 50, fogFar: 600,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.3, gain: '#fff2e2', vig: 0.26, shadowExt: 22 },
  night: { az: 220, el: 38, sky: '#6a7fc8', ground: '#3a4066', hemi: 1.5, sun: '#c8d4ff', sunI: 2.0, fog: '#3a4c8c', fogNear: 30, fogFar: 300,
    skyTop: '#1d2c6e', skyHor: '#4b62b4', sat: 1.35, bloom: 1.4, gain: '#e8eeff', lift: '#0a0c20', vig: 0.3, shadowExt: 18 },
  interior: { az: 120, el: 55, sky: '#fff4e2', ground: '#b09a80', hemi: 1.75, sun: '#fff0d6', sunI: 2.1, fog: '#f2e6d2', fogNear: 30, fogFar: 200,
    skyTop: '#8fb8e8', skyHor: '#e8f0fa', sat: 1.18, gain: '#fff6ea', vig: 0.18, bloom: 1.3, shadowExt: 12 },
};
export const lightFor = (S) => ({ ...LIGHTS[S.light || 'day'], ...(S.lightOverride || {}) });

// ---------- positions ----------
const setOrigin = (name) => SETS_USED.indexOf(name) * SET_SPACING;
/** resolve a place to world coordinates: anchor name of the set, [x,z] or [x,y,z] in set-local metres */
const place = (S, at, SETS) => {
  const ox = setOrigin(S.set);
  if (Array.isArray(at)) return at.length === 2 ? [at[0] + ox, 0, at[1]] : [at[0] + ox, at[1], at[2]];
  const A = SETS?.[S.set]?.anchors?.[at];
  if (!A) return [ox, 0, 0];
  return A.length === 2 ? [A[0] + ox, 0, A[1]] : [A[0] + ox, A[1], A[2]];
};

// Pre-pass: where every actor starts and ends each shot (positions carry over between shots in the same set).
let PLAN = null, COLLIDE = null;
export const setCollider = (fn) => { COLLIDE = fn; PLAN = null; };
const free = (S, p, who) => COLLIDE ? COLLIDE(S, p, (CAST[who] || {}).size || 1, who) : p;
const plan = (SETS) => {
  if (PLAN) return PLAN;
  PLAN = new Map(); const last = {};
  for (const S of SHOTS) {
    const per = {};
    for (const A of S.actors || []) {
      const key = S.set + ':' + A.who;
      let p0 = free(S, A.at != null ? place(S, A.at, SETS) : last[key] || place(S, 'center', SETS), A.who);
      const walks = [];
      let cur = p0;
      for (const b of [...(A.beats || [])].sort((x, y) => x.f - y.f)) if (b.walkTo != null) {
        const to = free(S, place(S, b.walkTo, SETS), A.who); walks.push({ f0: b.f, f1: b.f + (b.dur || Math.round(Math.hypot(to[0] - cur[0], to[2] - cur[2]) / 1.3 * FPS)), from: cur, to }); cur = to;
      }
      per[A.who] = { p0, walks }; last[key] = cur;
    }
    PLAN.set(S, per);
  }
  return PLAN;
};

// ---------- actors ----------
const ARMBLEND = 5;
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const actorState = (S, A, f, SETS) => {
  const P = plan(SETS).get(S)[A.who], seed = hash(A.who) % 97;
  const st = { expr: A.expr || 'neutral', L: A.L || 'hang', R: A.R || 'hang', propL: A.propL || null, propR: A.propR || null, look: A.look ?? 0, face: A.face || null, pose: A.pose || 'stand' };
  const arm = { L: { prev: st.L, f: -99 }, R: { prev: st.R, f: -99 } };
  let talkUntil = -1, hopF = -99, hopH = 0, squashF = -99, lookSet = A.look != null;
  for (const b of [...(A.beats || [])].sort((x, y) => x.f - y.f)) {
    if (b.f > f) break;
    for (const side of ['L', 'R']) if (b[side] && b[side] !== st[side]) { arm[side] = { prev: st[side], f: b.f }; st[side] = b[side]; }
    for (const k of ['expr', 'propL', 'propR', 'face', 'pose']) if (b[k] !== undefined) st[k] = b[k];
    if (b.look !== undefined) { st.look = b.look; lookSet = true; }
    if (b.talk) talkUntil = b.f + b.talk;
    if (b.hop) { hopF = b.f; hopH = b.hop; }
    if (b.squash) squashF = b.f;
  }
  // position: planted, or walking between waypoints
  let pos = P.p0, walkPhase = null;
  for (const w of P.walks) {
    if (f < w.f0) break;
    if (f >= w.f1) { pos = w.to; continue; }
    const t = (f - w.f0) / (w.f1 - w.f0), e = E.smooth(t);
    pos = lerp3(w.from, w.to, e); walkPhase = ((f - w.f0) / 14) % 1;
    if (st.face == null) st.face = w.to[0] > w.from[0] ? 'right' : 'left';
  }
  const opts = { expr: st.expr, pose: st.pose, propL: st.propL, propR: st.propR, blink: blinkAt(f, seed), headTilt: q(1.6 * Math.sin((f + seed * 5) * 0.037 + 1), 1) };
  for (const side of ['L', 'R']) { const a = arm[side], t = (f - a.f) / ARMBLEND; opts[side] = t < 1 ? { a: a.prev, b: st[side], t: q(E.smooth(t), 2) } : st[side]; }
  // eyes dart unless the scene fixed the gaze
  const dart = Math.floor((f + seed * 3) / (14 + seed % 9));
  opts.look = q(clamp(st.look + (lookSet ? 0 : 0.35 * Math.sin(dart * 2.3 + seed)), -1, 1), 1);
  if (speaking(A.who, f)) {
    // eigene Zeile im Skript: Mund folgt der Lautstärke (leicht geglättet, damit er nicht flackert)
    const lv = MOUTH ? Math.max(+MOUTH[f] || 0, Math.round(((+MOUTH[f - 1] || 0) + (+MOUTH[f + 1] || 0)) / 2.5)) : ((Math.floor(f / 3) + seed) % 3 ? 2 : 0);
    if (lv) opts.talk = MOUTH_OPEN[lv];
    else opts.talk = 0.01;   // kurz zu, aber Sprech-Mund statt Ausdrucks-Mund
  } else if (f < talkUntil) opts.talk = (Math.floor(f / 3) + seed) % 3 === 0 ? 0 : (Math.floor(f / 3) % 2 ? 1 : 0.3);
  if (walkPhase != null) opts.walk = q(walkPhase, 2);
  const flip = st.face === 'left';
  // body life: breathing bob, hop, squash on landing
  let y = pos[1] + 0.006 * Math.sin((f + seed * 11) * 0.11);
  const ht = (f - hopF) / 10; if (ht >= 0 && ht < 1) y += hopH * Math.sin(ht * Math.PI);
  const sq = (f - squashF) / 8; if (sq >= 0 && sq < 1) opts.squash = q(0.12 * Math.sin(sq * Math.PI) * (1 - sq), 2);
  if (ht >= 1 && ht < 1.6) opts.squash = q(0.1 * Math.sin((ht - 1) / 0.6 * Math.PI), 2);
  return { pos: [pos[0], y, pos[2]], opts, flip };
};
const drawFor = (who, opts, wear) => (g) => {
  const c = wear ? { ...(CAST[who] || {}), ...wear } : (CAST[who] || {}); const k = 1.15 * (c.size || 1);   // wear: Kleidung nur in diesem Shot (Helm, Stirnlampe, Lehm ...)
  g.save(); g.translate(300, 975); g.scale(k, k); rick(g, c, opts); g.restore();
};
export const actorsAt = (f, SETS) => {
  const S = shotAt(f), out = [];
  for (const A of S.actors || []) {
    if (A.from != null && f < A.from) continue; if (A.until != null && f > A.until) continue;
    const st = actorState(S, A, f, SETS);
    out.push({ who: A.who, key: A.who + JSON.stringify(st.opts) + (A.wear ? JSON.stringify(A.wear) : ''), draw: drawFor(A.who, st.opts, A.wear), x: st.pos[0], y: st.pos[1], z: st.pos[2], flip: st.flip, ground: 0, s: A.s || 1 });
  }
  return out;
};
const actorPos = (S, who, f, SETS) => { const A = (S.actors || []).find((a) => a.who === who); return A ? actorState(S, A, f, SETS).pos : place(S, 'center', SETS); };

// ---------- camera ----------
// Framing: distance to the subject, height of the look point, camera height above it. Head of an adult ~1.4 m.
const FRAMING = {
  establish: { d: 17, y: 1.0, h: 4.0, dof: 0 }, wide: { d: 9.5, y: 1.1, h: 1.7, dof: 2 }, full: { d: 5.4, y: 1.0, h: 0.5, dof: 6 },
  medium: { d: 3.3, y: 1.25, h: 0.2, dof: 9 }, close: { d: 1.9, y: 1.4, h: 0.05, dof: 12 }, macro: { d: 1.0, y: 0.9, h: 0.25, dof: 14 },
};
const subject = (S, target, f, SETS) => {
  if (target == null) target = (S.actors || []).map((a) => a.who);
  const list = Array.isArray(target) && typeof target[0] === 'string' ? target : [target];
  const pts = list.map((t) => (typeof t === 'string' && (S.actors || []).some((a) => a.who === t)) ? actorPos(S, t, f, SETS) : place(S, t, SETS));
  if (!pts.length) return { c: place(S, 'center', SETS), spread: 0 };
  // Kinder/kleine Figuren: Blickhöhe und Abstand mit der Figurgröße skalieren
  const sizes = list.filter((t) => typeof t === 'string' && (S.actors || []).some((x) => x.who === t)).map((t) => (CAST[t] || {}).size || 1);
  const sz = sizes.length ? Math.max(...sizes) : 1;
  const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const spread = Math.max(0, ...pts.map((p) => Math.hypot(p[0] - c[0], p[2] - c[2]) * 2));
  return { c: [c[0], 0, c[2]], spread, sz };
};
const comp = (S, C, u, f, SETS) => {
  const { c, spread, sz = 1 } = subject(S, C.target, f, SETS);
  const fa = FRAMING[C.from || C.framing || 'medium'], fb = FRAMING[C.to || C.framing || C.from || 'medium'];
  const type = C.type || 'push_in';
  let t = u;
  if (type === 'pull_back') t = u; // from/to already describe the direction
  let d = lerp(fa.d, fb.d, t), y = lerp(fa.y, fb.y, t), h = lerp(fa.h, fb.h, t);
  y *= sz * sz; h *= sz; d *= 0.5 + 0.5 * sz;
  d = Math.max(d, spread * 1.55 / (2 * TAN_H) + 1.0);
  const az0 = C.az ?? 0;
  let az = az0, lateral = 0;
  if (type === 'orbit') az = az0 + lerp(-(C.sweep ?? 30) / 2, (C.sweep ?? 30) / 2, u);
  if (type === 'truck') { const td = C.dist ?? Math.min(1.6, 0.16 * d); lateral = lerp(-td, td, u); }
  if (type === 'crane') h = lerp(C.hFrom ?? -0.4, C.hTo ?? 2.5, u);
  if (type === 'tilt_up') y = lerp(C.yFrom ?? 0.3, fb.y, E.smooth(u));
  if (type === 'static') d *= 1 - 0.05 * u;
  const a = az * Math.PI / 180, right = [Math.cos(a), 0, -Math.sin(a)];
  const thirds = C.thirds === 'left' ? 1 : C.thirds === 'right' ? -1 : 0; // subject on the left third -> look shifts right
  const sh = thirds * d * TAN_H * 0.33;
  const look = [c[0] + right[0] * (lateral + sh), c[1] + y, c[2] + right[2] * (lateral + sh)];
  const pos = [c[0] + Math.sin(a) * d + right[0] * lateral, c[1] + y + h, c[2] + Math.cos(a) * d + right[2] * lateral];
  return { pos, look, fov: VFOV * (C.zoom || 1), roll: C.roll ?? 0, dof: lerp(fa.dof, fb.dof, t), focus: d };
};
const INTRO = 14; // fast eased arrival (~0.45 s), then a slow drift (reference measurement)
// Occlusion: if a non-target actor stands between camera and subject, swing the camera around (once per shot, cached).
const targetIds = (S) => { const t = (S.cam || {}).target; if (t == null) return (S.actors || []).map((a) => a.who); return (Array.isArray(t) ? t : [t]).filter((x) => typeof x === 'string'); };
const occluded = (S, c, f, SETS) => {
  const ids = targetIds(S);
  for (const A of S.actors || []) {
    if (ids.includes(A.who)) continue;
    const p = actorPos(S, A.who, f, SETS), q3 = [p[0], 1.1, p[2]];
    const d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
    const t = ((q3[0] - c.pos[0]) * d[0] + (q3[1] - c.pos[1]) * d[1] + (q3[2] - c.pos[2]) * d[2]) / L2;
    if (t < 0.03 || t > 0.92) continue;
    const dist = Math.hypot(c.pos[0] + d[0] * t - q3[0], (c.pos[1] + d[1] * t - q3[1]) * 0.6, c.pos[2] + d[2] * t - q3[2]);
    if (dist < 0.55) return true;
  }
  return false;
};
const AZFIX = new Map();
let OCC = null; // (setName, from, to) => true, wenn Set-Geometrie die Sichtlinie schneidet (kommt aus main.js)
export const setOccluder = (fn) => { OCC = fn; };
let SOLID = null; export const setSignSolid = (fn) => { SOLID = fn; };
export const originOf = (name) => setOrigin(name);
// Bewertet einen Kamerawinkel: Verdeckungen, abgeschnittene/überlappende Köpfe, Figuren direkt vor der Linse
const camScore = (S, C2, SETS) => {
  const ids = targetIds(S); let sc = 0;
  for (const f of sampleFrames(S)) {
    const u = clamp(0.55 * E.easeOut((f - S.a) / INTRO) + 0.45 * E.smooth((f - S.a) / Math.max(1, S.b - S.a)));
    const c = comp(S, C2, u, f, SETS), B = camBasis(c);
    if (occluded(S, c, f, SETS)) sc += 10;
    const hs = [];
    for (const A of S.actors || []) {
      const p = actorPos(S, A.who, f, SETS), h = headOf(A.who, p), q = project(c, h.c, B), isT = ids.includes(A.who);
      if (!q) { if (isT) sc += 10; continue; }
      const r = h.r / (q[2] * B.tv) / 2, rx = r / ASPECT;
      const inF = q[0] + rx > 0 && q[0] - rx < 1 && q[1] + r > 0 && q[1] - r < 1;
      if (isT) { if (q[0] < 0.05 || q[0] > 0.95 || q[1] < 0.03 || q[1] > 0.95) sc += 8; else if (q[0] - rx < 0 || q[0] + rx > 1) sc += 3; }
      else if (inF && r < 0.35 && (q[0] - rx < 0 || q[0] + rx > 1)) sc += 1;
      if (inF && q[2] < 1.0) sc += 4;
      if (inF && OCC) {
        if (OCC(S.set, c.pos, h.c)) sc += isT ? 8 : 2;
        if (isT && OCC(S.set, c.pos, [p[0], p[1] + (h.c[1] - p[1]) * 0.55, p[2]])) sc += 3;
      }
      if (inF) hs.push({ u: q[0], v: q[1], r, isT });
    }
    for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
      const A = hs[i], Bh = hs[j];
      if (Math.hypot((A.u - Bh.u) * ASPECT, A.v - Bh.v) < 0.75 * (A.r + Bh.r)) sc += A.isT || Bh.isT ? 3 : 1.5;
    }
  }
  return sc;
};
const azFix = (S, SETS) => {
  if (AZFIX.has(S)) return AZFIX.get(S);
  const C = S.cam || {}; let best = 0, bs = Infinity;
  if (!C.lockAz) for (const off of [0, 12, -12, 24, -24, 38, -38, 55, -55]) {
    const sc = camScore(S, { ...C, az: (C.az ?? 0) + off }, SETS) + 0.03 * Math.abs(off);
    if (sc < bs) { bs = sc; best = off; }
    if (sc === 0) break;
  }
  AZFIX.set(S, best); return best;
};
const rawCam = (S, f, SETS) => {
  const C0 = S.cam || {}; const len = Math.max(1, S.b - S.a), k = (f - S.a) / len;
  const off = azFix(S, SETS), C = off ? { ...C0, az: (C0.az ?? 0) + off } : C0;
  const u = clamp(0.55 * E.easeOut((f - S.a) / INTRO) + 0.45 * E.smooth(k));
  return comp(S, C, u, f, SETS);
};
const clampToSet = (S, p, SETS) => {
  const B = SETS?.[S.set]?.boundsFor?.(S) || SETS?.[S.set]?.bounds; if (!B) return p; const ox = setOrigin(S.set);   // boundsFor: Raum des Shots (z. B. Keller ohne Blick in die Stadt)
  return [clamp(p[0], B.x[0] + ox, B.x[1] + ox), clamp(p[1], B.y[0], B.y[1]), clamp(p[2], B.z[0], B.z[1])];
};
const noise = (f, s) => Math.sin(f * 0.031 + s) * 0.6 + Math.sin(f * 0.077 + s * 2.1) * 0.3 + Math.sin(f * 0.19 + s * 3.7) * 0.1;
export const camAt = (f, SETS) => {
  const S = shotAt(f), i = shotIndex(S), prev = SHOTS[i - 1], next = SHOTS[i + 1];
  let c = rawCam(S, f, SETS);
  const cutIn = !prev || prev.set !== S.set || (S.cam && (S.cam.in === 'whip' || S.cam.in === 'cut'));
  if (!cutIn) { // glide in from where the previous shot ended: no hard cut
    const e = E.easeOut((f - S.a) / INTRO);
    if (e < 1) { const p = rawCam(prev, prev.b, SETS); c = { ...c, pos: lerp3(p.pos, c.pos, e), look: lerp3(p.look, c.look, e), fov: lerp(p.fov, c.fov, e), dof: lerp(p.dof, c.dof, e), focus: lerp(p.focus, c.focus, e) }; }
  }
  c.pos = clampToSet(S, c.pos, SETS);
  // whip pan in/out across a set change
  const whipIn = cutIn && prev && (S.cam?.in ?? 'whip') === 'whip' ? 1 - (f - S.a) / 7 : 0;
  const whipOut = next && (next.set !== S.set || next.cam?.in === 'whip') && (next.cam?.in ?? 'whip') === 'whip' ? 1 - (S.b - f) / 6 : 0;
  const w = Math.max(0, whipIn) * -1 + Math.max(0, whipOut);
  if (w) { const d = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]], a = w * w * Math.sign(w) * 0.9, ca = Math.cos(a), sa = Math.sin(a);
    c.look = [c.pos[0] + d[0] * ca - d[1] * sa, c.look[1], c.pos[2] + d[0] * sa + d[1] * ca]; c.motionBlur = Math.abs(w); }
  // handheld drift + gentle roll (never parked)
  const amp = 0.012 * Math.sqrt(c.focus || 3);
  c.pos = [c.pos[0] + amp * noise(f, 1), c.pos[1] + amp * 0.7 * noise(f, 2), c.pos[2] + amp * noise(f, 3)];
  c.roll = (c.roll || 0) + 1.2 * noise(f, 4);
  // impact shakes
  for (const kf of S.kicks || []) { const d = f - kf; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * 0.05 * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll += s * 20; } }
  for (const fl of S.flash || []) { const d = f - fl; if (d >= 0 && d < 6) c.flash = 0.8 * (1 - d / 6); }
  return c;
};
export const dofAt = (f, C) => ({ focus: C.focus || 5, cinf: C.dof ?? 6, near: 1 });


// ---------- Bildschirm-Projektion (für Schilder und Prüfungen) ----------
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const camBasis = (c) => { const fw = norm3(sub3(c.look, c.pos)), rt = norm3(cross3(fw, [0, 1, 0])), up = cross3(rt, fw); return { fw, rt, up, tv: Math.tan((c.fov || VFOV) * Math.PI / 360) }; };
export const project = (c, p, B = camBasis(c)) => { const v = sub3(p, c.pos), z = dot3(v, B.fw); if (z < 0.05) return null;
  return [(dot3(v, B.rt) / (z * B.tv * ASPECT) + 1) / 2, (1 - dot3(v, B.up) / (z * B.tv)) / 2, z]; };
const unproject = (c, u, v, z, B = camBasis(c)) => { const x = (u * 2 - 1) * z * B.tv * ASPECT, y = (1 - v * 2) * z * B.tv;
  return [c.pos[0] + B.fw[0] * z + B.rt[0] * x + B.up[0] * y, c.pos[1] + B.fw[1] * z + B.rt[1] * x + B.up[1] * y, c.pos[2] + B.fw[2] * z + B.rt[2] * x + B.up[2] * y]; };
// Kopf einer Figur: Mitte und Radius in Metern (aus rick.js: Kopfmitte 542 bzw. Kind 407 Einheiten über den Füßen, x1.15x2.25 mm)
export const headOf = (who, p) => { const c = CAST[who] || {}, sz = c.size || 1, k = 1.15 * sz * 0.00225;
  return { c: [p[0], p[1] + (c.kid ? 407 : 542) * k, p[2]], r: 0.27 * sz }; };
const rectOf = (pos, w, h, ry, s) => { const cx = Math.cos(ry) * w * s / 2, cz = -Math.sin(ry) * w * s / 2, hh = h * s / 2;
  return [[pos[0] - cx, pos[1] - hh, pos[2] - cz], [pos[0] + cx, pos[1] - hh, pos[2] + cz], [pos[0] + cx, pos[1] + hh, pos[2] + cz], [pos[0] - cx, pos[1] + hh, pos[2] - cz]]; };
const screenBox = (c, pts, B) => { const q = pts.map((p) => project(c, p, B)); if (q.some((x) => !x)) return null;
  return { x0: Math.min(...q.map((x) => x[0])), x1: Math.max(...q.map((x) => x[0])), y0: Math.min(...q.map((x) => x[1])), y1: Math.max(...q.map((x) => x[1])) }; };
const headBoxes = (S, c, f, SETS, B) => (S.actors || []).map((A) => { const h = headOf(A.who, actorPos(S, A.who, f, SETS)), q = project(c, h.c, B); if (!q) return null;
  const r = h.r / (q[2] * B.tv) / 2; return { who: A.who, x0: q[0] - r / (ASPECT), x1: q[0] + r / ASPECT, y0: q[1] - r * 1.25, y1: q[1] + r }; }).filter(Boolean);
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
// Schild prüfen: ganz im Bild, nicht zu groß, verdeckt keinen Kopf (zu drei Zeitpunkten des Shots)
const signBad = (S, SETS, pos, w, h, ry, s) => { let bad = 0;
  for (const f of sampleFrames(S)) { const c = rawCam(S, f, SETS), B = camBasis(c), r = screenBox(c, rectOf(pos, w, h, ry, s), B);
    if (!r) { bad += 10; continue; }
    if (r.x0 < 0.03 || r.x1 > 0.97 || r.y0 < 0.04 || r.y1 > 0.93) bad += 3;
    if (r.x1 - r.x0 > 0.5) bad += 2;
    for (const hb of headBoxes(S, c, f, SETS, B)) if (hb.x1 > 0 && hb.x0 < 1 && hb.y1 > 0 && hb.y0 < 1 && hit(r, hb)) bad += 2;
    for (const who of targetIds(S)) { if (!(S.actors || []).some((x) => x.who === who)) continue; const p = actorPos(S, who, f, SETS), h = headOf(who, p);
      const bb = screenBox(c, [[p[0] - h.r, p[1] + 0.3 * (h.c[1] - p[1]), p[2]], [p[0] + h.r, h.c[1], p[2]]], B); if (bb && hit(r, bb)) bad += 2; }
    if (OCC && OCC(S.set, c.pos, pos)) bad += 3;
    // Schild darf nicht in einer Figur stecken (auch nicht hinter/vor ihr im Körper)
    const R = rectOf(pos, w, h, ry, s), xs = R.map((q) => q[0]), ys = R.map((q) => q[1]), zs = R.map((q) => q[2]);
    if (SOLID && SOLID(S, xs, ys, zs)) bad += 20;
    for (const A of S.actors || []) { const p = actorPos(S, A.who, f, SETS), hh = headOf(A.who, p), top = hh.c[1] + hh.r * 0.8, rr = 0.3;
      if (Math.min(...xs) < p[0] + rr && Math.max(...xs) > p[0] - rr && Math.min(...zs) < p[2] + rr && Math.max(...zs) > p[2] - rr && Math.min(...ys) < top && Math.max(...ys) > p[1] + 0.1) bad += 5; } }
  return bad; };
const sampleFrames = (S) => { const a = Math.min(S.b, S.a + INTRO + 1); return [a, (S.a + S.b) >> 1, Math.max(a, S.b - 8)]; };
const SIGNPOS = new Map();
const CANDS = [[0.27, 0.2], [0.73, 0.2], [0.5, 0.15], [0.2, 0.36], [0.8, 0.36], [0.27, 0.12], [0.73, 0.12], [0.5, 0.8], [0.2, 0.75], [0.8, 0.75]];
const signPlace = (S, n, e, base, SETS) => {
  const key = S.id + '|' + n; if (SIGNPOS.has(key)) return SIGNPOS.get(key);
  const w = e.w || 1.6, h = e.h || 0.7, ry0 = (e.ry ?? 0) * Math.PI / 180, p0 = [base[0], e.y ?? 2.2, base[2]];
  let best = { pos: p0, ry: ry0, s: 1, bad: e.fixed ? 0 : signBad(S, SETS, p0, w, h, ry0, 1) };
  if (best.bad > 0) {
    const fm = (S.a + S.b) >> 1, c = rawCam(S, fm, SETS), B = camBasis(c), Bd = SETS?.[S.set]?.bounds;
    for (const z0 of [0.92, 0.75, 1.15]) for (const [u, v] of CANDS) {
      const z = Math.max(1.4, (c.focus || 4) * z0), p = unproject(c, u, v, z, B);
      if (Bd && (p[1] < 0.35 || p[1] > (Bd.y[1] + 0.35))) continue;
      const ry = Math.atan2(c.pos[0] - p[0], c.pos[2] - p[2]);
      const s = Math.min(1, 0.3 * 2 * z * B.tv * ASPECT / w);
      const bad = signBad(S, SETS, p, w, h, ry, s);
      if (bad < best.bad) best = { pos: p, ry, s, bad };
      if (!bad) break;
    }
  }
  SIGNPOS.set(key, best); return best;
};

// ---------- 3D effects ----------
const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const fxAt = (f, SETS) => {
  const S = shotAt(f), out = [];
  for (const [n, e] of (S.fx || []).entries()) {
    const t0 = e.f ?? S.a, dur = e.dur ?? 45, t = f - t0;
    if (t < 0 || (e.type !== 'sign' && t > dur + 60)) continue;
    const base = typeof e.at === 'string' && (S.actors || []).some((a) => a.who === e.at) ? actorPos(S, e.at, f, SETS) : place(S, e.at ?? 'center', SETS);
    const parts = [];
    if (e.type === 'coins' || e.type === 'bills' || e.type === 'confetti') {
      const N = e.n ?? 18, slow = e.type === 'coins' ? 1 : 0.35;
      for (let i = 0; i < N; i++) {
        const st = rnd(i, n) * dur * 0.7, tt = (t - st) / FPS; if (tt < 0) continue;
        const r = (e.r ?? 1.2) * Math.sqrt(rnd(i, n + 9)), a = rnd(i, n + 3) * 6.283, x = base[0] + Math.cos(a) * r, z = base[2] + Math.sin(a) * r;
        let y = (e.h ?? 3.2) - 0.5 * 9.8 * slow * tt * tt; const landed = y <= 0.02 + i * 0.002; if (landed) y = 0.02 + i * 0.002;
        const sway = e.type === 'coins' ? 0 : 0.25 * Math.sin(tt * 5 + i);
        parts.push({ pos: [x + sway, y, z], rot: landed ? [0, a, 0] : [tt * 9 + i, tt * 4, tt * 7] });
      }
    } else if (e.type === 'dust') {
      const k = clamp(t / (e.dur ?? 24));
      if (k < 1) for (let i = 0; i < (e.n ?? 8); i++) { const a = i / (e.n ?? 8) * 6.283; parts.push({ pos: [base[0] + Math.cos(a) * (0.2 + k * 0.9), 0.15 + k * 0.5 * rnd(i, 2), base[2] + Math.sin(a) * (0.2 + k * 0.9) * 0.6], s: (0.5 + k * 1.4) * (1 - k) * 1.4 }); }
    } else if (e.type === 'water') {   // Wasser sprudelt aus dem Boden (Fontäne aus Tropfen)
      const N = e.n ?? 30, T = 24;
      if (t <= dur) for (let i = 0; i < N; i++) { const t1 = t - i * T / N; if (t1 < 0) continue; const ph = (t1 % T) / FPS;
        const a = rnd(i, 4) * 6.283, sp = 0.5 + rnd(i, 5) * 0.7, vy = (e.h ?? 3.2) * (0.75 + 0.25 * rnd(i, 6)), y = vy * ph - 4.9 * ph * ph;
        if (y > 0) parts.push({ pos: [base[0] + Math.cos(a) * sp * ph, y + 0.05, base[2] + Math.sin(a) * sp * ph * 0.6], s: 1 }); }
    } else if (e.type === 'sparkle') {
      for (let i = 0; i < (e.n ?? 10); i++) { const a = rnd(i, 5) * 6.283, r = 0.4 + rnd(i, 6) * 0.6, s = Math.max(0, Math.sin((t + i * 7) * 0.25)) * clamp(1 - (t - dur) / 15);
        if (s > 0.02) parts.push({ pos: [base[0] + Math.cos(a) * r, 1.1 + rnd(i, 7) * 1.0, base[2] + Math.sin(a) * r * 0.5], rot: [t * 0.1, t * 0.13 + i, 0], s }); }
    } else if (e.type === 'exclaim' || e.type === 'question') {
      if (t <= dur) parts.push({ pos: [base[0] + 0.15, 1.95 + 0.04 * Math.sin(t * 0.3), base[2]], rot: [0, 0, 0.1 * Math.sin(t * 0.25)], s: E.back(clamp(t / 8)) * (t > dur - 5 ? clamp((dur - t) / 5) : 1) });
    } else if (e.type === 'sign') {
      const k = E.back(clamp(t / 10)), P = signPlace(S, n, e, base, SETS);
      out.push({ type: 'sign', text: e.text, w: e.w, h: e.h, bg: e.bg, fg: e.fg, pos: P.pos, ry: P.ry, s: t < 0 ? 0 : k * P.s });
      continue;
    }
    out.push({ type: e.type, parts });
  }
  return out;
};
