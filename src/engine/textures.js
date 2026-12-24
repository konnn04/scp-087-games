import * as THREE from 'three';

// Tileable value-noise fbm + height->normal. Everything the player touches is generated here.
const P = new Uint8Array(512); { let s = 87; const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const sm = t => t * t * (3 - 2 * t);
export function tnoise(x, y, per) {
  const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
  const a = ((xi % per) + per) % per, b = (a + 1) % per, c = ((yi % per) + per) % per, d = (c + 1) % per;
  const h = (i, j) => P[(P[i & 255] + j) & 255] / 255;
  const p = h(a, c), q = h(b, c), r = h(a, d), s = h(b, d);
  return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
const fbm = (x, y, per, oct) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * tnoise(x + i * 17, y + i * 31, per); n += a; a *= 0.5; x *= 2; y *= 2; per *= 2; } return s / n; };

function build(size, fn, { normal = 2, repeat = 1 } = {}) {
  const N = size, H = new Float32Array(N * N), al = new Uint8ClampedArray(N * N * 4), ro = new Uint8ClampedArray(N * N * 4), no = new Uint8ClampedArray(N * N * 4), o = { h: 0, r: 0, g: 0, b: 0, rough: 1 };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; fn(x / N, y / N, o); H[i] = o.h;
    al[i * 4] = o.r * 255; al[i * 4 + 1] = o.g * 255; al[i * 4 + 2] = o.b * 255; al[i * 4 + 3] = 255;
    ro[i * 4] = 0; ro[i * 4 + 1] = o.rough * 255; ro[i * 4 + 2] = 0; ro[i * 4 + 3] = 255;
  }
  const k = normal * N / 512;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * k * 8, dy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * k * 8, l = 1 / Math.hypot(dx, dy, 1);
    no[i * 4] = (-dx * l * 0.5 + 0.5) * 255; no[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; no[i * 4 + 2] = (l * 0.5 + 0.5) * 255; no[i * 4 + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.repeat.set(repeat, repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(al, true), normalMap: mk(no), roughnessMap: mk(ro) };
}
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export const TEX = {
  concrete: s => build(s, (u, v, o) => {
    const big = fbm(u * 4, v * 4, 4, 5), fine = fbm(u * 64, v * 64, 64, 3), warp = fbm(u * 6 + 3, v * 6, 6, 4);
    const pores = ss(0.78, 0.86, tnoise(u * 150, v * 150, 150)) * ss(0.5, 0.66, big);
    const cr = Math.abs(fbm(u * 5 + warp * 0.6, v * 5 + 9 + warp * 0.6, 5, 4) - 0.5), crack = (1 - ss(0.0, 0.006, cr)) * ss(0.5, 0.62, tnoise(u * 3 + 5, v * 3, 3));
    const trowel = tnoise(u * 7, v * 120, 120) * 0.5;
    o.h = big * 0.16 + fine * 0.05 + trowel * 0.02 - pores * 0.03 - crack * 0.07;
    const c = 0.56 + (big - 0.5) * 0.5 + (fine - 0.5) * 0.16 - pores * 0.17 - crack * 0.24, w = ss(0.5, 0.75, warp);
    o.r = c * mix(1, 0.96, w); o.g = c * mix(0.975, 0.9, w); o.b = c * mix(0.92, 0.79, w);
    o.rough = 0.78 + (fine - 0.5) * 0.25 + pores * 0.1 - ss(0.55, 0.75, big) * 0.2;
  }, { normal: 5 }),
  lino: s => build(s, (u, v, o) => {
    const f = tnoise(u * 180, v * 180, 180), g = tnoise(u * 90 + 7, v * 90, 90), sc = fbm(u * 5, v * 5, 5, 5);
    const ex = Math.min(u * 4 % 1, 1 - u * 4 % 1), ey = Math.min(v * 4 % 1, 1 - v * 4 % 1), seam = 1 - ss(0, 0.012, Math.min(ex, ey));
    const chk = (Math.floor(u * 4) + Math.floor(v * 4)) & 1;
    const c = (chk ? 0.5 : 0.43) + (f > 0.72 ? 0.1 : 0) - (g > 0.75 ? 0.09 : 0) - ss(0.52, 0.8, sc) * 0.12 - seam * 0.2;
    o.r = c * 0.95; o.g = c; o.b = c * 0.9; o.h = -seam * 0.04 + sc * 0.02; o.rough = 0.26 + ss(0.4, 0.75, sc) * 0.4 + seam * 0.3;
  }, { normal: 2 }),
  paint: s => build(s, (u, v, o) => {
    const f = fbm(u * 40, v * 40, 40, 3), b = fbm(u * 4, v * 4, 4, 5), chip = 0.7 * ss(0.7, 0.72, fbm(u * 9, v * 9, 9, 5));
    const by = v * 8 % 1, bx = (u * 4 + (Math.floor(v * 8) & 1) * 0.5) % 1, mort = 1 - ss(0.0, 0.04, Math.min(by, 1 - by) * 0.5) * ss(0, 0.04, Math.min(bx, 1 - bx));
    const c = 0.7 + (b - 0.5) * 0.18 - mort * 0.07 - chip * 0.2; o.r = o.g = o.b = c; o.h = f * 0.03 - mort * 0.07 - chip * 0.02; o.rough = 0.5 + f * 0.2 + chip * 0.3;
  }, { normal: 3 }),
  metal: s => build(s, (u, v, o) => {
    const b = fbm(u * 5, v * 5, 5, 6), st = tnoise(u * 3, v * 256, 256), rust = ss(0.56, 0.7, b);
    const c = 0.46 + st * 0.06 + (b - 0.5) * 0.2; o.r = mix(c, 0.27, rust); o.g = mix(c, 0.15, rust); o.b = mix(c * 0.98, 0.08, rust); o.h = b * 0.05 + rust * 0.05 * tnoise(u * 100, v * 100, 100); o.rough = mix(0.36 + st * 0.12, 0.9, rust);
  }, { normal: 3 }),
  fabric: s => build(s, (u, v, o) => {
    const w = Math.sin(u * Math.PI * 2 * 56) * Math.sin(v * Math.PI * 2 * 56), b = fbm(u * 6, v * 6, 6, 5); const c = 0.72 + w * 0.02 + (b - 0.5) * 0.4; o.r = o.g = o.b = c; o.h = b * 0.12; o.rough = 0.92;
  }, { normal: 3 }),
  skin: s => build(s, (u, v, o) => {
    const b = fbm(u * 5, v * 5, 5, 6), p = tnoise(u * 160, v * 160, 160), vein = 1 - ss(0, 0.035, Math.abs(fbm(u * 6 + b, v * 6, 6, 4) - 0.5));
    const c = 0.72 + (b - 0.5) * 0.45 - p * 0.05; o.r = c * (1 - vein * 0.16); o.g = c * (0.95 - vein * 0.1); o.b = c * (0.88 - vein * 0.02); o.h = p * 0.03 + b * 0.05; o.rough = 0.42 + b * 0.25;
  }, { normal: 2.5 }),
};

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// Flood-lamp cookie: reflector rings, filament hotspot, scratched glass, grille bars.
export function lampCookie() {
  return canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c * 0.98); gr.addColorStop(0, '#d2d2d2'); gr.addColorStop(0.22, '#c0c0c0'); gr.addColorStop(0.45, '#a0a0a0'); gr.addColorStop(0.7, '#6c6c6c'); gr.addColorStop(0.88, '#2c2c2c'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.98, 0, 7); g.fill();
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${i & 1 ? '255,255,255' : '0,0,0'},${0.02 + Math.random() * 0.04})`; g.lineWidth = 2 + Math.random() * 9; g.beginPath(); g.ellipse(c + Math.random() * 14 - 7, c + Math.random() * 14 - 7, c * (0.15 + i / 32), c * (0.15 + i / 32) * (0.94 + Math.random() * 0.1), 0, 0, 7); g.stroke(); }
    g.filter = 'blur(12px)'; g.strokeStyle = 'rgba(0,0,0,.26)'; g.lineWidth = 9; for (const x of [0.33, 0.5, 0.67]) { g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * x, w); g.stroke(); } g.filter = 'none';
  });
}
