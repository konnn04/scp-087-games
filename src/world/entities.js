import * as THREE from 'three';
import { Sdf } from '../engine/sdf.js';
import { TEX, canvasTex } from '../engine/textures.js';
import { wellify } from './stairwell.js';

const lib = {}; let _sk, _fb; const skinTex = () => _sk ||= TEX.skin(512), fabTex = () => _fb ||= TEX.fabric(512);
export function materials() {
  if (lib.fabric) return lib;
  const v = o => ({ vertexColors: true, ...o });
  lib.fabric = wellify(new THREE.MeshStandardMaterial(v({ ...fabTex(), normalScale: new THREE.Vector2(0.7, 0.7) })), { key: 'f' });
  lib.skin = wellify(new THREE.MeshStandardMaterial(v({ ...skinTex(), normalScale: new THREE.Vector2(0.6, 0.6) })), { key: 's' });
  lib.gloss = wellify(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.12 }), { key: 'o' });
  lib.plastic = wellify(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.55 }), { key: 'k' });
  return lib;
}

// ── SCP-087-1 ────────────────────────────────────────────────
// A human head with the mouth, nostrils and pupils left out.
let faceGeo;
const almond = (s, x, y, z, w, h, k) => { const o = (w * w - h * h) / (2 * h), r = h + o; s.add((X, Y, Z) => { X -= x; Y -= y; return Math.max(Math.hypot(X, Y + o) - r, Math.hypot(X, Y - o) - r, z - Z); }, null, k); };
export function faceSdf() {
  const s = new Sdf(), c = [0.86, 0.82, 0.76], d = [0.5, 0.37, 0.35];
  s.ell(0, 0.034, -0.022, 0.073, 0.094, 0.09, c, 0);                // cranium
  s.ell(0, -0.03, 0.012, 0.0585, 0.085, 0.063, c, 0.04);             // face
  s.ell(0, -0.096, 0.032, 0.026, 0.02, 0.026, c, 0.04);              // chin
  for (const x of [-1, 1]) {
    s.ell(x * 0.044, -0.02, 0.04, 0.021, 0.015, 0.02, c, 0.036);      // cheekbone
    s.ell(x * 0.034, 0.036, 0.056, 0.024, 0.009, 0.012, c, 0.034);    // brow
    s.ell(x * 0.032, 0.008, 0.097, 0.027, 0.019, 0.026, d, -0.026);   // orbit
    s.ell(x * 0.052, -0.06, 0.07, 0.014, 0.03, 0.018, c, -0.04);      // cheek falls in
    s.ell(x * 0.0315, 0.005, 0.0535, 0.0172, 0.0166, 0.0172, d, 0.009); // lids
    s.ell(x * 0.0095, -0.031, 0.077, 0.0075, 0.0068, 0.009, c, 0.01); // closed nostril
  }
  s.cap([0, 0.022, 0.065], [0, -0.026, 0.0875], 0.0058, 0.0088, c, 0.016);
  s.ell(0, -0.066, 0.052, 0.034, 0.026, 0.027, c, 0.036);            // teeth behind the skin
  s.ell(0, -0.0635, 0.0985, 0.024, 0.007, 0.0155, [0.78, 0.69, 0.64], -0.016); // the ghost of a mouth
  for (const x of [-1, 1]) almond(s, x * 0.0315, 0.0048, 0.05, 0.0142, 0.0088, -0.0016);
  return s;
}
let shroudT; export function makeFace({ relief = null, shroud = !relief } = {}) {
  faceGeo ||= faceSdf().mesh([-0.09, -0.13, -0.05], [0.09, 0.14, 0.11], 0.0021, 3.2);
  const G = new THREE.Group();
  if (relief) { const m = new THREE.Mesh(faceGeo, relief); m.castShadow = m.receiveShadow = true; G.add(m); }
  const skin = wellify(new THREE.MeshStandardMaterial({ ...skinTex(), vertexColors: true, color: 0xf4efe6, normalScale: new THREE.Vector2(0.28, 0.28) }), { key: 'face' });
  const base = skin.onBeforeCompile; G.userData.u = { uSelf: { value: 0 } };
  skin.onBeforeCompile = s => { base(s); s.uniforms.uSelf = G.userData.u.uSelf; s.vertexShader = 'varying vec3 vLp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp=position;');
    // back of the head dissolves; uSelf is a faint own visibility that ignores the well (used for distant sightings)
    s.fragmentShader = 'varying vec3 vLp; uniform float uSelf;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '{ float k=smoothstep(-.04,.022,vLp.z)*smoothstep(-.128,-.098,vLp.y); outgoingLight*=k; outgoingLight+=diffuseColor.rgb*uSelf*k*max(0.,normal.z)*(.35+.65*max(0.,normal.y+.4)); }\n#include <opaque_fragment>'); };
  const eye = wellify(new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.09 }), { key: 'eye' }), eb = eye.onBeforeCompile;
  eye.onBeforeCompile = s => { eb(s); s.uniforms.uSelf = G.userData.u.uSelf; s.fragmentShader = 'uniform float uSelf;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(1.2)*uSelf*max(0.,normal.z);\n#include <opaque_fragment>'); };
  const lidMat = wellify(new THREE.MeshStandardMaterial({ color: 0xf4efe6, vertexColors: true, roughness: 0.5 }), { key: 'lid' });
  if (!relief) { const m = new THREE.Mesh(faceGeo, skin); m.castShadow = true; G.add(m); }
  const lids = [], eg = new THREE.SphereGeometry(0.0139, 32, 24), lg = new THREE.SphereGeometry(0.0148, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  { const n = lg.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = 0.5; c[i * 3 + 1] = 0.38; c[i * 3 + 2] = 0.36; } lg.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  for (const x of [-1, 1]) { const e = new THREE.Mesh(eg, eye); e.position.set(x * 0.0315, 0.005, 0.0535); const u = new THREE.Mesh(lg, relief || lidMat); u.position.copy(e.position); G.add(e, u); lids.push(u); }
  G.userData.blink = b => { for (const u of lids) u.rotation.x = -0.86 + b * 1.6; }; // 0 open, 1 shut
  if (shroud) { shroudT ||= canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.97)'); r.addColorStop(0.38, 'rgba(0,0,0,.9)'); r.addColorStop(0.7, 'rgba(0,0,0,.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: shroudT, transparent: true, depthWrite: false })); sp.scale.set(0.62, 0.86, 1); sp.position.set(0, -0.03, -0.06); G.add(sp); G.userData.shroud = sp; }
  G.userData.blink(0); G.scale.setScalar(1.12);
  return G;
}

// ── people ───────────────────────────────────────────────────
function headGeo(kind) {
  const s = new Sdf();
  if (kind === 'hale') {
    const h = [0.045, 0.05, 0.055], k = [0.035, 0.035, 0.038];
    s.ell(0, 0, 0.0, 0.083, 0.115, 0.098, k, 0); s.ell(0, -0.07, 0.035, 0.05, 0.05, 0.055, k, 0.04); s.cap([0, 0.0, 0.08], [0, -0.035, 0.1], 0.01, 0.013, k, 0.02);
    s.ell(0, 0.055, -0.01, 0.118, 0.1, 0.132, h, 0.004); s.box(0, 0.028, 0.03, 0.122, 0.02, 0.105, 0.018, h, 0.02); s.box(0, 0.1, 0.105, 0.028, 0.026, 0.014, 0.006, [0.09, 0.09, 0.09], 0.004);
    for (const x of [-1, 1]) { s.ell(x * 0.105, -0.005, 0, 0.024, 0.045, 0.036, [0.06, 0.06, 0.055], 0.006); s.cap([x * 0.1, -0.03, 0.01], [x * 0.03, -0.112, 0.06], 0.008, 0.008, [0.08, 0.08, 0.07], 0.004); }
    s.cap([0.1, -0.02, 0.02], [0.05, -0.075, 0.1], 0.004, 0.004, k, 0.002); s.ell(0.045, -0.077, 0.1, 0.012, 0.008, 0.008, k, 0.002);
  } else {
    const sk = [0.66, 0.47, 0.38], cap = [0.36, 0.52, 0.56], ms = [0.55, 0.68, 0.74], br = [0.12, 0.08, 0.06];
    s.ell(0, 0.028, -0.018, 0.074, 0.094, 0.09, sk, 0); s.ell(0, -0.032, 0.012, 0.056, 0.082, 0.062, sk, 0.04);
    for (const x of [-1, 1]) { s.ell(x * 0.034, 0.034, 0.057, 0.022, 0.008, 0.012, sk, 0.03); s.ell(x * 0.031, 0.008, 0.097, 0.026, 0.018, 0.025, [0.5, 0.34, 0.28], -0.024); s.ell(x * 0.0305, 0.004, 0.0535, 0.0165, 0.0158, 0.0165, sk, 0.008); s.cap([x * 0.016, 0.033, 0.075], [x * 0.047, 0.036, 0.058], 0.0032, 0.0024, br, 0.004); s.ell(x * 0.074, -0.008, -0.008, 0.009, 0.027, 0.017, sk, 0.01); }
    s.cap([0, 0.02, 0.066], [0, -0.02, 0.084], 0.006, 0.009, sk, 0.016);
    s.ell(0, -0.055, 0.03, 0.0625, 0.05, 0.066, ms, 0.003); s.cap([0, -0.018, 0.082], [0, -0.06, 0.088], 0.017, 0.014, ms, 0.022);  for (const x of [-1, 1]) s.cap([x * 0.052, -0.04, 0.05], [x * 0.078, -0.004, -0.004], 0.0026, 0.0026, ms, 0.002);
    s.ell(0, 0.062, -0.028, 0.085, 0.076, 0.1, cap, 0.004); s.cap([-0.044, 0.056, 0.058], [0.044, 0.056, 0.058], 0.011, 0.011, cap, 0.016); for (const x of [-1, 1]) almond(s, x * 0.0305, 0.004, 0.05, 0.0132, 0.0058, -0.0014);
  }
  s.cap([0, -0.07, -0.02], [0, -0.17, -0.03], 0.052, 0.055, kind === 'hale' ? [0.035, 0.035, 0.038] : [0.62, 0.44, 0.36], 0.03);
  return s.mesh([-0.15, -0.2, -0.16], [0.15, 0.18, 0.14], kind === 'hale' ? 0.0052 : 0.0034, 3);
}
function bodyGeo(kind) {
  const s = new Sdf(), hale = kind === 'hale';
  const A = hale ? [0.055, 0.065, 0.075] : [0.72, 0.73, 0.7], B = hale ? [0.05, 0.055, 0.062] : [0.16, 0.18, 0.22], V = [0.04, 0.045, 0.04], K = [0.03, 0.028, 0.026];
  s.cap([0, 1.02, 0], [0, 1.32, -0.01], 0.145, hale ? 0.165 : 0.15, A, 0); s.ell(0, 1.4, -0.01, hale ? 0.2 : 0.17, 0.085, 0.095, A, 0.06); s.cap([0, 1.42, -0.02], [0, 1.5, -0.025], 0.085, 0.055, A, 0.05); s.ell(0, 0.98, 0, 0.165, 0.1, 0.115, B, 0.03);
  for (const x of [-1, 1]) {
    s.cap([x * 0.095, 0.93, 0], [x * 0.115, 0.5, 0.012], 0.092, 0.066, B, 0.03); s.cap([x * 0.115, 0.5, 0.012], [x * 0.125, 0.12, -0.012], 0.066, 0.05, B, 0.02);
    s.cap([x * 0.125, 0.17, -0.012], [x * 0.125, 0.06, -0.01], 0.056, 0.052, K, 0.008); s.box(x * 0.13, 0.045, 0.045, 0.05, 0.045, 0.135, 0.035, K, 0.03, x * -0.12);
    if (hale) { // thumbs hooked in the vest
      s.cap([x * 0.2, 1.4, -0.01], [x * 0.3, 1.14, -0.035], 0.062, 0.05, A, 0.03); s.cap([x * 0.3, 1.14, -0.035], [x * 0.125, 1.16, 0.17], 0.047, 0.037, A, 0.02); s.ell(x * 0.1, 1.17, 0.185, 0.045, 0.034, 0.03, K, 0.012); for (let f = 0; f < 4; f++) s.cap([x * 0.1, 1.185 - f * 0.018, 0.205], [x * 0.055, 1.178 - f * 0.018, 0.203], 0.0095, 0.0085, K, 0.004);
    } else { // coat arms
      s.cap([x * 0.165, 1.385, -0.01], [x * 0.235, 1.12, -0.02], 0.055, 0.05, A, 0.06); s.cap([x * 0.235, 1.12, -0.02], [x * 0.11, 1.05, 0.21], 0.05, 0.046, A, 0.02); s.cap([x * 0.045, 1.475, 0.045], [x * 0.012, 1.2, 0.158], 0.016, 0.012, [0.6, 0.61, 0.58], 0.004); s.cap([x * 0.03, 1.49, -0.06], [x * 0.055, 1.475, 0.03], 0.018, 0.017, [0.6, 0.61, 0.58], 0.01); s.ell(x * 0.085, 1.045, 0.235, 0.034, 0.026, 0.036, [0.35, 0.45, 0.6], 0.008);
    }
  }
  if (hale) {
    s.box(0, 1.22, 0.012, 0.175, 0.2, 0.15, 0.05, V, 0.01); for (const x of [-0.105, 0, 0.105]) { s.box(x, 1.1, 0.172, 0.044, 0.07, 0.03, 0.012, [0.06, 0.065, 0.055], 0.004); s.box(x, 1.15, 0.18, 0.046, 0.022, 0.03, 0.01, V, 0.003); }
    s.box(0.1, 1.33, 0.155, 0.03, 0.055, 0.02, 0.008, K, 0.003); s.cap([0.115, 1.38, 0.155], [0.12, 1.5, 0.13], 0.005, 0.004, K, 0.002); s.box(-0.09, 1.35, 0.16, 0.05, 0.02, 0.006, 0.004, [0.5, 0.48, 0.42], 0.002);
    s.box(0, 0.98, 0, 0.18, 0.026, 0.13, 0.02, K, 0.004); s.box(0.205, 0.83, 0.01, 0.026, 0.1, 0.05, 0.015, K, 0.006);
  } else { s.add((x, y, z) => { const t = (1.05 - y) / 0.6, r = 0.15 + 0.06 * t; const q = Math.hypot(x / 1.12, z) - r - 0.012 * Math.sin(Math.atan2(z, x) * 9) * Math.max(0, t); return Math.max(q, y - 1.1, 0.5 - y, -(Math.hypot(x / 1.12, z) - r + 0.032)); }, A, 0.02); s.ell(0, 1.43, 0.07, 0.034, 0.075, 0.034, [0.16, 0.2, 0.27], 0.03); s.box(-0.095, 1.27, 0.148, 0.028, 0.04, 0.005, 0.003, [0.75, 0.7, 0.55], 0.002); s.box(0, 0.95, 0.19, 0.0025, 0.26, 0.06, 0.001, [0.3, 0.3, 0.28], -0.003); }
  const fold = (y, a, x) => Math.sin(y * 62 + Math.sin(a * 3 + x * 14) * 2.4) * 0.0032 * (0.5 + 0.5 * Math.sin(y * 11 + a * 2)); s.warp = (x, y, z) => fold(y, Math.atan2(z, x), x);
  return s.mesh([-0.4, -0.01, -0.26], [0.4, 1.56, 0.34], 0.0125, 2);
}
export function makePerson(kind) {
  const m = materials(), G = new THREE.Group(), body = new THREE.Mesh(bodyGeo(kind), m.fabric), head = new THREE.Group(), h = new THREE.Mesh(headGeo(kind), kind === 'hale' ? m.fabric : m.skin);
  head.position.set(0, kind === 'hale' ? 1.63 : 1.61, 0.0); head.add(h);
  if (kind === 'hale') { const g = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 16, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.37, Math.PI * 0.2), m.gloss); g.scale.set(0.93, 1.25, 1.12); g.position.set(0, -0.006, 0.0); head.add(g); }
  else { const iris = wellify(new THREE.MeshStandardMaterial({ roughness: 0.12, map: canvasTex(128, 128, (x, w) => { x.fillStyle = '#d8d2c6'; x.fillRect(0, 0, w, w); const gr = x.createRadialGradient(64, 64, 2, 64, 64, 19); gr.addColorStop(0, '#050403'); gr.addColorStop(0.42, '#050403'); gr.addColorStop(0.5, '#4a3524'); gr.addColorStop(0.9, '#2e2117'); gr.addColorStop(1, '#d8d2c6'); x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 19, 0, 7); x.fill(); }) }), { key: 'ey' }); for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 28, 20, 0, Math.PI, 0, Math.PI), iris); e.position.set(x * 0.0305, 0.004, 0.0535); head.add(e); } }
  for (const o of [body, h]) o.castShadow = o.receiveShadow = true;
  G.add(body, head); G.userData.head = head; G.userData.body = body;
  G.userData.update = (t, look) => { // breathe, shift weight, watch the player
    body.scale.set(1 + Math.sin(t * 1.5) * 0.004, 1, 1 + Math.sin(t * 1.5) * 0.012); G.rotation.z = Math.sin(t * 0.43) * 0.006;
    if (look) { const p = G.worldToLocal(look.clone()); const y = Math.max(-1.1, Math.min(1.1, Math.atan2(p.x, p.z))), x = Math.max(-0.5, Math.min(0.5, -Math.atan2(p.y - 1.64, Math.hypot(p.x, p.z)))); head.rotation.y += (y - head.rotation.y) * 0.05; head.rotation.x += (x - head.rotation.x) * 0.05; }
  };
  return G;
}
// D-9884: sitting against the wall under a foil blanket, face in her knees
const memo = {}; const once = (k, f) => memo[k] ||= f();
export const makeSitter = () => once("sit", _sitter), makeBlanket = () => once("bl", _blanket), makeChild = () => { const c = once("ch", _child); c.userData.head.rotation.set(0, 0, 0); c.userData.face.visible = false; c.rotation.set(0, 0, 0); return c; };
function _sitter() {
  const m = materials(), s = new Sdf(), O = [0.3, 0.1, 0.03], F = [0.4, 0.38, 0.32], H = [0.035, 0.025, 0.02], sk = [0.6, 0.46, 0.4];
  s.ell(0, 0.13, 0, 0.17, 0.13, 0.15, O, 0); s.cap([0, 0.2, -0.02], [0, 0.5, 0.05], 0.14, 0.13, F, 0.06);
  for (const x of [-1, 1]) { s.cap([x * 0.09, 0.12, 0.05], [x * 0.09, 0.44, 0.28], 0.075, 0.058, O, 0.03); s.cap([x * 0.09, 0.44, 0.28], [x * 0.085, 0.07, 0.34], 0.056, 0.042, O, 0.02); s.box(x * 0.085, 0.035, 0.39, 0.042, 0.035, 0.1, 0.028, [0.5, 0.5, 0.48], 0.02); s.cap([x * 0.17, 0.52, 0.05], [x * 0.2, 0.33, 0.2], 0.055, 0.045, F, 0.04); s.cap([x * 0.2, 0.33, 0.2], [x * 0.03, 0.3, 0.38], 0.04, 0.026, O, 0.02); s.ell(x * 0.025, 0.3, 0.385, 0.032, 0.02, 0.018, sk, 0.008); }
  s.add((x, y, z) => { const t = Math.max(0, 0.58 - y), a = Math.atan2(x, z + 0.02), r = 0.16 + t * 0.3 + 0.014 * Math.sin(a * 7 + y * 9) + 0.007 * Math.sin(a * 15 - y * 17); const q = Math.abs(Math.hypot(x * 0.9, z + 0.02) - r) - 0.016; return Math.max(q * 0.7, y - 0.6, -y, z - 0.12); }, F, 0.02);
  s.ell(0, 0.63, 0.17, 0.088, 0.11, 0.1, H, 0.03); s.ell(0, 0.57, 0.21, 0.09, 0.09, 0.08, H, 0.03);
  for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.6; s.cap([Math.sin(a) * 0.08, 0.64, 0.17 + Math.cos(a) * 0.05], [Math.sin(a) * 0.115, 0.38 + 0.03 * Math.sin(i * 5), 0.2 + Math.cos(a) * 0.085], 0.024, 0.011, H, 0.012); }
  const g = new THREE.Mesh(s.mesh([-0.42, -0.01, -0.36], [0.42, 0.8, 0.54], 0.0105, 3), wellify(new THREE.MeshStandardMaterial({ ...fabTex(), vertexColors: true, roughness: 0.62, normalScale: new THREE.Vector2(0.5, 0.5) }), { key: 'sit' }));
  g.castShadow = g.receiveShadow = true; const G = new THREE.Group(); G.add(g); G.userData.update = t => { g.scale.y = 1 + Math.sin(t * 1.1) * 0.006; g.rotation.z = Math.sin(t * 0.7) * 0.012; }; return G;
}
function _blanket() { const s = new Sdf(), F = [0.56, 0.53, 0.44]; s.add((x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), h = 0.05 + 0.035 * Math.sin(a * 5 + r * 9) + 0.025 * Math.sin(x * 31 + z * 17) - r * 0.09; return Math.max((Math.abs(y - h) - 0.013) * 0.6, r - 0.42 - 0.06 * Math.sin(a * 4), -y); }, F, 0); const m = new THREE.Mesh(s.mesh([-0.55, -0.02, -0.55], [0.55, 0.18, 0.55], 0.011, 3), wellify(new THREE.MeshStandardMaterial({ ...fabTex(), vertexColors: true, roughness: 0.5 }), { key: 'bl' })); m.castShadow = m.receiveShadow = true; const G = new THREE.Group(); G.add(m); return G; }
// The source: small, kneeling, facing the wall
function _child() {
  const m = materials(), s = new Sdf(), D = [0.42, 0.38, 0.33], H = [0.03, 0.022, 0.018], sk = [0.6, 0.53, 0.48];
  s.cap([0, 0.12, -0.02], [0, 0.42, 0.02], 0.13, 0.085, D, 0); s.add((x, y, z) => { const t = Math.max(0, 0.36 - y), a = Math.atan2(x, z), r = 0.09 + t * 0.42 + 0.01 * Math.sin(a * 11 + y * 9); return Math.max((Math.hypot(x, z) - r) * 0.75, y - 0.38, -y); }, D, 0.03);
  for (const x of [-1, 1]) { s.cap([x * 0.09, 0.43, 0.02], [x * 0.13, 0.3, 0.08], 0.034, 0.026, D, 0.02); s.cap([x * 0.13, 0.3, 0.08], [x * 0.045, 0.47, 0.15], 0.023, 0.018, sk, 0.012); s.ell(x * 0.04, 0.5, 0.155, 0.022, 0.03, 0.014, sk, 0.01); s.ell(x * 0.06, 0.025, -0.2, 0.03, 0.024, 0.07, sk, 0.01); }
  s.cap([0, 0.42, 0.01], [0, 0.5, 0.03], 0.035, 0.035, sk, 0.02);
  const b = new THREE.Mesh(s.mesh([-0.3, -0.01, -0.3], [0.3, 0.56, 0.3], 0.0085, 3), m.fabric);
  const h = new Sdf(); h.add((x, y, z) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z), rip = 0.0032 * Math.sin(a * 23 + y * 7) + 0.0022 * Math.sin(a * 47 - y * 11); let d;
    if (y > 0.02) d = (Math.hypot(x / 0.098, (y - 0.02) / 0.108, z / 0.106) - 1) * 0.098 - rip; else d = Math.abs(r - 0.092 - (0.02 - y) * 0.1) - 0.013 - rip;
    d = Math.max(d, -Math.max(Math.abs(x) - 0.07 + 0.01 * Math.sin(y * 40), y - 0.088, 0.012 - z)); return Math.max(d * 0.8, -0.25 + 0.03 * Math.sin(a * 9) + 0.02 * Math.sin(a * 25) - y); }, H, 0);
  const hair = new THREE.Mesh(h.mesh([-0.15, -0.31, -0.15], [0.15, 0.15, 0.13], 0.0042, 3), wellify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, color: 0x8a8078 }), { key: 'hair' }));
  const head = new THREE.Group(); head.position.set(0, 0.58, 0.035); head.add(hair); const face = makeFace({ shroud: false }); face.scale.setScalar(0.92); face.position.set(0, -0.012, 0.034); face.visible = false; head.add(face);
  for (const o of [b, hair]) o.castShadow = o.receiveShadow = true; const G = new THREE.Group(); G.add(b, head); G.userData.head = head; G.userData.face = face; G.scale.setScalar(1.12); return G;
}

// ── first-person hands ───────────────────────────────────────
export function makeLampHand() {
  const m = materials(), G = new THREE.Group(), s = new Sdf(), g = [0.13, 0.11, 0.085], o = [0.62, 0.2, 0.045];
  // fist around a horizontal handle (x axis = toward the palm), forearm toward the viewer
  s.ell(0.0, 0.0, 0.0, 0.043, 0.034, 0.05, g, 0); for (let f = 0; f < 4; f++) { const z = -0.036 + f * 0.0235; s.cap([0.018, 0.026, z], [-0.026, 0.024, z], 0.0125, 0.0118, g, 0.005); s.cap([-0.026, 0.024, z], [-0.04, -0.004, z], 0.0118, 0.011, g, 0.004); s.cap([-0.04, -0.004, z], [-0.018, -0.024, z], 0.011, 0.01, g, 0.004); }
  s.cap([0.028, 0.012, -0.03], [0.012, 0.034, -0.066], 0.0145, 0.0125, g, 0.012); s.cap([0.02, -0.004, 0.045], [0.045, -0.03, 0.12], 0.033, 0.037, g, 0.02); s.cap([0.05, -0.036, 0.13], [0.12, -0.11, 0.36], 0.05, 0.062, o, 0.006); s.cap([0.046, -0.031, 0.115], [0.052, -0.038, 0.135], 0.047, 0.05, o, 0.004);
  s.warp = (x, y, z) => z > 0.11 ? Math.sin(z * 95 + x * 40) * 0.0022 : Math.sin(x * 210) * Math.sin(z * 190) * 0.0005;
  const hand = new THREE.Mesh(s.mesh([-0.075, -0.2, -0.1], [0.21, 0.07, 0.4], 0.0052, 7), m.fabric);
  const L = new THREE.Group(), yel = wellify(new THREE.MeshStandardMaterial({ color: 0xa8720f, roughness: 0.42 }), { key: 'y' });
  const lathe = (pts, mat) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 40).rotateX(-Math.PI / 2), mat); L.add(q); return q; };
  lathe([[0, -0.105], [0.03, -0.105], [0.04, -0.095], [0.045, -0.05], [0.066, -0.01], [0.082, 0.03], [0.084, 0.052], [0.078, 0.052]], yel); lathe([[0.079, 0.03], [0.09, 0.032], [0.092, 0.056], [0.085, 0.062], [0.076, 0.058], [0.07, 0.04]], m.plastic); lathe([[0.004, -0.02], [0.03, -0.01], [0.055, 0.02], [0.074, 0.05]], wellify(new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }), { key: 'rf' }));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.077, 32).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x111111 })); glass.position.z = -0.053; L.add(glass);
  for (const z of [-0.06, 0.02]) { const r = new THREE.Mesh(new THREE.TorusGeometry(z < 0 ? 0.072 : 0.046, 0.0025, 8, 40), m.plastic); r.position.z = z; L.add(r); }
  const hc = new THREE.CatmullRomCurve3([[0, 0.055, 0.085], [0, 0.098, 0.07], [0, 0.108, 0.02], [0, 0.108, -0.02], [0, 0.085, -0.035]].map(p => new THREE.Vector3(...p))); L.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 24, 0.0095, 10), m.plastic));
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.02), wellify(new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex(200, 80, (x, w, h) => { x.fillStyle = '#d9d4c2'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1a'; x.font = '700 34px sans-serif'; x.fillText('75 W', 14, 36); x.font = '20px sans-serif'; x.fillText('EXPLORATION IV', 14, 64); }) }), { key: 'lb' })); lab.position.set(0.0, 0.052, 0.052); lab.rotation.set(-Math.PI / 2 + 0.15, 0, 0); L.add(lab);
  L.position.set(0, -0.108, -0.002); hand.position.set(0.006, 0, 0); G.add(L, hand); G.userData.glass = glass; G.userData.lamp = L; G.userData.hand = hand; return G;
}
export function makeOpenHand() { // left hand pressing an LED puck / knocking
  const m = materials(), s = new Sdf(), g = [0.13, 0.11, 0.085], o = [0.62, 0.2, 0.045]; s.box(0, 0, 0.0, 0.042, 0.046, 0.017, 0.016, g, 0);
  for (let f = 0; f < 4; f++) { const x = -0.032 + f * 0.0215, l = [0.05, 0.058, 0.054, 0.042][f]; s.cap([x, 0.04, 0], [x * 1.1, 0.04 + l * 0.6, -0.012], 0.0118, 0.0108, g, 0.006); s.cap([x * 1.1, 0.04 + l * 0.6, -0.012], [x * 1.12, 0.04 + l, -0.034], 0.0108, 0.0092, g, 0.004); }
  s.cap([0.036, -0.02, -0.002], [0.062, 0.016, -0.018], 0.0155, 0.0125, g, 0.012); s.cap([0.062, 0.016, -0.018], [0.058, 0.044, -0.034], 0.0122, 0.0105, g, 0.004); s.cap([0, -0.04, 0.004], [0, -0.09, 0.02], 0.031, 0.035, g, 0.014); s.cap([0, -0.1, 0.02], [-0.09, -0.36, 0.5], 0.046, 0.068, o, 0.005);
  s.warp = (x, y) => y < -0.1 ? Math.sin(y * 95 + x * 40) * 0.0022 : 0; const h = new THREE.Mesh(s.mesh([-0.2, -0.46, -0.06], [0.1, 0.12, 0.6], 0.0058, 7), m.fabric); const G = new THREE.Group(); G.add(h); G.userData.hand = h; return G;
}
