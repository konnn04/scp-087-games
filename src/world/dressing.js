// Small things left on the landings: the reference set for the repeating landing, paper, writing, doors.
import * as THREE from 'three';
import { S, wellify, merge, ledPuck, puddle, gouge } from './stairwell.js';
import { canvasTex } from '../engine/textures.js';
import { Sdf } from '../engine/sdf.js';

const memo = {}, once = (k, f) => memo[k] ||= f();
const std = (key, o) => once('m' + key, () => wellify(new THREE.MeshStandardMaterial(o), { key: 'd' + key }));
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const FONT = '"IBM Plex Sans Condensed",sans-serif';

// paint or paper on a wall: a plane that faces +z
function decal(key, w, h, px, draw, opaque) {
  const mat = once('t' + key, () => wellify(new THREE.MeshStandardMaterial({ map: canvasTex(px, Math.round(px * h / w), draw), transparent: !opaque, roughness: 0.85, depthWrite: !!opaque, polygonOffset: true, polygonOffsetFactor: -2, side: opaque ? THREE.DoubleSide : THREE.FrontSide }), { key: 'dc' }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; const G = new THREE.Group(); G.add(m); return G;
}
const worn = (g, w, h, n) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.7})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 1 + Math.random() * 4); } g.globalCompositeOperation = 'source-over'; };

export const stencil = (txt, mirror) => decal(`st${txt}${mirror ? 'm' : ''}`, 0.62, 0.42, 512, (g, w, h) => {
  if (mirror) { g.translate(w, 0); g.scale(-1, 1); }
  g.font = `600 ${h * 0.86}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(214,206,182,.92)'; g.fillText(txt, w / 2, h * 0.8); g.clearRect(w * 0.27, 0, 7, h); g.clearRect(w * 0.71, 0, 7, h); worn(g, w, h, 900);
});
export const notice = (lines, key) => decal('no' + key, 0.34, 0.44, 340, (g, w, h) => {
  g.fillStyle = '#d5cfb8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7c1f14'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#7c1f14'; g.textAlign = 'center'; g.font = `600 52px ${FONT}`; lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 62 + 18)); g.fillStyle = 'rgba(70,50,20,.18)'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, 30 * Math.random(), 3);
}, true);
export const marker = (lines, key, w = 1.1, h = 0.62) => decal('mk' + key, w, h, 900, (g, W, H) => {
  g.fillStyle = 'rgba(16,12,10,.93)'; g.textAlign = 'center'; lines.forEach((l, i) => { g.save(); g.translate(W / 2 + (i % 2 ? 14 : -10), H * (i + 0.72) / lines.length); g.rotate((i % 2 ? 1 : -1) * 0.018); g.font = `600 ${H / lines.length * 0.78}px ${FONT}`; g.fillText(l, 0, 0, W * 0.96); g.restore(); }); worn(g, W, H, 500);
});
export const prints = () => decal('hands', 0.9, 0.6, 700, (g, w, h) => {
  for (let i = 0; i < 6; i++) { const s = 40 + Math.random() * 12; g.save(); g.translate(80 + i * 105, h * (0.35 + 0.35 * ((i * 7) % 3) / 2)); g.rotate((i * 1.7 % 1 - 0.5) * 0.9); g.fillStyle = 'rgba(24,17,14,.8)'; g.beginPath(); g.ellipse(0, 0, s * 0.42, s * 0.5, 0, 0, 7); g.fill(); for (let f = 0; f < 5; f++) { g.save(); g.rotate(-0.75 + f * 0.36); g.fillRect(-s * 0.075, -s * (f === 0 ? 0.95 : 1.25), s * 0.15, s * 0.8); g.restore(); } g.restore(); } worn(g, w, h, 1500);
});
export const paper = () => { const G = decal('paper', 0.2, 0.27, 200, (g, w, h) => { g.fillStyle = '#e4dfcf'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; for (let i = 0; i < 15; i++) g.fillRect(20, 28 + i * 15, 60 + ((i * 53) % 100), 3); }, true); G.children[0].castShadow = true; return G; };

export function chair(scale = 1) {
  const g = once('chair', () => merge([box(0.38, 0.03, 0.36, 0, 0.45, 0), box(0.38, 0.2, 0.022, 0, 0.83, -0.19, -0.1), box(0.03, 0.5, 0.03, -0.165, 0.7, -0.175, -0.05), box(0.03, 0.5, 0.03, 0.165, 0.7, -0.175, -0.05), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.03, 0.45, 0.03, a * 0.165, 0.225, b * 0.155)), box(0.3, 0.02, 0.02, 0, 0.2, 0.155), box(0.3, 0.02, 0.02, 0, 0.2, -0.155)]));
  const G = new THREE.Group(); G.add(mesh(g, std('wood', { color: 0x7a5a38, roughness: 0.6 }))); G.scale.setScalar(scale); return G;
}
export function glove() { // a child's glove, red wool
  const g = once('glove', () => { const s = new Sdf(), c = [0.62, 0.045, 0.035]; s.ell(0, 0.013, 0, 0.032, 0.013, 0.038, c, 0); for (let f = 0; f < 4; f++) s.cap([-0.022 + f * 0.015, 0.012, 0.028], [-0.028 + f * 0.019, 0.01, 0.062 + (f === 1 || f === 2 ? 0.01 : 0)], 0.0085, 0.0075, c, 0.004); s.cap([0.026, 0.012, 0], [0.05, 0.01, 0.024], 0.0095, 0.008, c, 0.006); s.box(0, 0.013, -0.046, 0.025, 0.013, 0.016, 0.008, [0.42, 0.03, 0.025], 0.004); s.warp = (x, y, z) => Math.sin(z * 900) * 0.0004; return s.mesh([-0.05, -0.005, -0.07], [0.07, 0.035, 0.09], 0.0034, 4); });
  const G = new THREE.Group(); G.add(mesh(g, std('wool', { vertexColors: true, roughness: 0.95 }))); G.scale.setScalar(1.25); return G;
}
export const drain = eyes => { const G = decal('dr' + !!eyes, 0.36, 0.36, 360, (g, w) => {
  const c = w / 2; g.fillStyle = '#6d6a64'; g.beginPath(); g.arc(c, c, c - 6, 0, 7); g.fill(); g.fillStyle = '#050505'; g.beginPath(); g.arc(c, c, c - 34, 0, 7); g.fill();
  if (eyes) for (const x of [-1, 1]) { const r = g.createRadialGradient(c + x * 44, c, 2, c + x * 44, c, 24); r.addColorStop(0, '#fffdf2'); r.addColorStop(0.7, '#cfc9b8'); r.addColorStop(1, 'rgba(120,90,80,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(c + x * 44, c, 26, 17, 0, 0, 7); g.fill(); }
  g.fillStyle = '#5d5a55'; for (let i = -3; i <= 3; i++) { const l = Math.sqrt((c - 30) ** 2 - (i * 40) ** 2); g.fillRect(c + i * 40 - 6, c - l, 12, l * 2); }
}); G.children[0].rotation.x = -Math.PI / 2; return G; };

export function doorProp() { // the same steel-lined door, set into a landing wall. Faces +z.
  const G = new THREE.Group(), steel = std('steel', { color: 0x7e867f, roughness: 0.5, metalness: 0.35 }), brown = std('door', { color: 0x5b4a3a, roughness: 0.55 });
  G.add(mesh(merge([box(0.09, 2.12, 0.2, -0.5, 1.06, 0), box(0.09, 2.12, 0.2, 0.5, 1.06, 0), box(1.09, 0.09, 0.2, 0, 2.12, 0), box(0.84, 0.28, 0.012, 0, 0.2, 0.052)]), steel), mesh(box(0.91, 2.05, 0.05, 0, 1.045, 0.02), brown));
  const kn = mesh(new THREE.SphereGeometry(0.036, 18, 12), steel); kn.position.set(-0.37, 1, 0.09); G.add(kn);
  const sg = decal('sign', 0.34, 0.15, 340, (x, w, h) => { x.fillStyle = '#23312b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cfcab6'; x.lineWidth = 4; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = '#e6e1cd'; x.textAlign = 'center'; x.font = `600 74px ${FONT}`; x.fillText('B-113', w / 2, 104); }, true); sg.position.set(0, 1.58, 0.05); G.add(sg);
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.016), new THREE.MeshBasicMaterial({ color: 0xffffff })); slit.material.color.setScalar(3.2); slit.position.set(0, 0.012, 0.054); G.add(slit); return G;
}

// ── the landing that repeats ─────────────────────────────────
// Everything here is always the same. An anomaly changes exactly one thing.
export const ANOMALIES = ['number', 'nochair', 'lamp-side', 'sitter', 'turned', 'stain', 'mirror', 'noglove', 'red', 'notice', 'drain', 'prints', 'face', 'two', 'dropped', 'dark', 'gouge', 'nodrain'];
export function dressLanding(dir, k, odd, { makeFace, makeSitter }) {
  const g = dir.g, w = g.well, out = [], floor = (o, x, u, h = 0, ry = 0) => { w.onLanding(k, x, u, h, o.position); o.rotation.y = w.yaw(k) + ry; w.addProp(k, o); out.push(o); return o; };
  const wall = (o, x, h, inset = 0.014) => { dir.hang(k, o, x, h, inset); out.push(o); return o; };
  wall(stencil(odd === 'number' ? '38' : '33', odd === 'mirror'), 0, 1.62, 0.034);
  wall(notice(odd === 'notice' ? ['DO NOT', 'STOP', 'ON THE', 'STAIRS'] : ['DO NOT', 'RUN', 'ON THE', 'STAIRS'], odd === 'notice' ? 'b' : 'a'), -0.78, 1.5);
  const led = dir.led(k, odd === 'lamp-side' ? -0.42 : 0.52, 1.78, odd !== 'dark'); if (odd === 'red') led.userData.tint(1, 0.12, 0.06); out.push(led);
  const seat = (x, u, ry) => { floor(chair(), x, u, 0, ry); return { k, x, u, r: 0.36 }; }, blocks = [];
  if (odd !== 'nochair') blocks.push(seat(0.6, 0.93, odd === 'turned' ? 0.45 : Math.PI + 0.45)); if (odd === 'two') blocks.push(seat(-0.62, 0.95, Math.PI - 0.45));
  if (odd !== 'noglove') floor(glove(), odd === 'dropped' ? 0.1 : 0.6, odd === 'dropped' ? 1.15 : 0.9, odd === 'dropped' || odd === 'nochair' ? 0.002 : 0.466, 2.5);
  if (odd !== 'nodrain') floor(drain(odd === 'drain'), -0.12, 0.72, 0.004);
  if (odd === 'stain') floor(puddle(), -0.3, 0.95, 0.006);
  if (odd === 'prints') wall(prints(), 0.62, 1.05, 0.05);
  if (odd === 'gouge') floor(gouge(), 0, 0);
  if (odd === 'face') { const f = makeFace({ relief: w.concrete }); f.userData.blink(1); f.scale.setScalar(1.34); w.onLanding(k, -0.4, S.R - 0.06, 1.35, f.position); f.rotation.y = w.yaw(k) + Math.PI + 0.27; w.addProp(k, f); out.push(f); }
  if (odd === 'sitter') { const s = makeSitter(); floor(s, -0.25, 1.05, 0, Math.PI); blocks.push({ k, x: -0.25, u: 1.05, r: 0.6 }); }
  return { props: out, blocks };
}
