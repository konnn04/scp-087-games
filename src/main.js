import * as THREE from 'three';
import { Renderer } from './engine/renderer.js';
import { lampCookie } from './engine/textures.js';
import { Stairwell, Hallway, S, WELL, ledPuck } from './world/stairwell.js';
import { makeFace, makePerson, makeLampHand, makeOpenHand, makeSitter, makeBlanket, makeChild } from './world/entities.js';
import { Player } from './player.js';
import { Audio } from './audio.js';
import { UI } from './ui/ui.js';
import { Director } from './story/director.js';
import { setLang, T, lang } from './story/i18n.js';
import { LINES } from './story/lines.js';
import VOICES from 'virtual:voices';
import { gpuKind, gpuNotice } from './ui/gpu.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), KEY = 'doc087iv';
const DEF = { lang: (navigator.language || '').startsWith('vi') ? 'vi' : 'en', quality: 'auto', scale: 1, dynres: true, shadows: true, blur: true, grain: 1, lens: 1, fov: 82, gamma: 1, fps: false, fpscap: 0, master: 0.9, voice: 1, sfx: 1, amb: 0.8, sens: 1, sway: 1, invert: false, subs: true, subsize: 1, flash: false, softScare: false };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* storage blocked: play without saves */ } } };

class Game {
  constructor() {
    this.set = { ...DEF, ...store.get('set', {}) }; this.prog = { part: 0, max: 0, ends: [], ...store.get('prog', {}) }; setLang(this.set.lang);
    this.canvas = document.getElementById('c'); this.gfx = new Renderer(this.canvas); this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0);
    this.cam = new THREE.PerspectiveCamera(this.set.fov, 1, 0.03, 40); this.player = new Player(this.cam, this.set); this.audio = new Audio(this.set); this.ui = new UI(this); this.dir = new Director(this);
    this.state = "boot"; this.zoomT = 1; this.dt = 0.016; this.T = 0; this.leds = []; this.uses = []; this.anim = []; this.flags = {}; this.glimpses = []; this.ledSkip = new Set(); this.newStats(); this.fade = this.fadeT = 1; this.glitch = 0; this.stress = 0; this.stressBase = 0; this.crt = 0; this.clock = 14 * 3600 + 131; this.tunnel = this.tunnelT = 0; this.lampPower = 1; this.dispOff = 0; this.sig = 4; this.knockVol = 1; this.fpsAvg = 60;
    this.applySettings(); addEventListener('resize', () => this.resize()); this.input();
  }
  newStats() { this.stats = { led: 0, back: 0, silent: 0, refuse: 0, heart: 72, stills: [], time: 0 }; }
  async load() {
    const tick = () => new Promise(r => setTimeout(r, 0)), P = f => this.ui.loading(f), tx = this.gfx.q.tex; P(0.02); await tick();
    this.audio.init(); this.well = new Stairwell(this.scene, tx); P(0.12); await tick(); this.hall = new Hallway(this.scene, Math.min(1024, tx), this.well.metalTex); P(0.2); await tick();
    this.face = makeFace(); this.scene.add(this.face); P(0.27); await tick(); this.people = { hale: makePerson('hale') }; P(0.34); await tick(); this.people.tech = makePerson('tech'); P(0.4); await tick();
    for (const f of [makeSitter, makeBlanket, makeChild]) { f(); await tick(); } P(0.48);
    this.hall.group.add(this.people.hale, this.people.tech); this.anim = []; this.hands(); this.lighting(); await tick();
    await this.audio.load(VOICES, f => P(0.5 + f * 0.45));
    // warm up every shader once so nothing hitches at the wrong moment
    const pre = [makeSitter(), makeBlanket(), makeChild(), ledPuck()]; pre.forEach(o => { o.position.set(0, 0, -8); this.scene.add(o); }); pre[2].userData.face.visible = true; this.face.visible = true; this.face.position.set(0, 1, -8); this.well.update(0); this.hall.level = 1; this.cam.position.set(0, 1.5, -3); this.cam.lookAt(0, 1, -8); this.gfx.r.compile(this.scene, this.cam); this.gfx.render(this.scene, this.cam); this.cam.lookAt(0, 0, 3); this.gfx.render(this.scene, this.cam);
    pre.forEach(o => this.scene.remove(o)); pre[2].userData.face.visible = false; this.face.visible = false; P(1); await tick();
  }
  hands() {
    this.lampHand = makeLampHand(); this.lampHand.visible = false; this.scene.add(this.lampHand); this.hand = makeOpenHand(); this.hand.visible = false; this.scene.add(this.hand); this.handPuck = ledPuck(); this.handPuck.visible = false; this.scene.add(this.handPuck);
    this.tableLamp = makeLampHand(); this.tableLamp.userData.hand.visible = false; this.tableLamp.position.set(-0.92, 1.0, -3.36); this.tableLamp.rotation.y = 1.2; this.hall.group.add(this.tableLamp);
    const pk = this.tablePack = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x2c3328, roughness: 0.95 }); const b = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), e = v.clone().divide(V(w / 2, h / 2, d / 2)), r = Math.max(0.82, 1.12 - 0.12 * e.lengthSq()); p.setXYZ(i, v.x * r, v.y * r, v.z * r + Math.sin(v.x * 40 + v.y * 23) * 0.004); } g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; pk.add(q); }; b(0.2, 0.36, 0.3, 0, 0.18, 0); b(0.08, 0.17, 0.22, 0.12, 0.12, 0); b(0.21, 0.07, 0.31, 0, 0.35, 0); pk.position.set(-0.95, 0.8, -2.8); for (let i = 0; i < 4; i++) { const l = ledPuck(); l.position.set(0.23, 0.012, -0.1 + i * 0.09); l.rotation.x = -Math.PI / 2; pk.add(l); } this.hall.group.add(pk);
  }
  lighting() {
    const s = this.spot = new THREE.SpotLight(0xfff0d6, 0, 24, 0.86, 0.6, 1.0); s.castShadow = true; s.map = lampCookie(); s.shadow.mapSize.set(this.gfx.q.shadow, this.gfx.q.shadow); s.shadow.camera.near = 0.05; s.shadow.camera.far = 14; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.018; s.shadow.radius = 2.5; this.scene.add(s, s.target);
    this.fill = new THREE.PointLight(0xffe9cc, 0, 4.5, 1.4); this.scene.add(this.fill); this.ledL = [0, 1].map(() => { const l = new THREE.PointLight(0xd3e5ff, 0, 2.6, 1.7); this.scene.add(l); return l; });
    // dust hanging in the beam
    const n = 700, p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 3 - 1.5; p[i * 3 + 1] = Math.random() * 3 - 1.5; p[i * 3 + 2] = Math.random() * 3 - 1.5; r[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.dustU = { uC: { value: V() }, uL: { value: V() }, uD: { value: V() }, uT: { value: 0 }, uP: { value: 0 }, uH: { value: 800 } };
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float r; uniform vec3 uC,uL,uD; uniform float uT,uP,uH; varying float a; void main(){ vec3 q=position+vec3(sin(uT*.21+r*40.)*.12,-uT*.022*(.4+r),cos(uT*.17+r*70.)*.12); q=mod(q-uC+1.5,3.)-1.5+uC; vec3 l=q-uL; float d=length(l); float c=dot(l/d,uD); a=smoothstep(.80,.97,c)*uP*(1.-smoothstep(1.,2.6,d))/(1.+d*d*1.4)*(.3+r); vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(7.,uH*.0036*(.4+r)/max(.12,-v.z)); }`, fragmentShader: `varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.93,.8)*a*smoothstep(.5,.1,d),1.); }` })); this.dust.frustumCulled = false; this.scene.add(this.dust);
    const slit = this.slit = new THREE.Group(); this.slitM = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.139, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(-0.345 + i * 0.138, 0.018, -1.42); slit.add(m); this.slitM.push(m); } slit.visible = false; this.scene.add(slit); 
    this.holeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.handPuck.children[2].material.map, color: 0xfff0d0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.holeGlow.scale.setScalar(0.7); this.holeGlow.visible = false; this.scene.add(this.holeGlow);
  }
  // ── input ──
  input() {
    const M = { KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run' }, K = this.player.keys;
    addEventListener('keydown', e => { if (this.state !== 'play') { if (this.state === 'pause' && e.code === 'Escape' && !e.repeat) this.ui.escape(); return; } if (M[e.code]) { K[M[e.code]] = true; e.preventDefault(); } if (e.repeat) return;
      if (e.code === 'KeyF') this.toggleLamp(); else if (e.code === 'KeyE') this.interact(); else if (e.code === 'KeyC' || e.code === 'ControlLeft') this.player.wantCrouch = !this.player.wantCrouch; else if (/^(Digit|Numpad)[1-3]$/.test(e.code)) this.pick = +e.code.slice(-1) - 1; else if (e.code === 'Tab') { e.preventDefault(); this.ui.objective(this.objKey, true); } else if (e.code === 'Escape' || e.code === 'KeyP') this.pause(); });
    addEventListener('keyup', e => { if (M[e.code]) K[M[e.code]] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; if (this.state === 'play' && !window.__G) this.pause(); });
    document.addEventListener('mousemove', e => { if (this.state !== 'play') return; if (document.pointerLockElement === this.canvas || this.noLock) this.player.look(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180)); });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === this.canvas; this.locked = on; if (on) this.noLock = false; else if (this.state === 'play' && !this.noLock && !window.__G) this.pause(); });
    this.canvas.addEventListener('mousedown', e => { if (this.state !== 'play') return; if (!this.locked && !this.noLock) this.lock(); else if (e.button === 0) this.interact(); else if (e.button === 2) this.toggleLamp(); }); addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'play') this.pause(); let i = 0; const w = ['please', 'help', 'please', 'down here']; clearInterval(this.tt); if (this.state !== 'boot') this.tt = setInterval(() => { document.title = w[i++ % 4]; }, 2600); } else { clearInterval(this.tt); document.title = '087-IV'; } });
  }
  lock() { try { const r = this.canvas.requestPointerLock({ unadjustedMovement: false }); r?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } setTimeout(() => { if (!document.pointerLockElement && this.state === 'play') this.noLock = true; }, 700); }
  toggleLamp() { if (!this.hasLamp || this.lampLock || this.player.frozen) return; this.lampOn = !this.lampOn; this.audio.play('click', { vol: 0.5, wet: 0.25 }); }
  // ── interactions ──
  unuse(i) { this.uses = this.uses.filter(u => u !== i); }
  ledAt(k) { return this.leds.find(l => l.userData.k === k && !l.userData.free); }
  wallHit() { // where the hand would land on the landing wall
    const p = this.player; if (p.zone !== 'L' || p.k < 1) return null; const sd = Stairwell.side(p.k), sn = this.ledSnap; if (sn && sn.k === p.k) { const h = this.well.onLanding(p.k, sn.x, Math.sqrt(S.R * S.R - sn.x * sn.x) - 0.012, sn.h); return Math.hypot(h.x - p.pos.x, h.z - p.pos.z) < 2 && this.offAxis(h) < 1.05 ? { pos: h, x: sn.x, h: sn.h } : null; }
    const u = p.landingU(), x = p.pos.x, dx = -Math.sin(p.aimY), du = -Math.cos(p.aimY) * sd, b = x * dx + u * du, c = x * x + u * u - S.R * S.R, t = -b + Math.sqrt(Math.max(0, b * b - c)), hx = x + dx * t, hu = u + du * t; if (hu < 0.25 || t > 1.45) return null; const h = clamp(p.eye + Math.tan(p.aimP) * t, 0.75, 2.0); const xl = p.k & 1 ? hx : -hx; return { pos: this.well.onLanding(p.k, xl, Math.sqrt(Math.max(0, S.R * S.R - xl * xl)) - 0.012, h), x: xl, h };
  }
  target() {
    const c = this.cam.position, d = this.cam.getWorldDirection(V()); let best = null, bs = 0; for (const u of this.uses) { const v = u.pos.clone().sub(c), l = v.length(), q = v.normalize().dot(d); if (l < u.r + 0.6 && q > u.dot && q > bs) { bs = q; best = u; } } if (best) return best;
    if (this.ledOK && this.pack > 0 && !this.busy) { const p = this.player; if (p.zone === 'L' && p.k > 0 && !this.ledAt(p.k) && !this.ledSkip.has(p.k)) { const h = this.wallHit(); if (h) return { label: 'u_led', fn: () => this.placeLed(p.k, h) }; } } return null;
  }
  interact() { if (this.busy || this.player.frozen) return; const t = this.target(); if (t) t.fn(); }
  async placeLed(k, h) { this.busy = true; this.handPuck.visible = true; await this.handTo(h.pos, 'press'); this.handPuck.visible = false; const o = this.dir.led(k, h.x, h.h, false); this.audio.play('slap', { pos: h.pos, vol: 0.5 }); this.pack--; this.stats.led++; await this.dir.wait(0.22); this.audio.play('click', { pos: h.pos, vol: 0.6 }); o.userData.set(1); this.busy = false; }
  handTo(pos, kind) { return new Promise(ok => { this.handA = { t: 0, pos: pos.clone(), kind, ok }; }); }
  knock() { if (this.busy) return; this.busy = true; const pos = this.cam.position.clone().setZ(-1.5).add(V(-0.08, -0.05, 0)); this.handTo(pos, 'knock').then(() => { const f = this.audio.muffle; this.audio.play('knock', { pos, vol: 1.1 * this.knockVol, wet: 0.7 * this.knockVol, lpf: f ? 1600 * (1 - f) + 150 : 0 }); this.player.jolt = 0.12; this.audio.mic = 1; this.dir.wait(0.42).then(() => { this.busy = false; }, () => {}); }); }
  // ── perception ──
  offAxis(p) { return this.cam.getWorldDirection(V()).angleTo(p.clone().sub(this.cam.position)); }
  seen(p) { const n = p.clone().project(this.cam); if (n.z > 1 || Math.abs(n.x) > 0.92 || Math.abs(n.y) > 0.9) return false; const d = p.clone().sub(this.cam.position), l = d.length(); this.ray ||= new THREE.Raycaster(); this.ray.set(this.cam.position, d.normalize()); this.ray.far = l - 0.15; return !this.ray.intersectObjects([...this.well.mods.values()].map(g => g.children[0]), false).length; }
  addGlimpse(kind, k, soft) { this.glimpses.push({ kind, k, soft }); }
  glimpseNow(kind, k) { this.glimpses.push({ kind, k, now: true }); }
  stillNow(kind, noted, at = this.face.position) { try { this.stats.stills.push({ img: this.gfx.still(this.scene, this.cam, noted ? 4 : 9, at), land: this.disp(this.player.k), clock: this.clock, kind, noted }); } catch (e) { console.warn(e); } }
  glimpseTick(dt) {
    const g = this.gl, p = this.player, w = this.well; if (this.chase || this.frozenFeed) return;
    if (g) { g.t += dt; const pos = this.face.position, d = this.cam.position.distanceTo(pos), vis = this.seen(pos); this.face.lookAt(this.cam.position); if (vis && !g.cap) { g.v = (g.v || 0) + dt; if (g.v > 0.1) { g.cap = true; g.left = this.offAxis(pos) < 0.3 ? 0.34 : 0.75; this.stillNow(g.kind); } } if (g.cap) g.left -= dt; if ((g.cap && g.left < 0) || d < 2.7 || g.t > 14 || Math.abs(this.dir.prog() - g.k) > 1.6) { this.face.visible = false; this.gl = null; } return; }
    if (this.face.visible) return; const q = this.dir.prog();
    for (const x of this.glimpses) { let pos = null, self = 0.016; const L = p.zone === 'L' && p.k === x.k, u = L ? p.landingU() : 0; if (q > x.k + 1.5) { this.glimpses = this.glimpses.filter(y => y !== x); break; }
      if (x.kind === 'behind' && L && (u > 0.55 || x.now)) pos = w.toWorld(x.k, -0.62, 1.42, -0.12); // top of the stairs you just came down
      else if (x.kind === 'below' && p.zone === 'F' && p.k === x.k + 1 && q < x.k + 0.45) { pos = w.onLanding(x.k + 1, -0.86, 0.7, 1.5); }
      else if (x.kind === 'corner' && p.zone === 'F' && p.k === x.k + 1 && q > x.k + 0.15 && q < x.k + 0.6) { pos = w.onLanding(x.k + 1, 0.02, 0.24, 1.45); self = 0.02; }
      if (pos) { this.dir.showFace(pos, { self: self * (this.lampOn ? 1 : 0.5) }); this.gl = { kind: x.kind, k: x.k, t: 0 }; this.glimpses = this.glimpses.filter(y => y !== x); break; } }
  }
  disp(k) { return this.dispFn ? this.dispFn(k) : k + this.dispOff; }
  hint() { }
  // ── session ──
  reset(part) {
    this.dir.time = this.dir.time || 0; this.uses = []; this.glimpses = []; this.gl = null; this.nearFace = false; this.fillBoost = 0; this.busy = false; this.handA = null; this.chase = null; this.ledSnap = null; this.frozenFeed = false; this.gfx.u.uFreeze.value = 0; this.face.visible = false; this.tunnelT = 0; this.crt = 0; this.wetAt = null; this.wetSteps = 0; this.sig = 4; this.dispFn = null; this.lampDim = false; this.echo = 0; this.nag = false; this.muf = 0; this.audio.muffle = 0; this.slit.visible = false; this.slitShadow = 0; this.zoomT = 1; this.holeGlow.visible = false; this.knockVol = 1; this.anim = []; this.cam.zoom = 1; this.maxProg = 0; this.lampPower = 1; this.lampLock = false;
    const p = this.player; Object.assign(p, { gate: null, limit: null, hole: -1, blocks: [], bodies: [], cine: null, frozen: false, speedMul: 1, canRun: true, autoLook: null, autoCrouch: 0, wantCrouch: false });
    if (part === 0 || part === 5 || !this.flow) { this.leds.forEach(l => this.scene.remove(l)); this.leds = []; this.ledSkip.clear(); this.well.clear(); this.flags = {}; } this.flow = true;
    if (part === 0) { this.clock = 14 * 3600 + 131; this.tableLamp.visible = this.tablePack.visible = true; this.hasLamp = this.lampOn = false; p.teleport('hall', 0, 0, -14.4, Math.PI); } else { this.tableLamp.visible = this.tablePack.visible = false; }
    this.ui.reset();
  }
  save(p) { this.prog.part = p; this.prog.max = Math.max(this.prog.max, p); store.set('prog', this.prog); }
  start(part) { this.newStats(); this.flow = false; this.pack = 20; this.dispOff = 0; if (part > 0) { this.clock = 14 * 3600 + 131 + [0, 260, 1500, 3600, 7100, 9200][part]; } this.state = 'play'; this.ui.show(null); this.audio.ctx.resume(); this.audio.level('drone', part ? 0.35 : 0, 1); this.audio.level('shepard', 0, 1); this.audio.level('screech', 0, 0.05); this.audio.cry.on = false; this.audio.cry.pos = null; this.fade = this.fadeT = 1; this.lock(); if (part > 0 && part < 5) { this.reset(part); const k = [0, 0, 7, 13, 15][part]; this.player.teleport('L', k, k & 1 ? -0.6 : 0.6, 0.45, Player.downYaw(k)); } this.dir.play(part); this.lastPart = part; }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; document.exitPointerLock?.(); this.audio.ctx.suspend(); this.pauseT = 0; this.ui.show('pause'); }
  resume() { this.audio.ctx.resume(); this.state = 'play'; this.ui.show(null); this.lock(); this.last = performance.now(); }
  finish(e) { this.state = 'report'; document.exitPointerLock?.(); if (!this.prog.ends.includes(e)) this.prog.ends.push(e); this.prog.part = 0; this.prog.max = Math.max(this.prog.max, e === 'refuse' ? 1 : 5); store.set('prog', this.prog); this.audio.cry.on = false; for (const l of ['screech', 'shepard', 'stat', 'hum']) this.audio.level(l, 0, 0.3); this.audio.level('drone', 0.15, 2); if (e === 'refuse') this.toMenu(); else this.ui.report(e); }
  toMenu() {
    this.dir.abort(); this.state = 'menu'; this.flow = false; this.reset(0); this.audio.ctx?.resume(); this.audio.noBreath = true; this.audio.cry.on = true; this.audio.cry.dist = 1; this.audio.cry.vol = 0.5; this.audio.cry.pos = null; this.audio.level('drone', 0.4, 2); this.audio.level('shepard', 0.02, 4); this.audio.level('screech', 0, 0.1); this.stress = this.stressBase = 0; this.hall.level = 0; this.ui.hud(false); this.fade = 1; this.fadeT = 0; this.glitch = 0;
    const p = this.player; p.teleport('L', 5, -0.55, 0.35, 0); this.lampOn = true; this.lampPower = 0.9; this.hasLamp = false; this.menuT = 0; p.frozen = true;
    this.dir.led(5, 1.25, 1.3, true); this.menuLook = 0; const base = p.pos.clone(), n = Math.min(3, this.prog.ends.length);
    p.cine = (c) => { const t = this.menuT; c.position.set(base.x + 0.98 + Math.sin(t * 0.31) * 0.02, base.y + 1.62 + Math.sin(t * 0.83) * 0.008, base.z + 0.18); c.rotation.set(-0.52 + Math.sin(t * 0.27) * 0.018 - this.my * 0.03, 0.10 + Math.sin(t * 0.19) * 0.03 - this.mx * 0.05, 0.03 + Math.sin(t * 0.23) * 0.012, 'YXZ'); };
    this.menuFace = n ? this.well.toWorld(6, -0.72, -S.H * (0.98 - 0.14 * (n - 1)) + 1.42, S.L * (1.06 - 0.16 * (n - 1))) : null; this.ui.show('menu');
  }
  // ── settings ──
  applySettings() {
    const s = this.set, q = s.quality === 'auto' ? Renderer.guess(this.gfx.gpu) : s.quality; this.gfx.userScale = s.scale; if (this.gfx.preset !== q || !this.applied) { this.gfx.setPreset(q); if (this.spot) { this.spot.shadow.mapSize.set(this.gfx.q.shadow, this.gfx.q.shadow); this.spot.shadow.map?.dispose(); this.spot.shadow.map = null; } } this.applied = true;
    if (!s.dynres) this.gfx.dyn = 1; this.gfx.r.shadowMap.enabled = s.shadows; if (this.shadowWas !== undefined && this.shadowWas !== s.shadows) this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); this.shadowWas = s.shadows; if (lang() !== s.lang) setLang(s.lang); this.hall?.setLang(s.lang); this.cam.fov = s.fov; this.resize(); this.audio.applyVolumes(); store.set('set', s);
  }
  resize() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.gfx.resize(); }
  // ── frame ──
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); if (this.manual) { this.last = now; return; } const cap = this.set.fpscap; if (cap && now - (this.last || 0) < 1000 / cap - 1.5) return; const raw = (now - (this.last || now)) / 1000; this.last = now; if (raw <= 0) return;
    this.fpsAvg += (1 / raw - this.fpsAvg) * 0.04; const dt = Math.min(raw, 0.05); const n = this.fast || 1; for (let i = 0; i < n; i++) this.update(dt); this.draw(dt); this.scaleTick(raw);
  }
  scaleTick(raw) { if (!this.set.dynres || document.hidden || this.state === 'boot') return; this.dq = (this.dq || 0) + raw; if (this.dq < 2.5) return; this.dq = 0; const tgt = Math.min(60, this.set.fpscap || 60), g = this.gfx, o = g.dyn; if (this.fpsAvg < tgt * 0.8) g.dyn = Math.max(0.5, g.dyn * 0.88); else if (this.fpsAvg > tgt * 0.96 && g.dyn < 1) g.dyn = Math.min(1, g.dyn * 1.05); if (o !== g.dyn) g.resize(); }
  update(dt) {
    this.dt = dt; this.T += dt; const p = this.player, a = this.audio; if (this.state === 'pause') { this.clock += dt; this.ui.clock(); this.pauseT += dt; if (this.pauseT > 24) { this.pauseT = 8 + Math.random() * 9; a.ctx.resume(); a.play('knock', { vol: 0.3, lpf: 500, wet: 0 }); setTimeout(() => { if (this.state === 'pause') a.ctx.suspend(); }, 900); } return; }
    if (this.state === 'boot') return; this.clock += dt; if (this.state === 'play') { this.stats.time += dt; this.dir.tick(dt); this.playTick(dt); } if (this.state === 'menu') this.menuTick(dt);
    // autoLook / tug: something other than the player steers the head
    const pull = (pos, k) => { const d = pos.clone().sub(this.cam.position), y = Math.atan2(-d.x, -d.z), x = Math.atan2(d.y, Math.hypot(d.x, d.z)), e = 1 - Math.exp(-dt * k); p.aimY += Math.atan2(Math.sin(y - p.aimY), Math.cos(y - p.aimY)) * e; p.aimP += (x - p.aimP) * e; }; if (p.autoLook) pull(p.autoLook, 3.2); if (this.tug) { if (this.dir.time > this.tug.t) this.tug = null; else pull(this.tug.pos, this.tug.k); }
    if (this.crt === 0 && Math.abs(this.cam.zoom - this.zoomT) > 0.002) { this.cam.zoom += (this.zoomT - this.cam.zoom) * (1 - Math.exp(-dt * (this.zoomT > 1 ? 3.2 : 14))); this.cam.updateProjectionMatrix(); } p.crouch += ((p.autoCrouch || (p.wantCrouch ? 1 : 0)) - p.crouch) * (1 - Math.exp(-dt * 5)); this.stress += (this.stressBase - this.stress) * (1 - Math.exp(-dt * (this.stressBase > this.stress ? 0.8 : 0.16))); p.stress = a.stress = this.stress; p.update(dt); this.glimpseTick(dt); this.lights(dt); this.handTick(dt);
    const k = this.state === 'menu' ? 5 : p.zone === 'hall' ? 0 : p.k; this.well.update(k); this.hall.group.visible = this.hall.level > 0 || k < 4; this.hall.update(this.T, this.cam.position.z); for (const l of this.hall.lights) l.visible = true; const vis = this.hall.level > 0; this.people.hale.visible = this.people.tech.visible = vis; if (vis) { this.people.hale.userData.update(this.T, this.cam.position); this.people.tech.userData.update(this.T, this.cam.position); } for (const o of this.anim) o.userData.update?.(this.T);
    a.update(dt, this.cam); this.fade += Math.sign(this.fadeT - this.fade) * Math.min(Math.abs(this.fadeT - this.fade), dt / (this.fadeT ? 0.5 : 1.4)); this.glitch *= Math.exp(-dt * (this.frozenFeed ? 0.2 : 4)); this.tunnel += (this.tunnelT - this.tunnel) * (1 - Math.exp(-dt * 1.5));
  }
  playTick(dt) {
    const p = this.player, a = this.audio, hr = 72 + this.stress * 108 + Math.sin(this.T * 1.3) * 2; this.hr = hr; this.stats.heart = Math.max(this.stats.heart, hr | 0); const q = this.dir.prog(); this.maxProg = Math.max(this.maxProg, q);
    // looked behind?
    if (p.zone === 'F') { const back = Math.cos(p.camY - Player.downYaw(p.k - 1)) < -0.4; if (back && !this.wasBack) this.stats.back++; this.wasBack = back; }
    // one footstep more than you took
    if (p.moving > 0.85) { this.walkT = (this.walkT || 0) + dt; this.stopT = 0; } else { this.stopT = (this.stopT || 0) + dt; if (this.stopT > 0.34 && this.walkT > 2.5 && this.echo && p.zone !== 'hall') { if (Math.random() < this.echo * 0.75) { const pos = p.pos.clone(); pos.y += 1.6; pos.addScaledVector(p.forward, -1.6); a.play('step', { pos, vol: 0.62, wet: 0.7, rate: 0.86 }); } this.walkT = 0; } }
    if (this.nag && !this.dir.talking && !p.frozen) { this.idle = p.moving > 0.5 ? 0 : (this.idle || 0) + dt; if (this.idle > 34) { this.idle = -20; this.dir.spawn(this.dir.say(this.sig ? 'a15' : 'e05')); } if (q < this.maxProg - 1.6 && this.sig) { this.maxProg = q; this.dir.spawn(this.dir.say('a16')); } } else this.idle = 0;
    if (this.wetAt && p.zone === 'L' && p.k === this.wetAt.k) { const c = this.well.onLanding(p.k, this.wetAt.x, this.wetAt.u, 0); if (Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < this.wetAt.r) this.wetSteps = 9; }
    if (this.chase) { const c = this.chase; if (!c.hold) { const t = p.t - c.lag - 0.55; let e = p.trail[0]; for (const r of p.trail) if (r[0] <= t) e = r; else break; if (e && p.trail.length > 6) { const f = this.face, tx = V(e[1], e[2] + 1.5, e[3]); if (!f.visible) this.dir.showFace(tx, { self: 0.03 }); f.position.lerp(tx, 1 - Math.exp(-dt * 14)); f.lookAt(this.cam.position); const d = f.position.distanceTo(this.cam.position), on = this.offAxis(f.position) < 0.9; if (on && d < 3) { this.glitch = Math.max(this.glitch, 0.5); a.level('screech', 0.5, 0.05); } } } for (const l of this.leds) if (l.userData.flick) l.userData.set(Math.random() < 0.06 ? 0.1 : 1); }
    if (Math.random() < dt * 0.05 * (0.3 + this.stress)) this.glitch = Math.max(this.glitch, 0.18); this.ui.tick(dt);
  }
  menuTick(dt) { this.menuT += dt; const t = this.menuT, l = this.leds[0]; const f = Math.sin(t * 1.7) + Math.sin(t * 4.3) * 0.7 > 1.45 ? (Math.random() < 0.5 ? 0.15 : 0.8) : 1; if (l) l.userData.set(f); this.lampPower = 0.62 + 0.05 * Math.sin(t * 7); if (this.menuFace) { const on = t % 23 > 6 && t % 23 < 6 + 2.4 * this.prog.ends.length + 1; if (on && !this.face.visible) this.dir.showFace(this.menuFace, { self: 0.008 }); else if (!on) this.face.visible = false; } }
  lights(dt) {
    const p = this.player, c = this.cam, on = this.lampOn && (this.hasLamp || this.state === 'menu') ? this.lampPower * (this.lampDim ? 0.82 + 0.18 * Math.sin(this.T * 13) * Math.sin(this.T * 3.1) : 1) : 0; this.lampV = (this.lampV || 0) + (on - (this.lampV || 0)) * (1 - Math.exp(-dt * (on ? 26 : 40))); const v = this.lampV, q = new THREE.Quaternion();
    if (p.cine) q.copy(c.quaternion); else { const dy = Math.atan2(Math.sin(p.lampY - p.camY), Math.cos(p.lampY - p.camY)); q.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((p.lampP - p.camP) * 1.15, dy * 1.15, 0, 'YXZ'))); }
    q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.1)); const g = this.lampHand; g.visible = this.hasLamp && this.state === 'play' && !(p.cine && this.fadeT) && p.zone !== undefined; const off = V(0.2, -0.17 + p.bob * 0.1, -0.4 + p.crouch * 0.04).applyQuaternion(c.quaternion); g.position.copy(c.position).add(off); g.quaternion.slerp(q, 1 - Math.exp(-dt * 30)); if (!this.gq) { g.quaternion.copy(q); this.gq = 1; } g.userData.glass.material.color.setRGB(0.06 + v * 9, 0.06 + v * 8, 0.055 + v * 6.4);
    const s = this.spot, fw = V(0, 0, -1).applyQuaternion(q); if (this.state === 'menu') { s.position.copy(c.position).add(V(0.2, -0.3, 0)); } else s.position.copy(g.position).add(V(0, -0.108, 0).applyQuaternion(g.quaternion)).addScaledVector(fw, 0.07); s.target.position.copy(s.position).add(fw); s.intensity = v * 125; this.fill.intensity = v * 1.6 + (this.fillBoost || 0); const nf = this.nearFace || (this.face.visible && this.face.position.distanceTo(c.position) < 0.9); if (nf) this.fill.intensity = this.nearFace ? 0.75 : v * (this.frozenFeed || this.player.frozen ? 1.2 : 0.75); this.fill.position.copy(c.position).addScaledVector(fw, nf ? -0.05 : 0.25); if (nf) this.fill.position.add(V(-0.12, -0.2, 0).applyQuaternion(c.quaternion));
    this.dustU.uC.value.copy(c.position); this.dustU.uL.value.copy(s.position); this.dustU.uD.value.copy(fw); this.dustU.uT.value = this.T; this.dustU.uP.value = v * 0.55; this.dustU.uH.value = this.gfx.rt.height; this.dust.geometry.setDrawRange(0, this.gfx.q.dust);
    // two pooled LED lights follow the nearest lit pucks
    const N = this.leds.filter(l => l.userData.v > 0.05 && l.visible).map(l => [l.position.distanceTo(c.position), l]).sort((a, b) => a[0] - b[0]); this.ledL.forEach((L, i) => { const e = N[i]; if (e) { L.position.copy(e[1].position); const cen = e[1].userData.free ? null : this.well.onLanding(e[1].userData.k, 0, 0.3, 1.3); if (cen) L.position.lerp(cen, e[1].userData.rake ? 0.07 : 0.13); L.intensity = (e[1].userData.rake ? 0.9 : 2.4) * e[1].userData.v * (1 - clamp((e[0] - 4) / 3)); } else L.intensity = 0; });
    if (this.slit.visible) { const b = Math.ceil(this.slitLevel * 6 - 0.01); this.slitM.forEach((m, i) => { let k = i < b ? 1 : 0; if (this.slitShadow && (i === 2 || i === 4) ) k *= 0.05; m.material.color.setScalar(k * 5); }); const L = this.ledL[0]; L.position.set(this.slitShadow ? 0.12 : 0, 0.07, -1.24); L.intensity = 0.55 * this.slitLevel * (this.slitShadow ? 0.6 : 1); }
  }
  handTick(dt) {
    const h = this.handA, o = this.hand; if (!h) { o.visible = false; this.handPuck.visible = false; return; } h.t += dt; const q = this.cam.quaternion, knock = h.kind === 'knock', T1 = knock ? 0.17 : 0.42, hold = knock ? 0.05 : 0.38; let e; if (h.t < T1) e = 1 - Math.pow(1 - h.t / T1, 3); else { if (!h.done) { h.done = true; h.ok(); } e = h.t < T1 + hold ? 1 : 1 - clamp((h.t - T1 - hold) / 0.34); if (e <= 0) { this.handA = null; o.visible = false; return; } }
    const from = this.cam.position.clone().add(V(-0.3, -0.5, -0.1).applyQuaternion(q)), dir = h.pos.clone().sub(this.cam.position), l = dir.length(); const to = h.pos.clone().addScaledVector(dir.normalize(), -Math.max(0.05, l > 1.1 ? l - 0.95 : 0.045)).add(V(knock ? 0 : 0.0, -0.085, 0).applyQuaternion(q)); o.visible = true; o.position.lerpVectors(from, to, e); o.quaternion.copy(q); if (knock) o.rotateX(-0.5 + 0.35 * e); if (this.handPuck.visible) { this.handPuck.position.copy(o.position).add(V(0, 0.085, -0.045).applyQuaternion(q)); this.handPuck.quaternion.copy(q); }
  }
  autoExp(dt) { // the sensor stops down when the beam lands on something close
    this.ae ??= 1; this.aeN = (this.aeN || 0) + 1; if (this.aeN % 4 === 0) { this.ray ||= new THREE.Raycaster(); this.ray.set(this.cam.position, this.cam.getWorldDirection(V())); this.ray.far = 6; const o = [...this.well.mods.values()].map(m => m.children[0]); o.push(this.well.l0); if (this.hall.group.visible) o.push(this.hall.inner); const h = this.ray.intersectObjects(o, false)[0]; let hd = h ? h.distance : 6; if (this.face.visible && this.offAxis(this.face.position) < 0.35) hd = Math.min(hd, this.cam.position.distanceTo(this.face.position) * 1.15); this.aeT = 1 - (this.lampV || 0) * (1 - clamp(Math.pow(hd / 2.6, 1.5), 0.13, 1)); }
    this.ae += ((this.aeT ?? 1) - this.ae) * (1 - Math.exp(-dt * (this.aeT < this.ae ? 9 : 2.2)));
  }
  draw(dt) {
    const u = this.gfx.u, s = this.set, p = this.player, soft = s.flash ? 0.35 : 1, inHall = p.zone === 'hall' && this.state === 'play'; this.exp = (this.exp || 1) + ((inHall ? 1.0 : 1.75) - (this.exp || 1)) * (1 - Math.exp(-dt * 1.4)); this.autoExp(dt); u.uTime.value = this.T % 1000; u.uExposure.value = this.exp * this.ae; u.uGain.value = inHall ? 0.45 : 1; u.uDistort.value = 0.55 * s.lens; u.uCA.value = s.lens; u.uGrain.value = s.grain; u.uGlitch.value = this.glitch * soft; u.uTear.value = this.glitch * 0.6 * soft; u.uFade.value = this.fade; u.uGamma.value = s.gamma; u.uCrt.value = this.crt; u.uTunnel.value = this.tunnel + (this.stress > 0.6 ? (this.stress - 0.6) * 0.5 : 0); u.uBloom.value = 0.42; u.uVig.value = 0.74 + (1 - s.lens) * 0.3; WELL.uTimeW.value = this.T;
    const b = s.blur && !p.cine ? clamp(dt * 60, 0.5, 2) * 0.0052 : 0; u.uVel.value.set(clamp(p.vY * b, -0.05, 0.05), clamp(-p.vP * b, -0.05, 0.05)); this.gfx.held = this.frozenFeed; if (this.frozenFeed) this.gfx.pass(this.gfx.final, null); else this.gfx.render(this.scene, this.cam); if (s.fps) this.ui.fps(this.fpsAvg, this.gfx);
  }
}

let g; try { g = new Game(); } catch (e) { document.getElementById('ui').innerHTML = ''; gpuNotice('none'); throw e; } g.mx = g.my = 0; addEventListener('mousemove', e => { g.mx += ((e.clientX / innerWidth - 0.5) * 2 - g.mx) * 0.06; g.my += ((e.clientY / innerHeight - 0.5) * 2 - g.my) * 0.06; });
g.player.onStep = (stairs, foot) => { const a = g.audio, pos = g.player.pos.clone().add(V(foot * 0.1, 0.05, 0)), hall = g.player.zone === 'hall'; a.play(hall ? 'lino' : 'step', { pos, vol: hall ? 0.34 : 0.42, wet: hall ? 0.05 : 0.42, rate: 0.95 + Math.random() * 0.1 }); if (g.wetSteps > 0) { g.wetSteps--; a.play('foam', { pos, vol: 0.05 * g.wetSteps, rate: 4.5, wet: 0.1 }); } a.mic = Math.max(a.mic, 0.32); };
g.ui.boot(async () => { try { await g.load(); g.last = performance.now(); requestAnimationFrame(t => g.loop(t)); g.toMenu(); const dbg = new URLSearchParams(location.search); if (dbg.has('part')) g.start(+dbg.get('part')); } catch (e) { console.error(e); g.ui.fail(e); } });
{ // the integrated-GPU tip shows once; the software-rendering warning shows until it is fixed
  const name = new URLSearchParams(location.search).get('gpu') || g.gfx.gpu, kind = gpuKind(name);
  if (kind === 'soft' || (kind === 'igpu' && !store.get('gpuTip', 0))) gpuNotice(kind, { name, go: () => { if (kind === 'igpu') store.set('gpuTip', 1); document.querySelector('.boot')?.focus(); } });
}
if (new URLSearchParams(location.search).has('debug')) window.__G = g;
if (window.__G) { // debug only: ?debug
  g.go = async (part) => { if (g.state === 'boot') { document.querySelector('.boot')?.click(); while (g.state === 'boot') await new Promise(r => setTimeout(r, 60)); } g.noLock = true; if (part != null) { g.start(part); g.noLock = true; } return g.state; };
  // place a free camera and hold it: view([x,y,z],[lookAt],{amb})
  g.view = (a, b, amb = 0) => { const f = g.hall.update; g.hall.update = function (t, z) { f.call(g.hall, t, z); g.hall.amb.intensity = Math.max(g.hall.amb.intensity, amb); }; g.player.cine = c => { c.position.set(...a); c.lookAt(...b); }; };
}
if (window.__G) {
  const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => q.shift()?.(); const yieldT = () => new Promise(r => { q.push(r); ch.port2.postMessage(0); });
  // deterministic stepping, independent of requestAnimationFrame
  g.skip = async (s, stop, each) => { g.manual = true; const h = 1 / 30, n = s / h | 0; let i = 0; for (; i < n; i++) { each?.(); g.update(h); await yieldT(); if (stop?.() || (g.state !== "play" && g.state !== "menu")) break; } g.draw(h); g.draw(h); return { st: g.state, t: +g.dir.time.toFixed(1), z: g.player.zone, k: g.player.k, obj: g.objKey, sub: document.getElementById("sub").innerText, sec: +(i * h).toFixed(1) }; };
}
if (window.__G) g.sheet = (o, cam, look, { fov = 40, amb = 1.2, key = [1, 2.2, 2], k = 26 } = {}) => { // isolated turntable render
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0c0d0d); const par = o.parent, pos = o.position.clone(), rot = o.rotation.clone(), vis = o.visible; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.visible = true; s.add(o); s.add(new THREE.HemisphereLight(0xffffff, 0x444444, amb)); const l = new THREE.PointLight(0xfff0d6, k, 20, 1.5); l.position.set(...key); s.add(l); const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.01, 50); c.position.set(...cam); c.lookAt(...look);
  const u = g.gfx.u, sv = [u.uFade.value, u.uGrain.value, u.uDistort.value, u.uVig.value]; u.uFade.value = 0; u.uGrain.value = 0; u.uDistort.value = 0; u.uVig.value = 3; g.manual = true; const wa = g.gfx.r.shadowMap.autoUpdate; g.gfx.render(s, c); [u.uFade.value, u.uGrain.value, u.uDistort.value, u.uVig.value] = sv; const im = new Image(); im.src = g.canvas.toDataURL('image/png'); if (par) par.add(o); o.position.copy(pos); o.rotation.copy(rot); o.visible = vis; return im; };
if (window.__G) { // autoplay helpers
  const P = g.player, K = P.keys, bot = g.bot = { snaps: [], log: [] }; const face = (y, p = 0) => { P.aimY = y; P.aimP = p; }; bot.face = face;
  bot.at = v => { const c = g.cam.position; face(Math.atan2(-(v.x - c.x), -(v.z - c.z)), Math.atan2(v.y - c.y, Math.hypot(v.x - c.x, v.z - c.z))); };
  bot.snap = l => { const i = new Image(); i.src = g.canvas.toDataURL('image/jpeg', 0.85); i.title = l; bot.snaps.push([i, `${l || ''} · ${g.disp(P.k)} · ${document.getElementById('sub').innerText.replace(/\n/g, ': ')}`]); };
  bot.show = (cols = 3) => { document.getElementById('sh')?.remove(); const d = document.createElement('div'); d.id = 'sh'; d.style.cssText = `position:fixed;inset:0;z-index:99;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-content:start;font:11px sans-serif;color:#fff`; bot.snaps.splice(0).forEach(([i, t]) => { const f = document.createElement('div'); i.style.width = '100%'; f.append(i, t.slice(0, 90)); d.append(f); }); document.body.append(d); };
  bot.goto = (x, z, s = 20) => g.skip(s, () => Math.hypot(P.pos.x - x, P.pos.z - z) < 0.3, () => { const d = P.pos; face(Math.atan2(-(x - d.x), -(z - d.z)), 0); K.fwd = true; }).then(v => { K.fwd = false; return v; });
  // walk the staircase like a person would, answer, attach lights, press what is asked
  bot.think = o => { K.fwd = false; if (P.frozen || P.cine) return; const ch = !document.getElementById('choice').hidden; if (ch && Math.random() < 0.02) g.pick = o.pick ?? 0; const wantLamp = !(g.objKey === 'o_off' || g.objKey === 'o_dark'); if (g.hasLamp && !g.lampLock && g.lampOn !== wantLamp && !o.keepLamp) g.toggleLamp();
    if (g.busy || P.autoLook) return; if (g.uses.length && !o.noUse) { const u = g.uses[0]; const d = u.pos.distanceTo(g.cam.position); bot.at(u.pos); const t = g.target(); if (t) { if (Math.random() < 0.08) t.fn(); return; } if (P.zone === 'L' || P.zone === 'hall') { if (d > 1.2) K.fwd = true; return; } }
    if (P.zone === 'hall') return; const k = P.k, dn = o.up ? -1 : 1; const V3 = (kk, x, y, z) => g.well.toWorld(kk, x, y, z); let tgt; if (P.zone === 'F') tgt = dn > 0 ? V3(k, -0.77, 0, S.L + 0.45) : V3(k, -0.77, 0, -0.45); else { if (!o.up && g.ledOK && g.pack && k > 0 && !g.ledAt(k) && !g.ledSkip.has(k)) { const h = g.wallHit(); face(Player.downYaw(k) + Math.PI, -0.05); if (h && Math.abs(P.vY) < 0.4) g.interact(); return; } const nk = o.up ? k : k + 1; if (nk < 1) return; const a = o.up ? V3(nk, -0.77, 0, S.L + 0.05) : V3(nk, -0.77, 0, -0.05), b = o.up ? V3(nk, -0.77, 0, S.L - 0.8) : V3(nk, -0.77, 0, 0.8); tgt = Math.abs(P.pos.x - a.x) < 0.3 ? b : a; if (P.hole === k && tgt === a && Math.sign(P.pos.x) !== Math.sign(a.x)) tgt = g.well.onLanding(k, 0, 0.43, 0); }
    const d = P.pos; face(Math.atan2(-(tgt.x - d.x), -(tgt.z - d.z)), P.zone === 'F' && !o.up ? -0.42 : -0.12); K.fwd = !(ch || o.wait); K.run = !!o.run; };
  bot.play = async (sec, o = {}, stop) => { let last = g.objKey, ls = ''; const r = await g.skip(sec, stop, () => { bot.think(o); const s = document.getElementById('sub').innerText.replace(/\n/g, ': '); if (s && s !== ls) { bot.log.push(`${g.dir.time.toFixed(0)} L${g.disp(P.k)} ${s.slice(0, 70)}`); ls = s; } }); K.fwd = K.run = false; return r; };
}
