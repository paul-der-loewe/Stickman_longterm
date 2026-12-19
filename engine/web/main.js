// Stickman-Langform-Engine: generischer Renderer (16:9). Basis: engine/web/main_template.js aus dem Ricks-Clips-Style-Kit (MIT).
// Unterschied zum Kit: Die Welt ist nicht fest verdrahtet. Sets kommen aus sets/*.js, die Handlung aus director.js,
// der eine Szenenbeschreibung (scene.js, erzeugt aus scene.json) Frame fuer Frame auswertet.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SET_BUILDERS } from './sets/index.js';
import * as D from './director.js';

const W = D.WIDTH, H = D.HEIGHT;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
// Glanz-Look: harter Comic-Glanzpunkt (Sonne) + heller Rand. uSunV/uSunC werden pro Frame gesetzt.
const GLOSS = { uSunV: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color('#ffffff') } };
const toon = (opts = {}, gloss = 0.55, rim = 0.22) => {
  const { emissiveIntensity, ...rest } = opts;
  const m = new THREE.MeshToonMaterial({ gradientMap: grad, ...rest });
  if (emissiveIntensity !== undefined) m.emissiveIntensity = emissiveIntensity;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, GLOSS, { uGloss: { value: gloss }, uRim: { value: rim } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunV; uniform vec3 uSunC; uniform float uGloss; uniform float uRim;')
      .replace('#include <opaque_fragment>', `{ vec3 Vd = normalize(vViewPosition); vec3 Hh = normalize(uSunV + Vd);
        float nh = dot(normal, Hh); outgoingLight += uSunC * uGloss * (smoothstep(0.958, 0.968, nh) * 0.9 + smoothstep(0.86, 0.96, nh) * 0.12);
        float rimF = smoothstep(0.55, 0.75, 1.0 - max(dot(normal, Vd), 0.0)); outgoingLight += outgoingLight * uRim * rimF; }
      #include <opaque_fragment>`);
  };
  return m;
};
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color }, 0.12, 0.15);
// leuchtendes Material (für Neon, Lichterketten): wird durch den Glow-Pass zum Strahlen gebracht
const glowMat = (() => { const cache = {}; return (c, k = 2.6) => cache[c + k] || (cache[c + k] = toon({ color: c, emissive: c, emissiveIntensity: k }, 0, 0)); })();
const M = {
  plank: texM(P.planks(1), 1, 1), beam: texM(P.beam(2), 1, 1), stone: texM(P.stone(4), 1, 1), cobble: texM(P.stone(14, 30, 10, 58, 64, 48), 1, 1),
  brick: texM(P.stone(24, 12, 48, 52, 96, 40), 1, 1), grass: texM(P.grass(6), 1, 1), dirt: texM(P.dirt(7), 1, 1),
  plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1), plaster3: texM(P.plaster(28, 200), 1, 1), roof: texM(P.roof(9), 1, 1), marble: texM(P.marble(10), 1, 1),
  wood: toon({ color: '#9a6638' }, 0.35), woodDark: toon({ color: '#6a4228' }, 0.35), door: toon({ color: '#6a4228' }), iron: toon({ color: '#5a5862' }, 1.0, 0.3),
  glass: toon({ color: '#a8dcff' }, 1.2, 0.35), glassNight: toon({ color: '#ffd77a', emissive: '#ffb030', emissiveIntensity: 1.6 }), lampOn: toon({ color: '#fff2b8', emissive: '#ffcf60', emissiveIntensity: 3.0 }, 0, 0),
  leaf: toon({ color: '#58b03a' }, 0.04), leaf2: toon({ color: '#86c842' }, 0.04), trunk: toon({ color: '#7a5032' }, 0.2), white: toon({ color: '#f8f6f2' }),
  red: toon({ color: '#e23a32' }, 0.8), blue: toon({ color: '#3a7ae0' }, 0.8), yellow: toon({ color: '#ffc72e' }, 0.8), green: toon({ color: '#36b25e' }, 0.8),
  purple: toon({ color: '#8a52c8' }, 0.8), orange: toon({ color: '#ff8a26' }, 0.8), teal: toon({ color: '#22b2aa' }, 0.8), pink: toon({ color: '#f27aa8' }, 0.8),
  gold: toon({ color: '#ffcc4a', emissive: '#6a4400' }, 1.2), paper: toon({ color: '#fbf6e8' }, 0.2), black: toon({ color: '#2a2630' }, 0.9), grey: toon({ color: '#a4a4ae' }, 0.7),
  screen: toon({ color: '#7cc4ff', emissive: '#3a8ad0', emissiveIntensity: 1.4 }), skin: toon({ color: '#f5c9a0' }),
};
const colorMat = (() => { const cache = {}; return (c, gl = 0.6) => cache[c + gl] || (cache[c + gl] = toon({ color: c }, gl)); })();

// ---------- ink / normal-depth contract (unchanged from the kit) ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

// ---------- helpers handed to every set ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** box with world-scaled UVs per face (1 texture tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};
/** flat ground plane with world-scaled UVs */
const ground = (w, d, mat, t = 2, parent = scene, x = 0, y = 0, z = 0) => {
  const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / t, uv.getY(i) * d / t);
  const m = add(g, mat, x, y, z, parent, { cast: false }); m.rotation.x = -Math.PI / 2; return m;
};
/** painted text (signs, labels, posters). Returns a canvas. */
const signCanvas = (text, { bg = '#f6f1e2', fg = '#2e211d', w = 512, h = 256, font = 'Lilita One, Arial Black, sans-serif', border = '#2e211d' } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.lineWidth = h * 0.05; g.strokeStyle = border; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  const lines = String(text).split('\n'); let size = h * 0.62 / lines.length;
  g.font = `${size}px ${font}`; const maxW = Math.max(...lines.map((l) => g.measureText(l).width)); if (maxW > w * 0.86) size *= w * 0.86 / maxW; // auto-fit
  g.font = `${size}px ${font}`; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.1));
  return c;
};
const signMat = (text, opts) => { const t = P.tex(signCanvas(text, opts)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return toon({ map: t }, 0.08, 0.1); };
/** a 3D sign board (inked box with a painted front) */
const sign = (text, w = 1.6, h = 0.7, opts = {}, parent = scene) => {
  const g = new THREE.Group(); parent.add(g);
  const face = signMat(text, { w: 512, h: Math.round(512 * h / w), ...opts });
  const side = colorMat(opts.frame || '#5a3a24');
  add(box(w, h, 0.08), [side, side, side, side, face, side], 0, 0, 0, g);
  return g;
};
const ctx = { THREE, scene, add, box, tbox, ground, toon, texM, colorMat, glowMat, M, P, T, rng: P.rng, sign, signMat, signCanvas, rx };

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- sets: every set used by the scene lives in its own group, far apart on x ----------
const SETS = {};
D.SETS_USED.forEach((name, i) => {
  const build = SET_BUILDERS[name]; if (!build) throw new Error('unknown set: ' + name);
  const g = new THREE.Group(); g.position.set(i * D.SET_SPACING, 0, 0); scene.add(g);
  const api = build({ ...ctx, root: g, seed: 100 + i * 17 }) || {};
  g.visible = false; SETS[name] = { group: g, ...api };
});

// ---------- 3D effects (rule: everything except the characters is real 3D) ----------
const fxRoot = new THREE.Group(); scene.add(fxRoot);
const FXPOOL = {};
const pool = (kind, make, n) => FXPOOL[kind] || (FXPOOL[kind] = Array.from({ length: n }, (_, i) => { const m = make(i); m.visible = false; fxRoot.add(m); return m; }));
const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.025, 20), puffGeo = new THREE.IcosahedronGeometry(0.22, 1), starGeo = new THREE.OctahedronGeometry(0.09, 0);
const FXMAKE = {
  coins: () => pool('coins', () => add(coinGeo, M.gold, 0, 0, 0, fxRoot), 40),
  bills: () => pool('bills', () => add(box(0.32, 0.005, 0.15), colorMat('#8fbf6a'), 0, 0, 0, fxRoot), 30),
  water: () => pool('water', () => add(new THREE.SphereGeometry(0.07, 8, 6), colorMat('#5fb8ff'), 0, 0, 0, fxRoot, { cast: false }), 40),
  dust: () => pool('dust', () => add(puffGeo, colorMat('#efe6d6'), 0, 0, 0, fxRoot, { cast: false }), 24),
  sparkle: () => pool('sparkle', () => add(starGeo, colorMat('#fff3b0'), 0, 0, 0, fxRoot, { cast: false }), 24),
  confetti: () => pool('confetti', (i) => add(box(0.07, 0.005, 0.04), [M.red, M.blue, M.yellow, M.green, M.pink][i % 5], 0, 0, 0, fxRoot, { cast: false }), 60),
  exclaim: () => pool('exclaim', () => { const g = new THREE.Group(); add(box(0.09, 0.32, 0.09), M.red, 0, 0.22, 0, g); add(new THREE.SphereGeometry(0.055, 10, 8), M.red, 0, 0, 0, g); return g; }, 4),
  question: () => pool('question', () => { const g = new THREE.Group(); const t = add(new THREE.TorusGeometry(0.11, 0.035, 8, 20, Math.PI * 1.4), M.blue, 0, 0.3, 0, g); t.rotation.z = -0.9; add(box(0.07, 0.12, 0.07), M.blue, 0, 0.13, 0, g); add(new THREE.SphereGeometry(0.045, 10, 8), M.blue, 0, 0, 0, g); return g; }, 4),
};
const SIGNS = {};
function applyFx(list) {
  for (const k in FXPOOL) for (const m of FXPOOL[k]) m.visible = false;
  for (const k in SIGNS) SIGNS[k].visible = false;
  const used = {};
  for (const e of list) {
    if (e.type === 'sign') {
      const key = e.text + '|' + (e.w || 1.6) + '|' + (e.bg || '');
      if (!SIGNS[key]) SIGNS[key] = sign(e.text, e.w || 1.6, e.h || 0.7, { bg: e.bg, fg: e.fg }, fxRoot);
      const s = SIGNS[key]; s.visible = true; s.position.set(...e.pos); s.rotation.set(0, e.ry || 0, e.rz || 0); s.scale.setScalar(e.s ?? 1);
      continue;
    }
    const items = FXMAKE[e.type] ? FXMAKE[e.type]() : null; if (!items) continue;
    for (const p of e.parts) {
      const i = used[e.type] = (used[e.type] || 0); if (i >= items.length) break; used[e.type]++;
      const m = items[i]; m.visible = true; m.position.set(...p.pos); m.rotation.set(...(p.rot || [0, 0, 0])); m.scale.setScalar(p.s ?? 1);
    }
  }
}

// ---------- cards (2D characters) ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    // characters are UNLIT (faces stay pure white whatever the scene light): MeshBasicMaterial, fog only far away
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    fn(g); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post (ink + grade + depth of field, from the kit) ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const BW4 = W / 4, BH4 = H / 4;
const rtBA = new THREE.WebGLRenderTarget(BW4, BH4, { type: THREE.HalfFloatType }), rtBB = new THREE.WebGLRenderTarget(BW4, BH4, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
// Glow: helle Stellen (über der Schwelle) herausziehen, weich zeichnen, wieder dazugeben
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const brightU = { src: { value: null }, res: { value: new THREE.Vector2(W, H) }, thr: { value: 1.35 } };
const brightScene = fs(new THREE.ShaderMaterial({ uniforms: brightU, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform vec2 res; uniform float thr; varying vec2 vUv;
  void main(){ vec3 a = vec3(0.); for (int x=-1;x<=2;x++) for (int y=-1;y<=2;y++) a += texture2D(src, vUv + vec2(float(x)-.5, float(y)-.5)/res).rgb; a /= 16.;
    float l = max(a.r, max(a.g, a.b)); gl_FragColor = vec4(a * smoothstep(thr, thr + .6, l), 1.); }` }));
const blurU = { src: { value: null }, dir: { value: new THREE.Vector2() } };
const blurScene = fs(new THREE.ShaderMaterial({ uniforms: blurU, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
  void main(){ vec3 a = texture2D(src, vUv).rgb * .227; a += (texture2D(src, vUv + dir*1.38).rgb + texture2D(src, vUv - dir*1.38).rgb) * .316; a += (texture2D(src, vUv + dir*3.23).rgb + texture2D(src, vUv - dir*3.23).rgb) * .07; gl_FragColor = vec4(a, 1.); }` }));
const doBloom = () => {
  brightU.src.value = rtInk.texture; renderer.setRenderTarget(rtBA); renderer.render(brightScene, fsCam);
  for (const r of [1, 2.5, 5]) { blurU.src.value = rtBA.texture; blurU.dir.value.set(r / BW4, 0); renderer.setRenderTarget(rtBB); renderer.render(blurScene, fsCam);
    blurU.src.value = rtBB.texture; blurU.dir.value.set(0, r / BH4); renderer.setRenderTarget(rtBA); renderer.render(blurScene, fsCam); }
};
const dofU = { bloom: { value: rtBA.texture }, bStr: { value: 1.1 }, src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd, bloom; uniform vec2 res; uniform float focus, cinf, near, bStr; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    vec3 gb = texture2D(bloom, vUv).rgb * bStr;
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb + gb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3) + gb, 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s * (1 + (a.stretch || 0)), s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.opacity = a.alpha ?? 1;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  if (!window._warm) { window._warm = 1; window.warmBoxes(); } D.actorsAt(f, SETS);   // Positionsplan (mit Kollisions-Ausweichen) vorher fertig rechnen, er schaltet Sets kurz um
  const S = D.shotAt(f), setName = S.set, SET = SETS[setName];
  for (const k in SETS) SETS[k].group.visible = k === setName;
  if (SET.update) SET.update(f, { light: S.light, shot: S });   // zuerst: Bauphase bestimmt, was die Kamera sieht
  const L = D.lightFor(S, f), C = D.camAt(f, SETS);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  if (SET.update) SET.update(f, { light: S.light, shot: S });
  placeSun(L, new THREE.Vector3(...C.look));
  GLOSS.uSunV.value.copy(skyU.sunDir.value).transformDirection(camera.matrixWorldInverse); GLOSS.uSunC.value.set(L.sun).multiplyScalar(L.gloss ?? 1);
  drawActors(D.actorsAt(f, SETS), camera);
  applyFx(D.fxAt(f, SETS));
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  // ink + grade, then lens
  const Dd = D.dofAt(f, C);
  inkU.px.value = 2.2; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  doBloom(); dofU.bStr.value = L.bloom ?? 1.1;
  dofU.focus.value = Dd.focus; dofU.cinf.value = Dd.cinf; dofU.near.value = Dd.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};

// Prüfer: findet abgeschnittene Köpfe/Schilder, überlappende Köpfe und Figuren hinter Requisiten (ohne zu rendern)
window.checkShots = (from = 0, to = 1e9) => {
  window.warmBoxes(); D.actorsAt(0, SETS);
  const ray = new THREE.Raycaster(), out = [];
  D.SHOTS.forEach((S, i) => {
    if (i < from || i > to) return;
    const issues = new Set(), set = SETS[S.set];
    for (const k in SETS) SETS[k].group.visible = k === S.set;
    const tg = S.cam?.target, tlist = tg == null ? (S.actors || []).map((a) => a.who) : (Array.isArray(tg) ? tg : [tg]).filter((x) => typeof x === 'string');
    const fa = Math.min(S.b, S.a + 15), fm = (S.a + S.b) >> 1;
    for (const f of [fa, fm, Math.max(fa, S.b - 8)]) {
      if (set.update) set.update(f, { light: S.light, shot: S });
      const C = D.camAt(f, SETS);
      camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      applyFx(D.fxAt(f, SETS)); scene.updateMatrixWorld();
      const acts = D.actorsAt(f, SETS), heads = [];
      for (const a of acts) {
        const h = D.headOf(a.who, [a.x, a.y, a.z]), q = D.project(C, h.c); if (!q) continue;
        const r = h.r / (q[2] * Math.tan(C.fov * Math.PI / 360)) / 2, isT = tlist.includes(a.who);
        const H = { who: a.who, u: q[0], v: q[1], r, d: q[2], isT }; heads.push(H);
        const inX = q[0] > -r / 1.78 && q[0] < 1 + r / 1.78, inY = q[1] > -r && q[1] < 1 + r;
        if (isT && !(q[0] > 0.02 && q[0] < 0.98 && q[1] > 0.0 && q[1] < 0.97)) issues.add('ZIEL-KOPF AUSSERHALB ' + a.who);
        else if (inX && inY && (q[0] - r / 1.78 < 0 || q[0] + r / 1.78 > 1) && r < 0.4) issues.add('Kopf am Rand ' + a.who);
        if (q[2] < 1.0 && inX && inY) issues.add('zu nah an Kamera ' + a.who);
        if (inX && inY && q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1) {
          // Sichtlinie zum Gesicht (und Bauch) frei?
          for (const [yy, part] of [[h.c[1], 'Gesicht'], [a.y + (h.c[1] - a.y) * 0.55, 'Körper']]) {
            const tgt = new THREE.Vector3(a.x, yy, a.z), o = camera.position.clone(), dir = tgt.clone().sub(o), dist = dir.length(); dir.normalize();
            ray.set(o, dir); ray.far = dist - 0.25;
            const hits = ray.intersectObjects([set.group, fxRoot], true).filter((x) => x.object.visible && x.object.material && !(x.object.material.transparent && x.object.material.opacity < 0.5));
            const vis = hits.filter((x) => { let o2 = x.object; while (o2) { if (!o2.visible) return false; o2 = o2.parent; } return true; });
            if (vis.length && (isT || part === 'Gesicht')) issues.add(part + ' verdeckt ' + a.who + (vis[0].object.parent === fxRoot || vis[0].object.parent?.parent === fxRoot ? ' (Schild)' : ''));
          }
        }
      }
      for (let x = 0; x < heads.length; x++) for (let y = x + 1; y < heads.length; y++) {
        const A = heads[x], B = heads[y]; if (A.u < 0 || A.u > 1 || B.u < 0 || B.u > 1) continue;
        const du = (A.u - B.u) * 1.78, dv = A.v - B.v; if (Math.hypot(du, dv) < 0.75 * (A.r + B.r)) issues.add('Köpfe überlappen ' + A.who + '/' + B.who);
      }
      for (const e of D.fxAt(f, SETS)) if (e.type === 'sign' && e.s > 0.9) {
        const sg = Object.values(SIGNS).find((m) => m.visible && m.position.distanceTo(new THREE.Vector3(...e.pos)) < 1e-3); if (!sg) continue;
        const bb = new THREE.Box3().setFromObject(sg), cs = [];
        for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) cs.push(new THREE.Vector3(X, Y, Z).project(camera));
        const inside = cs.filter((p) => p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1).length;
        if (inside < 8) issues.add((inside ? 'Schild abgeschnitten ' : 'Schild unsichtbar ') + e.text);
        { const hb = solidBoxes(set.group).find((B) => B.bb.intersectsBox(bb)); if (hb) issues.add('Schild steckt in Gegenstand ' + e.text.replace(/\n/g, ' ') + ' (' + hb.what + ')'); }
      }
    }
    // Kollision: steht eine Figur in einem Gegenstand (Mülltonne, Regal, Wand, Schild)?
    { const f = (S.a + S.b) >> 1; if (set.update) set.update(f, { light: S.light, shot: S }); applyFx(D.fxAt(f, SETS)); scene.updateMatrixWorld(true);
      const boxes = solidBoxes(set.group).concat(solidBoxes(fxRoot, true));
      for (const a of D.actorsAt(f, SETS)) {
        const sc = (D.CASTS[a.who]?.size || 1), fb = new THREE.Box3(new THREE.Vector3(a.x - 0.2 * sc, a.y + 0.15, a.z - 0.12), new THREE.Vector3(a.x + 0.2 * sc, a.y + 1.35 * sc, a.z + 0.12));
        for (const B of boxes) if (fb.intersectsBox(B.bb)) { issues.add('Figur steckt in Gegenstand ' + a.who + ' (' + B.what + ')'); break; } } }
    if (issues.size) out.push(S.id + ': ' + [...issues].join('; '));
  });
  return out;
};
// feste Teile eines Sets als Kästen (ohne Boden, Decke, Flaches an der Wand, Durchsichtiges)
const solidBoxes = (G, signsOnly) => { const out = [];
  G.traverse((o) => { if (!o.isMesh || !o.material) return; let p = o; while (p) { if (!p.visible) return; p = p.parent; }
    if (o.userData.sky || o.userData.ndSkip) return; const m = o.material; if (m.transparent && m.opacity < 0.5) return; if (m.isMeshBasicMaterial && !signsOnly) return;
    const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()); if (bb.isEmpty()) return;
    if (Math.min(sz.x, sz.z) < 0.03 && !signsOnly) return;
    if (signsOnly && Math.max(sz.x, sz.y, sz.z) < 0.3) return;   // Konfetti, Funken   // Poster, Bilder, Fenster
    if (bb.max.y < 0.12 || bb.min.y > 2.2) return;   // Boden / Decke
    if (sz.x > 12 || sz.z > 12) return;   // Boden- und Deckenplatten, Rückwand über die ganze Länge
    const c = bb.getCenter(new THREE.Vector3());
    out.push({ bb, sz, what: (signsOnly ? 'Schild' : 'Teil') + ' bei ' + (c.x - (signsOnly ? 0 : G.position.x)).toFixed(1) + '/' + c.z.toFixed(1) + ' ' + sz.x.toFixed(1) + 'x' + sz.y.toFixed(1) + 'x' + sz.z.toFixed(1) + ' ' + o.geometry.type.replace('Geometry', '') + ' #' + (m.color ? m.color.getHexString() : '') }); });
  return out; };
// Gegenstände, die in einer Wand stecken: node tools/check.mjs ... prüft das für jede Phase eines Sets
window.checkWalls = () => { const out = [], seen = new Set();
  D.SHOTS.forEach((S) => { const key = S.set + '|' + (S.stage ?? '') + '|' + !!S.altKeller + '|' + !!S.hideHole; if (seen.has(key)) return; seen.add(key);
    const set = SETS[S.set]; for (const k in SETS) SETS[k].group.visible = k === S.set; if (set.update) set.update((S.a + S.b) >> 1, { light: S.light, shot: S }); scene.updateMatrixWorld(true);
    const all = solidBoxes(set.group), walls = all.filter((B) => B.sz.y > 2.9 && Math.max(B.sz.x, B.sz.z) > 1.2 && Math.min(B.sz.x, B.sz.z) < 0.7);
    for (const B of all) { if (walls.includes(B) || Math.min(B.sz.x, B.sz.y, B.sz.z) < 0.08) continue;
      for (const W of walls) { const i = B.bb.clone().intersect(W.bb); if (i.isEmpty()) continue; if (Math.min(B.sz.x, B.sz.z) <= 0.25) continue; const d = i.getSize(new THREE.Vector3());   // flach an/in der Wand (Fenster, Balken, Leisten) zählt nicht
        if (Math.min(d.x, d.y, d.z) > 0.08) { out.push(S.set + ': ' + B.what + ' steckt in Wand ' + W.what); break; } } } });
  return [...new Set(out)]; };
{ // Sichtlinien-Test für die Kamera-Wahl im Director
  const rc = new THREE.Raycaster(), va = new THREE.Vector3(), vb = new THREE.Vector3(); let upd = false;
  D.setOccluder((setName, a, b) => {
    if (!upd) { scene.updateMatrixWorld(true); upd = true; }
    const G = SETS[setName]?.group; if (!G) return false;
    va.set(...a); vb.set(...b).sub(va); const dist = vb.length(); vb.normalize(); rc.set(va, vb); rc.far = Math.max(0.01, dist - 0.3);
    return rc.intersectObject(G, true).some((x) => { let o = x.object; if (o.userData.sky || o.userData.ndSkip) return false; const m = o.material; if (m && m.transparent && m.opacity < 0.5) return false;
      while (o && o !== G) { if (!o.visible) return false; o = o.parent; } return true; });
  });
}
// Figuren nie in Gegenständen: Startpunkt und Ziel rücken zum nächsten freien Platz (Mülltonne, Regal, Tisch, Wand)
window.moved = [];
{ const cache = {}, fb = new THREE.Box3(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
  const boxesFor = (S) => { const set = SETS[S.set]; if (!set) return [];
    const key = S.set + '|' + (S.stage ?? '') + '|' + !!S.altKeller + '|' + !!S.hideHole + '|' + !!S.bagger + '|' + (S.wagon || '');
    let boxes = cache[key];
    if (!boxes) { const vis = {}; for (const k in SETS) { vis[k] = SETS[k].group.visible; SETS[k].group.visible = k === S.set; }
      if (set.update) set.update(S.a, { light: S.light, shot: S }); scene.updateMatrixWorld(true);
      boxes = cache[key] = solidBoxes(set.group).map((B) => B.bb);
      for (const k in SETS) SETS[k].group.visible = vis[k]; }   // Sichtbarkeit wiederherstellen (sonst zeigt das nächste Bild das falsche Set)
    return boxes; };
  window.warmBoxes = () => { for (const S of D.SHOTS) boxesFor(S); };
  // Schilder dürfen nicht in Regal, Tisch oder Wand stecken
  const sb = new THREE.Box3();
  D.setSignSolid((S, xs, ys, zs) => { sb.min.set(Math.min(...xs), Math.min(...ys), Math.min(...zs) - 0.05); sb.max.set(Math.max(...xs), Math.max(...ys), Math.max(...zs) + 0.05);
    return boxesFor(S).some((b) => sb.intersectsBox(b)); });
  D.setCollider((S, p, size, who) => {
    const set = SETS[S.set]; if (!set) return p;
    const boxes = boxesFor(S);
    const hit = (x, z) => { fb.set(v0.set(x - 0.26 * size, p[1] + 0.15, z - 0.16), v1.set(x + 0.26 * size, p[1] + 1.35 * size, z + 0.16)); return boxes.some((b) => fb.intersectsBox(b)); };
    if (!hit(p[0], p[2])) return p;
    for (let r = 0.1; r <= 2.0; r += 0.1) for (let i = 0; i < 24; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;   // zuerst nach vorn (zur Kamera)
      const x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r; if (!hit(x, z)) { window.moved.push(S.id + ' ' + who + ' +' + r.toFixed(1) + ' m'); return [x, p[1], z]; } }
    return p; }); }
window.dbg = (ids) => D.SHOTS.filter((S) => ids.includes(S.id)).map((S) => { const out = [S.id];
  for (const f of [S.a + 15, (S.a + S.b) >> 1, S.b - 2]) { const C = D.camAt(f, SETS); out.push(f + ': ' + D.actorsAt(f, SETS).map((a) => { const h = D.headOf(a.who, [a.x, a.y, a.z]), q = D.project(C, h.c); return a.who + (q ? ' u' + q[0].toFixed(2) + ' v' + q[1].toFixed(2) + ' d' + q[2].toFixed(1) : ' hinter'); }).join(', ')); }
  return out.join('\n'); }).join('\n');
window.TOTAL = D.TOTAL;
window.SHOTS = D.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, set: s.set }));
window.ready = true;
