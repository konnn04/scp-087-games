import * as THREE from 'three';

// Tiny SDF modeller + surface nets. Used for everything organic: people, hands, the face.
const { max, min, abs, sqrt, hypot } = Math;
export class Sdf {
  constructor() { this.ops = []; }
  // op: blend k>0 smooth union, k<0 smooth subtraction. col = [r,g,b]
  add(f, col, k = 0.02, bound = null) { this.ops.push({ f, col, k, bound }); return this; }
  ell(x, y, z, a, b, c, col, k) { return this.add((X, Y, Z) => { X -= x; Y -= y; Z -= z; const q = hypot(X / a, Y / b, Z / c), g = hypot(X / (a * a), Y / (b * b), Z / (c * c)); return g < 1e-6 ? -min(a, b, c) : q * (q - 1) / g; }, col, k); }
  cap(a, b, r1, r2, col, k) { // tapered capsule
    const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l = bx * bx + by * by + bz * bz;
    return this.add((X, Y, Z) => { X -= ax; Y -= ay; Z -= az; const h = max(0, min(1, (X * bx + Y * by + Z * bz) / l)); return hypot(X - bx * h, Y - by * h, Z - bz * h) - (r1 + (r2 - r1) * h); }, col, k);
  }
  box(x, y, z, a, b, c, r, col, k, ry = 0) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    return this.add((X, Y, Z) => { X -= x; Y -= y; Z -= z; const u = X * cs - Z * sn, w = X * sn + Z * cs; const p = abs(u) - a + r, q = abs(Y) - b + r, s = abs(w) - c + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; }, col, k);
  }
  eval(x, y, z, c) {
    let d = 1e3; 
    for (const o of this.ops) {
      const e = o.f(x, y, z);
      if (o.k >= 0) { const k = o.k || 1e-4, h = max(0, min(1, 0.5 + 0.5 * (d - e) / k)); d = d + (e - d) * h - k * h * (1 - h); if (c && o.col) { c[0] += (o.col[0] - c[0]) * h; c[1] += (o.col[1] - c[1]) * h; c[2] += (o.col[2] - c[2]) * h; } }
      else { const k = -o.k, h = max(0, min(1, 0.5 - 0.5 * (d + e) / k)); d = d + (-e - d) * h + k * h * (1 - h); if (c && o.col) { c[0] += (o.col[0] - c[0]) * h; c[1] += (o.col[1] - c[1]) * h; c[2] += (o.col[2] - c[2]) * h; } }
    }
    return this.warp ? d + this.warp(x, y, z) : d;
  }
  mesh(lo, hi, h, uvScale = 1.5) {
    const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(1), B = 6;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const c = this.eval(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h);
      const far = abs(c) > B * h * 1.35;
      for (let z = k; z < min(nz, k + B); z++) for (let y = j; y < min(ny, j + B); y++) for (let x = i; x < min(nx, i + B); x++) D[x + nx * (y + ny * z)] = far ? c : this.eval(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], st = [1, nx, nx * ny];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const b = x + nx * (y + ny * z); let m = 0; const v = [];
      for (let q = 0; q < 8; q++) { v[q] = D[b + (q & 1) + (q >> 1 & 1) * nx + (q >> 2) * nx * ny]; if (v[q] < 0) m |= 1 << q; }
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, c = 0;
      for (let q = 0; q < 8; q++) for (let a = 1; a < 8; a <<= 1) if (!(q & a)) { const r = q | a; if ((v[q] < 0) !== (v[r] < 0)) { const t = v[q] / (v[q] - v[r]); sx += (q & 1) + (a === 1 ? t : 0); sy += (q >> 1 & 1) + (a === 2 ? t : 0); sz += (q >> 2) + (a === 4 ? t : 0); c++; } }
      id[b] = P.length / 3; P.push(lo[0] + (x + sx / c) * h, lo[1] + (y + sy / c) * h, lo[2] + (z + sz / c) * h);
    }
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const b = x + nx * (y + ny * z), s = D[b] < 0;
      for (let a = 0; a < 3; a++) { if (s === (D[b + st[a]] < 0)) continue; const u = st[(a + 1) % 3], w = st[(a + 2) % 3], p = id[b], q = id[b - u], r = id[b - u - w], t = id[b - w]; if (p < 0 || q < 0 || r < 0 || t < 0) continue; s ? I.push(p, q, r, p, r, t) : I.push(p, r, q, p, t, r); }
    }
    const V = P.length / 3, N = new Float32Array(V * 3), C = new Float32Array(V * 3), U = new Float32Array(V * 2), e = h * 0.6, c = [0, 0, 0];
    for (let i = 0; i < V; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], d = this.eval(x, y, z, c);
      let a = this.eval(x + e, y, z) - this.eval(x - e, y, z), b = this.eval(x, y + e, z) - this.eval(x, y - e, z), g = this.eval(x, y, z + e) - this.eval(x, y, z - e); const l = 1 / (hypot(a, b, g) || 1); a *= l; b *= l; g *= l;
      N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = g;
      const ao = max(0.25, min(1, 0.35 + 0.65 * this.eval(x + a * h * 5, y + b * h * 5, z + g * h * 5) / (h * 5)));
      C[i * 3] = c[0] * ao; C[i * 3 + 1] = c[1] * ao; C[i * 3 + 2] = c[2] * ao;
      U[i * 2] = (abs(a) > abs(g) ? z : x) * uvScale; U[i * 2 + 1] = y * uvScale;
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(I);
    return G;
  }
}
