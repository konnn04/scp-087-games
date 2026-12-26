import * as THREE from 'three';
import { S, Stairwell } from './world/stairwell.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const n1 = (t, s) => Math.sin(t * 1.0 + s) * 0.5 + Math.sin(t * 2.3 + s * 2.1) * 0.3 + Math.sin(t * 4.7 + s * 3.7) * 0.2;

export class Player {
  constructor(cam, set) {
    this.cam = cam; this.set = set; this.pos = new THREE.Vector3(0, 0, -14); this.zone = 'hall'; this.k = 0;
    this.aimY = Math.PI; this.aimP = 0; this.camY = Math.PI; this.camP = 0; this.vY = 0; this.vP = 0; this.lampY = Math.PI; this.lampP = 0; this.lvY = 0; this.lvP = 0;
    this.roll = 0; this.bob = 0; this.bobV = 0; this.lag = new THREE.Vector3(); this.lagV = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.jolt = 0; this.kick = { p: 0, r: 0 };
    this.keys = {}; this.locked = false; this.frozen = false; this.speedMul = 1; this.canRun = true; this.dist = 0; this.stepIdx = -1; this.steps = 0; this.foot = 1; this.t = 0; this.moving = 0; this.doorOpen = true; this.stress = 0; this.onStep = () => { }; this.cine = null; this.eye = 1.52; this.hole = -1; this.gate = null; this.trail = []; this.crouch = 0;
  }
  look(dx, dy) { if (this.frozen && !this.freeLook) return; const s = 0.0021 * this.set.sens; this.aimY -= dx * s; this.aimP = clamp(this.aimP - dy * s * (this.set.invert ? -1 : 1), -1.35, 1.3); }
  teleport(zone, k, x, u, yaw) { this.zone = zone; this.k = k; if (zone === 'hall') this.pos.set(x, 0, u); else { const sd = Stairwell.side(k); this.pos.set(x, -k * S.H, sd > 0 ? S.L + u : -u); } this.aimY = this.camY = this.lampY = yaw; this.aimP = this.camP = this.lampP = 0; this.vel.set(0, 0, 0); this.trail.length = 0; }
  get forward() { return new THREE.Vector3(-Math.sin(this.aimY), 0, -Math.cos(this.aimY)); }
  // yaw that faces down the flight leaving landing k / up the flight that arrived at it
  static downYaw(k) { return k & 1 ? 0 : Math.PI; }
  landingU() { return Stairwell.side(this.k) > 0 ? this.pos.z - S.L : -this.pos.z; }
  move(dx, dz) {
    const p = this.pos; let nx = p.x + dx, nz = p.z + dz;
    if (this.zone === 'hall') {
      if (this.annex) { const A = this.annex; if (A.walk(nx, nz)) { p.x = nx; p.z = nz; } else if (A.walk(nx, p.z)) p.x = nx; else if (A.walk(p.x, nz)) p.z = nz; p.y = 0; return; }
      const inFrame = nz > -1.98;
      if (inFrame && (!this.doorOpen || Math.abs(nx) > 0.3)) { if (p.z <= -1.98) nz = -1.98; else nx = clamp(nx, -0.3, 0.3); }
      if (nz > -1.55) { this.zone = 'L'; this.k = 0; } else { nx = clamp(nx, -1.02, 1.02); nz = Math.max(nz, -16.4); if (nx < -0.42 && nz > -3.85 && nz < -2.35) { if (p.x >= -0.42) nx = -0.42; else nz = p.z; } for (const b of this.bodies || []) { const ex = nx - b.x, ez = nz - b.z, d = Math.hypot(ex, ez); if (d < 0.5) { nx = b.x + ex / d * 0.5; nz = b.z + ez / d * 0.5; } } }
      p.x = nx; p.z = nz; p.y = 0; return;
    }
    if (this.zone === 'L') {
      const k = this.k, sd = Stairwell.side(k); let u = sd > 0 ? nz - S.L : -nz;
      const rm = S.R - (this.hole === k ? 0.17 : 0.3), r = Math.hypot(nx, u);
      const atDoor = k === 0 && this.doorOpen && Math.abs(nx) < 0.33 && u > 1;
      if (atDoor) { if (u > 1.56) { this.zone = 'hall'; p.set(nx, 0, -u); return; } nx = clamp(nx, -0.3, 0.3); }
      else if (u > 0 && r > rm) { nx *= rm / r; u *= rm / r; }
      const dd = Math.hypot(nx, u); if (dd < 0.3) { const q = 0.3 / (dd || 1e-3); nx *= q; u *= q; if (u < 0 && u > -0.05) u = 0; }
      if (this.hole === k) { const hx = nx, hu = u - S.HOLE.u, h = Math.hypot(hx, hu), m = S.HOLE.r + 0.06; if (h < m) { nx = hx / h * m; u = S.HOLE.u + hu / h * m; } }
      for (const b of this.blocks || []) if (b.k === k) { const ex = nx - b.x, eu = u - b.u, d = Math.hypot(ex, eu); if (d < b.r) { nx = b.x + ex / d * b.r; u = b.u + eu / d * b.r; } }
      if (u < 0) {
        const xl = k & 1 ? nx : -nx;
        if (k === 0 && xl < 0) u = 0; // no flight above ground level … (lane is walled)
        else { const down = xl > 0; if (down ? this.gate?.(k) : this.gateUp?.(k)) { u = 0; } else { this.zone = 'F'; this.k = down ? k + 1 : k; this.stepIdx = -1; } }
        if (this.zone === 'F') nx = Math.sign(nx || 1) * clamp(Math.abs(nx), S.DIV + 0.24, S.OUT - 0.3);
      }
      p.x = nx; p.z = sd > 0 ? S.L + u : -u; p.y = -k * S.H; return;
    }
    const k = this.k, sx = k & 1 ? -1 : 1; let t = k & 1 ? nz : S.L - nz;
    nx = sx * clamp(sx * nx, S.DIV + 0.24, S.OUT - 0.3);
    if (this.limit && this.limit.k === k && t > this.limit.t) t = this.limit.t;
    p.x = nx; p.z = k & 1 ? t : S.L - t; p.y = -(k - 1) * S.H - S.H * clamp(t / S.L, 0, 1);
    if (t < 0) { this.zone = 'L'; this.k = k - 1; } else if (t > S.L) this.zone = 'L';
    if (this.zone === 'L') { p.y = -this.k * S.H; }
    const i = Math.floor(t / S.RUN); if (i !== this.stepIdx) { if (this.stepIdx >= 0 || t > 0.02) this.step(true); this.stepIdx = i; }
  }
  step(stairs) { this.foot = -this.foot; this.steps++; const s = this.set.sway; this.bobV -= (stairs ? 0.62 : 0.3) * (0.6 + 0.4 * this.moving); this.vP -= (stairs ? 0.34 : 0.14) * s; this.kick.r += this.foot * (stairs ? 0.016 : 0.009) * s; this.vY += this.foot * 0.10 * s; this.onStep(stairs, this.foot); }
  update(dt) {
    this.t += dt; const K = this.keys, s = this.set.sway;
    let mx = 0, mz = 0; if (!this.frozen && !this.cine) { mx = (K.right ? 1 : 0) - (K.left ? 1 : 0); mz = (K.fwd ? 1 : 0) - (K.back ? 1 : 0); }
    const l = Math.hypot(mx, mz) || 1, run = K.run && this.canRun && mz > 0, onF = this.zone === 'F', sp = (onF ? (run ? 1.18 : 0.78) : (run ? 2.3 : 1.45)) * this.speedMul;
    const f = this.forward, tx = (f.x * mz - f.z * mx) / l * sp, tz = (f.z * mz + f.x * mx) / l * sp, a = 1 - Math.exp(-dt * 7);
    const ox = this.vel.x, oz = this.vel.z; this.vel.x += (tx - this.vel.x) * a; this.vel.z += (tz - this.vel.z) * a;
    const px = this.pos.x, pz = this.pos.z; if (!this.cine) this.move(this.vel.x * dt, this.vel.z * dt);
    const moved = Math.hypot(this.pos.x - px, this.pos.z - pz); this.moving += ((moved / dt > 0.2 ? 1 : 0) - this.moving) * (1 - Math.exp(-dt * 6)); this.realSpeed = moved / dt;
    if (!onF && !this.cine) { this.dist += moved; if (this.dist > (run ? 0.86 : 0.7)) { this.dist = 0; this.step(false); } }
    // trail for whatever is behind
    if (moved > 1e-4) { this.trail.push([this.t, this.pos.x, this.pos.y, this.pos.z]); if (this.trail.length > 900) this.trail.shift(); }
    // body-worn camera: under-damped springs chase the aim; the lamp hand leads, the chest follows
    const h = Math.min(dt, 0.033), sub = 2; for (let i = 0; i < sub; i++) {
      const q = h / sub, kc = 95 - 38 * s, dc = 15.5 - 5.2 * s;
      this.vY += (wrap(this.aimY - this.camY) * kc - this.vY * dc) * q; this.vP += ((this.aimP - this.camP) * kc - this.vP * dc) * q; this.camY += this.vY * q; this.camP += this.vP * q;
      this.lvY += (wrap(this.aimY - this.lampY) * 210 - this.lvY * 19) * q; this.lvP += ((this.aimP - this.lampP) * 210 - this.lvP * 19) * q; this.lampY += this.lvY * q; this.lampP += this.lvP * q;
      this.bobV += (-this.bob * 170 - this.bobV * 13) * q; this.bob += this.bobV * q;
      const ax = (this.vel.x - ox) / dt * -0.014 * s, az = (this.vel.z - oz) / dt * -0.014 * s; this.lagV.x += ((ax - this.lag.x) * 90 - this.lagV.x * 9) * q; this.lagV.z += ((az - this.lag.z) * 90 - this.lagV.z * 9) * q; this.lag.x += this.lagV.x * q; this.lag.z += this.lagV.z * q;
    }
    this.kick.r *= Math.exp(-dt * 6); this.jolt *= Math.exp(-dt * 3.2);
    const strafe = (this.vel.x * f.z - this.vel.z * f.x) * -1, rollT = clamp(-this.vY * 0.042 * s, -0.24, 0.24) + strafe * 0.018 * s; this.roll += (rollT - this.roll) * (1 - Math.exp(-dt * 9));
    const T = this.t, st = this.stress, tr = (0.0042 + st * 0.011) * s, br = Math.sin(T * (1.5 + st * 2.6)) * (0.0035 + st * 0.007) * s;
    const nx = n1(T * (0.9 + st * 1.7), 1) * tr * 1.6 + this.jolt * n1(T * 31, 5) * 0.09, ny = n1(T * (0.8 + st * 1.5), 9) * tr * 2 + this.jolt * n1(T * 27, 2) * 0.09, nr = n1(T * 0.7, 4) * tr * 1.8 + this.jolt * n1(T * 23, 7) * 0.07;
    this.velYaw = this.vY; this.velPitch = this.vP;
    const c = this.cam;
    if (this.cine) { this.cine(c, dt, this); return; }
    c.position.set(this.pos.x + this.lag.x + Math.cos(this.camY) * this.kick.r * 0.7, this.pos.y + this.eye - this.crouch * 0.6 + this.bob * 0.16 * s + br, this.pos.z + this.lag.z - Math.sin(this.camY) * this.kick.r * 0.7);
    c.rotation.set(this.camP + nx + br * 0.8, this.camY + ny, this.roll + this.kick.r + nr, 'YXZ');
  }
}
