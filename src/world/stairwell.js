import * as THREE from 'three';
import { TEX, canvasTex, tnoise } from '../engine/textures.js';

export const S = { N: 13, RISE: 0.19, RUN: 0.2432, R: 1.5, CEIL: 2.35, DIV: 0.06, OUT: 1.48 };
S.L = S.N * S.RUN; S.H = S.N * S.RISE;
S.HOLE = { u: 0.95, r: 0.42 };

// Shared uniforms: the stairwell swallows light with distance.
export const WELL = { uAbsorb: { value: new THREE.Vector2(2.1, 4.9) }, uTimeW: { value: 0 } };
export function wellify(m, { stains = 0, key = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, WELL);
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vWp; uniform vec2 uAbsorb;
float wh(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float wn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }
` + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (stains ? `
        { float a=wn(vWp*1.3+4.)*.6+wn(vWp*3.1)*.3+wn(vWp*7.)*.1;
          float drip=wn(vec3(vWp.x*5.,vWp.y*.55,vWp.z*5.))*.7+wn(vec3(vWp.x*13.,vWp.y*.8,vWp.z*13.))*.3;
          float wet=smoothstep(.56,.72,drip)*step(abs(vNormal.y),2.);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.40),smoothstep(.45,.75,a)*.8);
          diffuseColor.rgb*=mix(1.,.52,wet); roughnessFactor=mix(roughnessFactor,.34,wet*.75); }` : ''))
      .replace('#include <opaque_fragment>', `
        { float d=distance(vWp,cameraPosition); float a=1.-smoothstep(uAbsorb.x,uAbsorb.y,d); a*=a; outgoingLight*=mix(1.,a,step(-1.62,vWp.z)); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'well' + stains + key;
  return m;
}

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, a) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(a, a, a); return this.p.length / 3 - 1; }
  // grid patch: f(s,t)->[x,y,z,nx,ny,nz,u,v,ao]; flip sets winding
  grid(ns, nt, f, flip) { const b = this.p.length / 3; for (let t = 0; t <= nt; t++) for (let s = 0; s <= ns; s++) this.v(...f(s / ns, t / nt)); for (let t = 0; t < nt; t++) for (let s = 0; s < ns; s++) { const a = b + t * (ns + 1) + s, c = a + 1, d = a + ns + 1, e = d + 1; flip ? this.i.push(a, d, c, c, d, e) : this.i.push(a, c, d, c, e, d); } }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
export const ao = (...ds) => ds.reduce((a, d) => a * (1 - 0.62 * Math.exp(-Math.max(0, d) / 0.13)), 1);
const UV = 0.55; // texture repeats per metre

function landing(g, y, z0, { hole, ceilHole, wall = true, door = false } = {}) {
  const R = S.R, C = S.CEIL;
  // floor / ceiling: radial fan around a centre so a hole can simply be the inner radius
  const disc = (Y, ny, cu, r0, jag) => {
    const T = []; for (let i = 0; i <= 64; i++) T.push(i / 64 * Math.PI * 2 - Math.PI); 
    for (const sx of [-R, R]) T.push(Math.atan2(-cu, sx)); T.sort((a, b) => a - b);
    const bd = a => { const dx = Math.cos(a), du = Math.sin(a), b = cu * du, t = -b + Math.sqrt(b * b - cu * cu + R * R); return du < 0 ? Math.min(t, -cu / du) : t; };
    const b0 = g.p.length / 3, nr = 7;
    T.forEach((a, k) => { const e = bd(a), ri = r0 ? r0 * (1 + jag * (tnoise(a * 4 + 40, 3.3, 64) - 0.5)) : 0; for (let j = 0; j <= nr; j++) { const r = ri + (e - ri) * Math.pow(j / nr, r0 ? 1.6 : 0.8), x = Math.cos(a) * r, u = cu + Math.sin(a) * r; g.v(x, Y, z0 + u, 0, ny, 0, x * UV, u * UV + 0.3, ao(R - Math.hypot(x, u)) * (r0 ? 0.35 + 0.65 * Math.min(1, (r - ri) / 0.1) : 1)); } });
    for (let k = 0; k < T.length - 1; k++) for (let j = 0; j < nr; j++) { const a = b0 + k * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1; ny > 0 ? g.i.push(a, c, b, b, c, d) : g.i.push(a, b, c, b, d, c); }
    if (r0) { // broken edge going into the slab
      const b1 = g.p.length / 3; T.forEach(a => { const ri = r0 * (1 + jag * (tnoise(a * 4 + 40, 3.3, 64) - 0.5)); for (let j = 0; j <= 6; j++) { const w = 1 + 0.12 * (tnoise(a * 6 + 40, j * 1.7, 64) - 0.5) * Math.min(1, j); g.v(Math.cos(a) * ri * w, Y - ny * j * 0.45, z0 + cu + Math.sin(a) * ri * w, -Math.cos(a), 0, -Math.sin(a), a * 0.3, j * 0.25, 0.8 / (1 + j * 0.4)); } });
      for (let k = 0; k < T.length - 1; k++) for (let j = 0; j < 6; j++) { const a = b1 + k * 7 + j, b = a + 1, c = a + 7, d = c + 1; ny > 0 ? g.i.push(a, c, b, b, c, d).valueOf() : g.i.push(a, b, c, b, d, c); }
    }
  };
  disc(y, 1, hole ? S.HOLE.u : 0.6, hole ? S.HOLE.r : 0, 0.35);
  disc(y + C, -1, ceilHole ? S.HOLE.u : 0.6, ceilHole ? S.HOLE.r : 0, 0.35);
  if (!wall) return;
  const arc = (a0, a1, n, yb, yt) => g.grid(n, 10, (s, t) => { const a = a0 + (a1 - a0) * s, x = -Math.cos(a) * R, u = Math.sin(a) * R, Y = yb + (yt - yb) * t; return [x, Y, z0 + u, Math.cos(a), 0, -Math.sin(a), a * R * UV, Y * UV, ao(Y - y, y + C - Y)]; }, true);
  if (!door) arc(0, Math.PI, 36, y, y + C);
  else { const h = Math.asin(0.5 / R); arc(0, Math.PI / 2 - h, 16, y, y + C); arc(Math.PI / 2 + h, Math.PI, 16, y, y + C); arc(Math.PI / 2 - h, Math.PI / 2 + h, 8, y + 2.06, y + C); }
}

// One module = flight k (descending toward local +z, lane x<0) + the landing it arrives at.
function moduleGeo({ steps = 13, smashed, hole, ceilHole } = {}) {
  const g = new Geo(), { L, H, OUT, DIV, CEIL } = S, rise = H / steps, run = L / steps, x0 = -OUT, x1 = -DIV;
  for (let j = 0; j < steps; j++) {
    const yt = -(j + 1) * rise, z = j * run, br = smashed && j < 2;
    if (br) continue;
    const wear = (s) => 0.012 * Math.exp(-Math.pow((s - 0.5) / 0.22, 2)); // decades of feet
    g.grid(10, 1, (s, t) => [x0 + (x1 - x0) * s, yt + rise * (1 - t) - (t < 0.5 ? wear(s) : 0), z + (t < 0.5 ? 0.004 : 0), 0, 0, 1, s * 1.42 * UV, t * rise * UV + j * 0.13, ao(s * 1.42, 1.42 - s * 1.42) * (t > 0.5 ? 0.45 : 1)], true);
    g.grid(10, 3, (s, t) => [x0 + (x1 - x0) * s, yt - (t > 0.9 && j < steps - 1 ? wear(s) : 0), z + run * t + (t === 1 && j < steps - 1 ? 0.004 : 0), 0, 1, 0, s * 1.42 * UV, (z + run * t) * UV, ao(s * 1.42, 1.42 - s * 1.42, t * run)], true);
  }
  if (smashed) { // rubble ramp instead of the first two steps
    g.grid(26, 16, (s, t) => { const x = x0 + (x1 - x0) * s, z = 2 * run * t, n = tnoise(s * 9, t * 5, 64) - 0.5, n2 = tnoise(s * 30, t * 18, 64) - 0.5, e = Math.min(1, t * 8, (1 - t) * 8); return [x, -2 * rise * Math.pow(t, 0.55) + e * (n * 0.13 + n2 * 0.06) - e * 0.06, z, n * 0.8, 1 / Math.hypot(1, n), n2 * 0.9, x * 2, z * 2, 0.6 + n * 0.5]; }, true);
  }
  // sloped side walls
  const wall = (x, nx, flip) => g.grid(14, 10, (s, t) => { const z = L * s, yf = -H * s, Y = yf - 0.25 + (CEIL + 0.25) * t; return [x, Y, z, nx, 0, 0, z * UV + (nx > 0 ? 0.4 : 0), Y * UV, ao((t * (CEIL + 0.25)) - 0.3, CEIL * (1 - t))]; }, flip);
  wall(x0, 1, true); wall(x1, -1, false);
  const nl = Math.hypot(L, H); // sloped ceiling
  g.grid(8, 10, (s, t) => [x0 + (x1 - x0) * s, CEIL - H * t, L * t, 0, -L / nl, -H / nl, (x0 + 1.42 * s) * UV, nl * t * UV, ao(1.42 * s, 1.42 * (1 - s))]);
  // end cap of the dividing wall at both ends
  g.grid(1, 8, (s, t) => { const Y = -H + CEIL * t; return [-DIV + 2 * DIV * s, Y, L, 0, 0, 1, s * 0.1, Y * UV, ao(CEIL * t, CEIL * (1 - t))]; });
  landing(g, -H, L, { hole, ceilHole });
  return g.done();
}
function railGeo() {
  const parts = [], a = new THREE.Vector3(-S.OUT + 0.075, 0.86, 0.12), b = new THREE.Vector3(-S.OUT + 0.075, 0.86 - S.H * (S.L - 0.24) / S.L, S.L - 0.12);
  const curve = new THREE.CurvePath(); curve.add(new THREE.LineCurve3(a.clone().add(new THREE.Vector3(-0.07, 0, 0)), a)); curve.add(new THREE.LineCurve3(a, b)); curve.add(new THREE.LineCurve3(b, b.clone().add(new THREE.Vector3(-0.07, 0, 0))));
  parts.push(new THREE.TubeGeometry(curve, 40, 0.019, 8));
  for (const t of [0.12, 0.5, 0.88]) { const p = a.clone().lerp(b, t); const g = new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6); g.rotateZ(Math.PI / 2); g.translate(p.x - 0.035, p.y - 0.03, p.z); parts.push(g); const f = new THREE.CylinderGeometry(0.03, 0.03, 0.008, 10); f.rotateZ(Math.PI / 2); f.translate(-S.OUT + 0.004, p.y - 0.03, p.z); parts.push(f); }
  return merge(parts);
}
export function merge(list) { // minimal merge (pos/normal/uv)
  const P = [], N = [], U = [], I = []; for (const g of list) { const b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + b); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); return o;
}

export class Stairwell {
  constructor(scene, texSize) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    const c = TEX.concrete(texSize);
    this.concrete = wellify(new THREE.MeshStandardMaterial({ ...c, vertexColors: true, normalScale: new THREE.Vector2(0.8, 0.8) }), { stains: 1 });
    this.metalTex = TEX.metal(512);
    this.railMat = wellify(new THREE.MeshStandardMaterial({ ...this.metalTex, color: 0x8a8580, metalness: 0.55 }), {});
    this.rail = railGeo(); this.variants = {}; this.geo = {}; this.mods = new Map(); this.props = [];
    // landing 0
    const g = new Geo(); landing(g, 0, 0, { door: true });
    const wallX = (x0, x1) => g.grid(8, 10, (s, t) => { const x = x0 + (x1 - x0) * s, Y = S.CEIL * t; return [x, Y, 0, 0, 0, -1, x * UV, Y * UV, ao(Y, S.CEIL - Y, Math.min(x - x0, x1 - x))]; }, true);
    wallX(-S.DIV, S.OUT + 0.03);
    const geo = g.done(); // landing() builds toward +z; mirror for the z<0 side but keep the lane wall
    const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index.array, nWall = 9 * 11, first = p.count - nWall;
    for (let i = 0; i < first; i++) { p.setXYZ(i, -p.getX(i), p.getY(i), -p.getZ(i)); n.setXYZ(i, -n.getX(i), n.getY(i), -n.getZ(i)); }
    this.l0 = new THREE.Mesh(geo, this.concrete); this.l0.receiveShadow = true; this.group.add(this.l0);
    this.shadow = true;
  }
  static side(k) { return k & 1 ? 1 : -1; }
  // local landing/flight space of module k -> world
  toWorld(k, x, y, z, out = new THREE.Vector3()) { const Y = -(k - 1) * S.H + y; return k & 1 ? out.set(x, Y, z) : out.set(-x, Y, S.L - z); }
  // point on landing k: x along the wall, u = distance from the flight edge, h height
  onLanding(k, x, u, h, out = new THREE.Vector3()) { return k === 0 ? out.set(-x, h, -u) : this.toWorld(k, x, -S.H + h, S.L + u, out); }
  yaw(k) { return k & 1 ? 0 : Math.PI; }
  variant(k, v) { this.variants[k] = v; const m = this.mods.get(k); if (m) { this.group.remove(m); this.mods.delete(k); } }
  update(cur) {
    for (let k = Math.max(1, cur - 3); k <= cur + 4; k++) if (!this.mods.has(k)) {
      const v = this.variants[k] || {}, key = JSON.stringify(v), g = this.geo[key] ||= moduleGeo(v), G = new THREE.Group();
      const m = new THREE.Mesh(g, this.concrete), r = new THREE.Mesh(this.rail, this.railMat); m.castShadow = m.receiveShadow = r.castShadow = r.receiveShadow = true; G.add(m, r);
      G.position.set(0, -(k - 1) * S.H, k & 1 ? 0 : S.L); G.rotation.y = this.yaw(k); this.group.add(G); this.mods.set(k, G);
    }
    for (const [k, m] of this.mods) if (k < cur - 4 || k > cur + 5) { this.group.remove(m); this.mods.delete(k); }
    this.l0.visible = cur < 5;
    for (const p of this.props) p.visible = !p.userData.off && Math.abs(p.userData.k - cur) <= 3;
  }
  addProp(k, obj) { obj.userData.k = k; this.props.push(obj); this.scene.add(obj); return obj; }
  removeProp(o) { this.props = this.props.filter(p => p !== o); this.scene.remove(o); }
  clear() { for (const p of this.props) this.scene.remove(p); this.props = []; this.variants = {}; for (const [, m] of this.mods) this.group.remove(m); this.mods.clear(); }
}

// ── set dressing ─────────────────────────────────────────────
export function puddle() {
  const t = canvasTex(256, 256, (g, w) => { const d = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const u = x / w * 2 - 1, v = y / w * 2 - 1, r = Math.hypot(u, v) + (tnoise(x / 26, y / 26, 64) - 0.5) * 0.55 + (tnoise(x / 8, y / 8, 64) - 0.5) * 0.12, a = Math.max(0, Math.min(1, (0.78 - r) * 9)), o = (y * w + x) * 4, e = Math.min(1, Math.max(0, (0.78 - r) * 3)); d.data[o] = 70 - 40 * e; d.data[o + 1] = 26 - 14 * e; d.data[o + 2] = 14 - 8 * e; d.data[o + 3] = a * 245; } g.putImageData(d, 0, 0); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), wellify(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.08, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { key: 'p' }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; const G = new THREE.Group(); G.add(m); return G;
}
export function gouge() { // an arc cut into the curved wall, polished like glass
  const g = new Geo(), R = S.R - 0.004;
  g.grid(40, 8, (s, t) => { const a = Math.PI / 2 - 0.24 + 0.48 * s, w = 0.058 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.02 + 0.001)), 0.6), Y = 1.3 + 0.2 * Math.sin(s * Math.PI * 0.8) - 0.12 * s + (t - 0.5) * 2 * w, q = (t - 0.5) * 2; const nx = Math.cos(a), nz = -Math.sin(a); const c = Math.sqrt(1 - q * q * 0.8); return [-Math.cos(a) * R, Y, Math.sin(a) * R, nx * c, -q * 0.9, nz * c, s, t, 0.25 + 0.75 * Math.abs(q)]; });
  return new THREE.Mesh(g.done(), wellify(new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.04, metalness: 0.25, vertexColors: true, side: THREE.DoubleSide }), { key: 'g' }));
}
export function ledPuck() {
  const G = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.018, 24).rotateX(Math.PI / 2), wellify(new THREE.MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.5 }), { key: 'l' }));
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 10, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.4), new THREE.MeshBasicMaterial({ color: 0x222222 })); lens.position.z = 0.008;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xcfe3ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); halo.scale.setScalar(0.42); halo.position.z = 0.05;
  G.add(body, lens, halo); let tr = 0.76, tg = 0.86, tb = 1; G.userData.set = v => { G.userData.v = v; lens.material.color.setRGB(0.1 + v * 4.2 * tr, 0.1 + v * 4.2 * tg, 0.1 + v * 4.2 * tb); halo.material.opacity = 0.3 * v; };
  G.userData.tint = (r, g, b) => { tr = r; tg = g; tb = b; G.userData.hue = new THREE.Color(r, g, b); halo.material.color.setRGB(r, g, b); G.userData.set(G.userData.v); };
  G.userData.set(0); return G;
}
let _halo; const haloTex = () => _halo ||= canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

// ── hallway above ground ─────────────────────────────────────
export class Hallway {
  constructor(scene, texSize, metalTex) {
    const G = this.group = new THREE.Group(); scene.add(G);
    const z0 = -1.72, LEN = 15, W = 1.3, HT = 2.65, g = new Geo(), f = new Geo(), c = new Geo(); this.len = LEN; this.z0 = z0; this.W = W;
    const lino = new THREE.MeshStandardMaterial({ ...TEX.lino(texSize), vertexColors: true }), paint = new THREE.MeshStandardMaterial({ ...TEX.paint(texSize), vertexColors: true });
    f.grid(12, 60, (s, t) => { const x = -W + 2 * W * s, z = z0 - LEN * t; return [x, 0, z, 0, 1, 0, x * 0.42, z * 0.42, ao(x + W, W - x)]; });
    const wall = (x, nx, flip) => g.grid(60, 24, (s, t) => { const z = z0 - LEN * s, y = HT * t; return [x, y, z, nx, 0, 0, z * 0.5, y * 0.5, ao(y, HT - y)]; }, flip);
    wall(-W, 1); wall(W, -1, true);
    const end = (z, nz, flip, x0, x1, y0) => g.grid(6, 24, (s, t) => { const x = x0 + (x1 - x0) * s, y = y0 + (HT - y0) * t; return [x, y, z, 0, 0, nz, x * 0.5, y * 0.5, ao(y, HT - y, x + W, W - x)]; }, flip);
    end(z0 - LEN, 1, false, -W, W, 0); end(z0, -1, true, -W, -0.5, 0); end(z0, -1, true, 0.5, W, 0); end(z0, -1, true, -0.5, 0.5, 2.06);
    c.grid(12, 60, (s, t) => { const x = -W + 2 * W * s, z = z0 - LEN * t; return [x, HT, z, 0, -1, 0, x, z, ao(x + W, W - x)]; }, true);
    // two-tone institutional paint
    const pg = g.done(), P = pg.attributes.position, C = pg.attributes.color; for (let i = 0; i < P.count; i++) { const a = C.getX(i), y = P.getY(i); const col = y < 1.16 ? [0.30, 0.42, 0.36] : [0.86, 0.83, 0.72]; C.setXYZ(i, a * col[0], a * col[1], a * col[2]); }
    const tile = canvasTex(256, 256, (x, w) => { x.fillStyle = '#c9c6ba'; x.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,55,45,${Math.random() * 0.5})`; x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 2, 1 + Math.random() * 2); } x.strokeStyle = '#8c897e'; x.lineWidth = 5; x.strokeRect(0, 0, w, w); }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(1.6, 1.6);
    const add = (geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = !!cast; G.add(m); return m; };
    add(f.done(), lino); add(pg, paint); add(c.done(), new THREE.MeshStandardMaterial({ map: tile, roughness: 1, vertexColors: true }));
    // door frame + reveal between hallway and well
    const steel = this.steel = new THREE.MeshStandardMaterial({ ...metalTex, color: 0x9aa39c, metalness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x26241f, roughness: 0.6 });
    const box = (w, h, d, x, y, z, mat, cast = true, par = G) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; par.add(m); return m; };
    this.box = box;
    for (const s of [-1, 1]) box(0.08, 2.1, 0.36, s * 0.51, 1.03, -1.59, steel); box(1.1, 0.08, 0.36, 0, 2.09, -1.59, steel); box(0.95, 0.02, 0.36, 0, 0.0, -1.59, steel);
    // side office doors, frosted glass, plates
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.55 }), glass = new THREE.MeshStandardMaterial({ color: 0x0b0e0d, roughness: 0.18 });
    [[-1, -5.2], [1, -7.4], [-1, -10.2], [1, -12.6]].forEach(([s, z], i) => { box(0.05, 2.12, 1.06, s * (W - 0.005), 1.06, z, dark); box(0.05, 2.04, 0.92, s * (W - 0.02), 1.02, z, wood); box(0.02, 0.62, 0.5, s * (W - 0.045), 1.45, z, glass); const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), steel); k.position.set(s * (W - 0.09), 1, z + 0.38); G.add(k); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.09), new THREE.MeshStandardMaterial({ map: canvasTex(128, 56, (x, w, h) => { x.fillStyle = '#1b1b19'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8d3c0'; x.font = '600 34px sans-serif'; x.textAlign = 'center'; x.fillText(['B-114', 'B-115', 'B-116', 'B-117'][i], w / 2, 40); }), roughness: 0.4 })); pl.position.set(s * (W - 0.004), 1.62, z + 0.68); pl.rotation.y = -s * Math.PI / 2; G.add(pl); });
    // skirting, pipes, notice board, trolley/table, mop bucket
    for (const s of [-1, 1]) box(0.02, 0.1, LEN, s * (W - 0.01), 0.05, z0 - LEN / 2, dark, false);
    for (const [x, r] of [[-1.12, 0.045], [-1.0, 0.025]]) { const p = add(new THREE.CylinderGeometry(r, r, LEN, 10).rotateX(Math.PI / 2), steel, true); p.position.set(x, HT - 0.12, z0 - LEN / 2); }
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(768, 486, (x, w, h) => { x.fillStyle = '#7a5b3a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,10' : '190,150,100'},.25)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } const note = (X, Y, W, H, r, c, L) => { x.save(); x.translate(X, Y); x.rotate(r); x.fillStyle = c; x.shadowColor = '#0008'; x.shadowBlur = 8; x.fillRect(0, 0, W, H); x.shadowBlur = 0; x.fillStyle = '#222'; x.font = '600 19px sans-serif'; x.fillText(L[0], 12, 30); x.font = '14px sans-serif'; L.slice(1).forEach((l, i) => x.fillText(l, 12, 56 + i * 20)); x.fillStyle = '#a22'; x.beginPath(); x.arc(W / 2, 8, 5, 0, 7); x.fill(); x.restore(); };
      note(40, 40, 210, 190, -0.03, '#e8e2cf', ['CAMPUS FACILITIES', 'Closet B-113 is out of use.', 'Do not store supplies there.', 'If you hear water hammer in', 'the pipes, this is normal.', 'Do not knock back.']); note(290, 60, 190, 150, 0.04, '#d7dfe2', ['LOST', 'One child\'s glove, red.', 'Nobody has asked for it.']); note(520, 34, 200, 260, -0.015, '#efeada', ['STUDY SCHEDULE', 'Mon  B-114', 'Tue  B-116', 'Wed  moved', 'Thu  moved', 'Fri  cancelled']); note(70, 280, 230, 150, 0.02, '#e9d98c', ['QUIET PLEASE', 'Exams in progress']); note(350, 270, 140, 170, -0.05, '#e8e2cf', ['PIANO', 'lessons', 'ask for room', '087']); }) })); nb.position.set(W - 0.028, 1.55, -4.6); nb.rotation.y = -Math.PI / 2; G.add(nb); box(0.03, 1.03, 1.58, W - 0.008, 1.55, -4.6, wood, false);
    this.table = new THREE.Group(); this.table.position.set(-0.92, 0, -3.1); G.add(this.table); box(0.56, 0.035, 1.05, 0, 0.78, 0, steel, true, this.table); box(0.52, 0.025, 1.0, 0, 0.26, 0, steel, true, this.table); for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.03, 0.78, 0.03, a * 0.25, 0.39, b * 0.49, dark, true, this.table);
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xa88a1c, roughness: 0.45, side: THREE.DoubleSide })); bk.position.set(0.98, 0.15, -2.35); bk.castShadow = true; G.add(bk); const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 8), wood); mop.position.set(1.08, 0.8, -2.28); mop.rotation.set(0.1, 0, -0.17); mop.castShadow = true; G.add(mop);
    // the door, hinged at x=+0.47; faces the hallway, foam faces the well
    this.door = new THREE.Group(); this.door.position.set(0.465, 0, -1.7); G.add(this.door);
    box(0.93, 2.04, 0.05, -0.465, 1.03, 0, new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.55 }), true, this.door);
    box(0.86, 0.3, 0.008, -0.465, 0.22, -0.028, steel, false, this.door); // kick plate
    this.inner = box(0.9, 2.0, 0.02, -0.465, 1.03, 0.034, steel, true, this.door);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.94, 1, 1), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 1, map: canvasTex(256, 512, (x, w, h) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 16; b++) { const q = x.createLinearGradient(a * 32, b * 32, a * 32 + 32, b * 32 + 32); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#777'); q.addColorStop(1, '#222'); x.fillStyle = q; x.fillRect(a * 32, b * 32, 32, 32); } }) })); foam.position.set(-0.465, 1.03, 0.046); foam.visible = false; this.foam = foam; this.door.add(foam);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 12), steel); for (const z of [-0.075, 0.09]) { const k = kn.clone(); k.position.set(-0.85, 1.0, z); this.door.add(k); box(0.07, 0.2, 0.012, -0.85, 1.0, z * 0.45, steel, false, this.door); }
    const lock = box(0.12, 0.2, 0.05, -0.8, 1.28, -0.045, dark, false, this.door); const led = this.lockLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2211 })); led.position.set(-0.8, 1.34, -0.073); this.door.add(led);
    this.sign = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.15), new THREE.MeshStandardMaterial({ roughness: 0.5 })); this.sign.position.set(-0.465, 1.58, -0.028); this.sign.rotation.y = Math.PI; this.door.add(this.sign); this.setLang('en');
    // fluorescent fixtures
    this.tubes = [-3.2, -7, -10.8, -14.6].map((z, i) => { box(0.34, 0.06, 1.25, 0, HT - 0.02, z, steel, false); const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 1.15), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(0, HT - 0.06, z); G.add(m); return m; });
    this.lights = [-3.4, -8.6, -13.6].map(z => { const l = new THREE.PointLight(0xe9f4e4, 7, 9, 1.6); l.position.set(0, HT - 0.35, z); scene.add(l); return l; });
    this.amb = new THREE.HemisphereLight(0xdfeadd, 0x4a4a40, 0.5); scene.add(this.amb); this.level = 1;
  }
  setLang(l) { this.sign.material.map?.dispose(); this.sign.material.map = canvasTex(340, 150, (x, w, h) => { x.fillStyle = '#23312b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cfcab6'; x.lineWidth = 4; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = '#e6e1cd'; x.textAlign = 'center'; x.font = '600 42px "IBM Plex Sans Condensed",sans-serif'; x.fillText(l === 'vi' ? 'KHO LAO CÔNG' : 'JANITORIAL', w / 2, 72); x.font = '26px "IBM Plex Sans Condensed",sans-serif'; x.fillText('B-113', w / 2, 114); }); this.sign.material.needsUpdate = true; }
  update(t, playerZ) {
    const on = this.level;
    this.tubes.forEach((m, i) => { let f = 1; if (i === 1) { const q = Math.sin(t * 2.3) + Math.sin(t * 5.1) * 0.6; f = q > 1.25 ? (Math.sin(t * 61) > 0 ? 0.25 : 1) : 1; } m.material.color.setScalar(on * f * 2.4); if (i < 3) this.lights[i].intensity = on * f * 7; });
    this.amb.intensity = 0.42 * on * Math.min(1, Math.max(0, (-playerZ - 0.9) / 1.4)); // no ambient inside the well
    this.group.visible = this.door.userData.shown !== false;
  }
}
