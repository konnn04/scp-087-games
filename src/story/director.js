import * as THREE from 'three';
import { S, puddle, gouge, ledPuck } from '../world/stairwell.js';
import { Player } from '../player.js';
import { makeFace, makeSitter, makeBlanket, makeChild } from '../world/entities.js';
import { LINES } from './lines.js';
import { T } from './i18n.js';
import { depth, CUT } from './depth.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ABORT = Symbol('abort');

export class Director {
  constructor(g) { this.g = g; this.waiters = []; this.time = 0; this.run = 0; }
  // ── flow primitives (game time, pausable, abortable) ──
  until(fn) { const run = this.run; return new Promise((ok, no) => this.waiters.push({ fn, ok, no, run })); }
  wait(s) { const t = this.time + s; return this.until(() => this.time >= t); }
  abort() { this.run++; const w = this.waiters; this.waiters = []; w.forEach(x => x.no(ABORT)); }
  tick(dt) { this.time += dt; const w = this.waiters; this.waiters = []; for (const x of w) { let r; try { r = x.fn(); } catch (e) { console.error(e); } r ? x.ok(r) : this.waiters.push(x); } }
  spawn(p) { p.catch(e => { if (e !== ABORT) console.error(e); }); }

  async say(id, o = {}) {
    await this.until(() => !this.talking); this.talking = true;
    const g = this.g, [who, en, vi] = LINES[id], a = g.audio, buf = a.voice[id], d = Math.max(buf ? buf.duration : 0, 1 + (en.length) * 0.042);
    try {
      const radio = who === 'doc' || who === 'fake'; if (radio) { a.play('burst', { vol: who === 'fake' ? 0.035 : 0.11, wet: 0, bus: 'vox' }); g.radioLive = who === 'doc' ? 1 : 0; }
      a.play(id, { voice: true, bus: radio ? 'vox' : 'sfx', wet: radio ? 0 : o.wet ?? 0.12, vol: o.vol ?? (radio ? 0.95 : 1.2), pos: o.pos, lpf: o.lpf || 0, ref: o.ref ?? 2.2, rate: o.rate ?? 1 });
      if (!radio && !o.off) a.mic = 0.6;
      g.ui.sub(who, en, vi, d); await this.wait(d + (o.tail ?? 0.35));
    } finally { this.talking = false; g.radioLive = 0; }
  }
  async choice(keys, time = 9) { // -> index, or -1 for silence
    const g = this.g, end = this.time + time; g.pick = null; g.ui.choice(keys.map(k => T(k)));
    try { const r = await this.until(() => { g.ui.choiceTime((end - this.time) / time); if (g.pick != null && g.pick < keys.length) return { i: g.pick }; if (this.time > end) return { i: -1 }; });
      if (r.i >= 0 && keys[r.i] !== 'c_none') { const q = keys[r.i]; g.ui.sub('you', T(q), T(q), 1.6); await this.wait(1.1); } else g.stats.silent++; return r.i; } finally { g.ui.choice(null); }
  }
  obj(k) { this.g.ui.objective(k); this.g.objKey = k; }
  prog() { const p = this.g.player; if (p.zone === 'hall') return -1; if (p.zone === 'L') return p.k; const t = p.k & 1 ? p.pos.z : S.L - p.pos.z; return p.k - 1 + clamp(t / S.L, 0.001, 0.999); }
  reach(k) { return this.until(() => this.prog() >= k); }
  use(label, pos, fn, { r = 1.75, dot = 0.72, once = true, when, page } = {}) { const it = { label, pos, r, dot, when, page, fn: () => { if (once) this.g.unuse(it); fn(); } }; this.g.uses.push(it); return it; }
  used(label, pos, o) { let d = false; this.use(label, pos, () => { d = true; }, o); return this.until(() => d); }
  lampSet(on, silent) { const g = this.g; if (g.lampOn === on) return; g.lampOn = on; if (!silent) g.audio.play('click', { vol: 0.5, wet: 0.2 }); }
  async lampFail(d = 1, back = true) { const g = this.g; g.lampLock = true; g.audio.play('stat', { vol: 0.25, wet: 0 }); for (let i = 0; i < 4; i++) { g.lampPower = Math.random() * 0.6; await this.wait(rnd(0.03, 0.09)); } g.lampPower = 0; await this.wait(d); if (back) { for (let i = 0; i < 5; i++) { g.lampPower = Math.random(); await this.wait(rnd(0.03, 0.08)); } g.lampPower = 1; } g.lampLock = false; }
  async glitch(v, d) { const g = this.g; g.glitch = Math.max(g.glitch, v); g.audio.level('stat', v * 0.35, 0.02); await this.wait(d); g.audio.level('stat', 0, 0.1); }
  showFace(pos, { self = 0, blink = 0, scale } = {}) { const f = this.g.face; scale ??= pos.distanceTo(this.g.cam.position) < 0.6 ? 1.5 : 1.75; f.userData.g = this.g; this.g.gl = null; f.position.copy(pos); f.visible = true; f.scale.setScalar(scale); f.userData.shroud.scale.set(1.9 / scale, 2.1 / scale, 1); f.userData.u.uSelf.value = self; f.userData.blink(blink); f.lookAt(this.g.cam.position); return f; }
  hideFace() { this.g.face.visible = false; }
  async gap(mins, offset, extra = 0, hold = false) { // jump cut in a long recording
    const g = this.g, p = g.player; p.frozen = true; g.ui.objective(null); await this.glitch(0.8, 0.25); g.fade = 1; g.fadeT = 1; g.clock += mins * 60 + extra; g.dispOff = offset; g.ui.gap(mins); 
    for (let i = 0; i < 9; i++) { g.audio.play('step', { vol: 0.24 - i * 0.012, wet: 0.5, delay: i * 0.33 }); } await this.wait(4.2); g.ui.gap(null); if (hold) return; /* the next part starts somewhere else and fades in itself */ g.fadeT = 0; await this.glitch(0.5, 0.2); p.frozen = false;
  }
  led(k, x, h, on = true, u) { // puck on the landing wall
    const st = this.g.well, o = ledPuck(), uu = u ?? Math.sqrt(Math.max(0, S.R * S.R - x * x)) - 0.012; st.onLanding(k, x, uu, h, o.position); const c = st.onLanding(k, 0, 0, h); o.lookAt(c); o.userData.set(on ? 1 : 0); st.addProp(k, o); this.g.leds.push(o); return o;
  }
  face2wall(k, obj, x, u, h) { this.g.well.onLanding(k, x, u, h, obj.position); obj.rotation.y = k & 1 ? Math.PI : 0; }

  // ── chapters ──
  async play(part) {
    this.abort(); const run = this.run, g = this.g; this.talking = false; this.ending = null;
    try { for (let p = part; p <= 8; p++) { g.reset(p); g.save(p); await this['part' + p](); if (this.ending) break; if (run !== this.run) return; } if (run === this.run) g.finish(this.ending); }
    catch (e) { if (e !== ABORT) { console.error(e); } }
  }

  async part0() {
    const g = this.g, p = g.player, a = g.audio, H = g.hall, hale = g.people.hale, tech = g.people.tech;
    g.ui.hud(false); g.fade = g.fadeT = 1; p.frozen = true; g.hasLamp = false; g.ledOK = false; g.pack = 0; H.level = 1; a.noBreath = true;
    p.teleport('hall', 0, 0, -14.4, Math.PI); p.camP = p.aimP = 0;
    hale.position.set(0.86, 0, -2.75); hale.rotation.y = Math.PI * 1.2; tech.position.set(0, 0, -13.72); tech.rotation.y = Math.PI; p.bodies = [hale.position];
    H.door.rotation.y = 0; H.door.userData.shown = true; H.foam.visible = false; H.lockLed.material.color.set(0xff2211); p.doorOpen = false;
    await this.wait(1.2); for (const t of ['t1', 't2', 't3']) { g.ui.card(T(t)); await this.wait(t === 't3' ? 2.4 : 3); g.ui.card(null); await this.wait(0.7); }
    this.spawn((async () => { await this.say('p01'); })()); await this.wait(3.2); g.ui.sub('you', 'D-7714.', 'D-7714.', 1.4); await this.wait(1.6);
    await this.say('p02'); 
    // camera is being fitted: the technician fills the lens
    const t0 = this.time, eye = 1.56; p.cine = (c) => { const t = this.time - t0, j = Math.exp(-t * 0.5); c.position.set(0.02 + Math.sin(t * 1.7) * 0.012 * (1 + j), eye + Math.sin(t * 2.3) * 0.01 + Math.sin(t * 9) * 0.006 * j, -14.34 + Math.sin(t * 1.1) * 0.02); c.rotation.set(0.03 + Math.sin(t * 2.9) * 0.05 * j + Math.sin(t * 11) * 0.012 * j, Math.PI + Math.sin(t * 1.9) * 0.07 * j, 0.32 * Math.exp(-t * 0.8) + Math.sin(t * 2.4) * 0.05 * j, 'YXZ'); };
    a.noBreath = false; g.fadeT = 0; g.fillBoost = 1.1; a.play('click', { vol: 0.7, wet: 0 }); this.spawn(this.glitch(0.7, 0.3)); a.play('slap', { vol: 0.5, delay: 0.5, wet: 0 }); a.play('slap', { vol: 0.35, delay: 1.1, wet: 0 }); g.ui.hud(true);
    await this.say('p04', { pos: V(0, 1.6, -13.7), wet: 0.1 }); await this.say('p05', { pos: V(0, 1.6, -13.7), wet: 0.1 });
    this.pageUse('n1', V(1.24, 1.55, -4.6), { dot: 0.9 });
    // she steps aside
    { const s = this.time; await this.until(() => { const t = clamp((this.time - s) / 1.8), e = ss(0, 1, t); tech.position.set(-0.8 * e, Math.abs(Math.sin(t * Math.PI * 3)) * 0.012, -13.72 - 0.5 * e); tech.rotation.y = Math.PI + 1.2 * e; return t >= 1; }); }
    p.bodies = [hale.position, tech.position]; p.cine = null; g.fillBoost = 0; p.frozen = false; p.camY = p.aimY = Math.PI; this.spawn((async () => { await this.say('p03'); await this.say('p06'); })()); this.obj('o_walk'); g.ui.keys(true);
    await this.until(() => p.pos.z > -4.9); g.ui.keys(false);
    await this.until(() => !this.talking); await this.say('p07', { pos: hale.position.clone().setY(1.62) });
    this.obj('o_take'); await Promise.all([this.used('u_lamp', V(-0.92, 0.95, -3.35), { r: 2 }).then(() => { g.tableLamp.visible = false; g.hasLamp = true; g.lampOn = false; a.play('slap', { vol: 0.6 }); a.play('tick', { vol: 0.2 }); }), this.used('u_pack', V(-0.92, 0.9, -2.78), { r: 2 }).then(() => { g.tablePack.visible = false; g.pack = 20; a.play('slap', { vol: 0.7, rate: 0.7 }); a.play('foam', { vol: 0.25, rate: 1.6 }); })]);
    this.obj(null); const hp = hale.position.clone().setY(1.62); const c = await this.choice(['c_down', 'c_many', 'c_none'], 10); await this.say(c === 0 ? 'p08' : c === 1 ? 'p09' : 'p10', { pos: hp });
    g.lampLock = false; this.spawn(this.say('p11')); this.obj('o_test'); await this.until(() => g.lampOn && Math.cos(p.camY) > 0.75); await this.wait(1.6); await this.say('p12'); this.obj(null);
    await this.say('p13', { pos: hp }); await this.say('p14');
    a.play('buzz', { pos: V(0, 1.2, -1.7), vol: 0.5 }); H.lockLed.material.color.set(0x33ff55); await this.wait(0.9); a.play('bolt', { pos: V(-0.3, 1.2, -1.7), vol: 0.9 }); await this.wait(0.6); a.play('creak', { pos: V(0, 1.2, -1.7), vol: 0.8, wet: 0.5 });
    a.level('drone', 0.35, 3); { const s = this.time; await this.until(() => { const t = clamp((this.time - s) / 3.2); H.door.rotation.y = 1.75 * ss(0, 1, t); return t >= 1; }); }
    p.doorOpen = true; this.obj('o_enter'); this.spawn(this.say('p15')); await this.until(() => p.zone !== 'hall' && p.landingU() < 1.0);
    p.doorOpen = false; H.foam.visible = true; await this.closeDoor(); g.ui.card(T('tN'), 'SCP-087'); await this.wait(3.4); g.ui.card(null);
  }
  async closeDoor() { const g = this.g, H = g.hall, a = g.audio; a.play('creak', { pos: V(0, 1.2, -1.7), vol: 0.6, wet: 0.6 }); const s = this.time; await this.until(() => { const t = clamp((this.time - s) / 2.4); H.door.rotation.y = 1.75 * (1 - t * t); return t >= 1; }); a.play('door', { pos: V(0, 1.2, -1.7), vol: 1, wet: 0.9 }); g.player.jolt = 0.5; await this.wait(0.7); a.play('bolt', { pos: V(-0.3, 1.2, -1.7), vol: 0.7, wet: 0.7, lpf: 1400 }); H.level = 0; }

  startWell(k, off) { // common state for any part that begins in the shaft
    const g = this.g, p = g.player, a = g.audio; g.ui.hud(true); g.fadeT = 0; p.frozen = false; p.cine = null; g.hasLamp = true; g.lampOn = true; g.lampPower = 1; g.lampLock = false; g.ledOK = true; g.dispOff = off; g.hall.level = 0; g.hall.door.rotation.y = 0; g.hall.foam.visible = true; p.doorOpen = false; a.noBreath = false; a.level('drone', 0.4, 2); if (p.zone === 'hall' || Math.round(this.prog()) !== k) p.teleport('L', k, k & 1 ? -0.6 : 0.6, 0.45, Player.downYaw(k)); g.nag = true;
  }
  async part1() {
    const g = this.g, p = g.player, a = g.audio; this.startWell(0, 0); this.wallPage('n2', 3, -0.75); g.pack = Math.max(g.pack, 20); g.ledOK = false; g.nag = false; p.gate = k => (k === 0 && !g.flags.shone) || (k === 1 && !g.flags.l1);
    a.level('shepard', 0.012, 8); this.obj('o_shine'); this.spawn(this.say('a01')); await this.until(() => Math.cos(p.camY) < -0.6 && p.camP < 0.05 && !this.talking && this.time > 2); await this.wait(0.8);
    let c = await this.choice(['c_nine', 'c_nob', 'c_out'], 12); g.flags.shone = true; if (c === 2) { g.stats.refuse++; await this.say('a03'); } else await this.say('a02');
    this.obj('o_l1'); g.nag = true;
    // refusal: knock on the door before ever reaching the bottom of the first flight
    let kn = 0, first = false; const door = this.use('u_knock', V(0, 1.4, -1.55), () => { g.knock(); kn++; }, { once: false, r: 1.5, dot: 0.8 });
    const r = await this.until(() => this.prog() >= 1 ? 1 : kn >= 6 ? 2 : 0); g.unuse(door); if (r === 2) return this.refusal();
    // only the subject hears it: the MIC meter stays flat
    a.cry.on = true; a.cry.rec = false; a.cry.dist = 1; a.cry.t = 0.1; this.obj(null); g.nag = false; await this.wait(3.4); await this.say('a04'); c = await this.choice(['c_child', 'c_noth'], 9); await this.say(c === 0 ? 'a05' : 'a05b');
    g.ledOK = true; this.obj('o_led'); await this.until(() => g.ledAt(1)); await this.wait(0.8);
    this.spawn(this.say('a06')); this.obj('o_off'); await this.until(() => !g.lampOn); this.obj(null); a.play('sob', { pos: V(0, -8, 1.5), vol: 0.24, wet: 0.8, lpf: 900 }); await this.wait(5.5); g.addGlimpse('below', 1, true); this.obj('o_on'); await this.say('a07'); await this.until(() => g.lampOn); g.flags.l1 = true; p.gate = null; this.obj('o_down'); g.nag = true;
    await this.reach(2); a.cry.rec = true; a.mic = 0.4; await this.wait(1); await this.say('a08'); 
    g.addGlimpse('behind', 3); await this.reach(3); await this.wait(0.5); await this.say('a17'); c = await this.choice(['c_radio', 'c_none'], 7); await this.say(c === 0 ? 'a18' : 'a18b'); await this.reach(4); await this.wait(0.7); await this.say('a09'); c = await this.choice(['c12', 'c13', 'c14'], 9); await this.say('a10'); 
    // the light on landing 4/5 goes dark the moment it is out of sight; one footstep too many
    await this.reach(5); g.echo = 1; await this.until(() => this.prog() >= 5.2); if (!g.ledAt(5) && this.prog() >= 5.3) { this.spawn(this.say('a13')); } g.flags.kill5 = true;
    await this.reach(6); for (const l of g.leds) if (l.userData.k === 5) l.userData.set(0); await this.wait(0.6); this.obj('o_back'); this.spawn(this.say('a11')); await this.until(() => p.zone === 'L' && p.k === 6 ? Math.abs(Math.atan2(Math.sin(p.camY - Player.downYaw(5) - Math.PI), Math.cos(p.camY - Player.downYaw(5) - Math.PI))) < 0.8 && p.camP > -0.35 : this.prog() > 6.6); g.glimpseNow('behind', 6); await this.wait(1.8); await this.until(() => !this.talking); c = await this.choice(['c_outl', 'c_see'], 9); await this.say('a12'); this.obj('o_down'); g.stressBase = 0.16; a.level('shepard', 0.03, 8);
    await this.reach(7); await this.wait(2.5); await this.gap(9, 9);
  }
  async refusal() { const g = this.g, H = g.hall; g.nag = false; await this.wait(1); await this.say('r01'); H.level = 1; g.lampPower = 0.3; g.people.hale.position.set(-0.22, 0, -2.55); g.people.hale.rotation.y = 0.12; g.audio.play('bolt', { pos: V(-0.3, 1.2, -1.7), vol: 1 }); await this.wait(0.8); g.audio.play('creak', { pos: V(0, 1.2, -1.7), vol: 0.8 }); H.door.userData.shown = true; const s = this.time; this.spawn(this.say('r02', { pos: V(0.4, 1.6, -2.3) })); await this.until(() => { const t = clamp((this.time - s) / 2.6); H.door.rotation.y = 1.75 * ss(0, 1, t); return t >= 1; }); await this.wait(1.6); g.fadeT = 1; await this.wait(2); g.ui.hud(false); for (const k of ['refuse1', 'refuse2', 'refuse3']) { g.ui.card(T(k)); await this.wait(3.4); g.ui.card(null); await this.wait(0.8); } this.ending = 'refuse'; }

  async part2() { // k 8..13 shown as 17..22
    const g = this.g, p = g.player, a = g.audio, w = g.well; if (this.prog() < 7) p.teleport('L', 7, -0.6, 0.45, Player.downYaw(7)); this.startWell(7, 9); g.pack = Math.min(g.pack || 14, 14); a.cry.on = true; a.cry.rec = true; a.cry.dist = 1; g.stressBase = 0.16; a.level('shepard', 0.035, 6); g.echo = 0.5; p.gate = k => (k === 8 && !g.flags.stain) || (k === 9 && !g.flags.old) || (k === 12 && !g.flags.wall); g.ledSkip.add(12);
    const rel = makeFace({ relief: w.concrete }); this.face2wall(12, rel, 0.02, S.R - 0.01, 1.5); rel.userData.blink(1); rel.scale.setScalar(1.34); w.addProp(12, rel); const pd = puddle(); w.onLanding(8, -0.15, 0.85, 0.004, pd.position); w.addProp(8, pd); g.wetAt = { k: 8, x: -0.15, u: 0.85, r: 0.45 }; w.variant(11, { steps: 14 }); this.wallPage('n3', 10, 0.8);
    this.obj('o_down'); await this.reach(8); await this.wait(0.8); g.nag = false; this.obj('o_stain'); this.spawn(this.say('b01')); await this.used('u_look', pd.position.clone(), { r: 2, dot: 0.6 }); p.autoCrouch = 1; await this.until(() => !this.talking); await this.wait(0.8); let c = await this.choice(['c_rust', 'c_wet'], 9); p.autoCrouch = 0; await this.say('b02'); await this.say('b03'); g.flags.stain = true; this.obj('o_down'); g.nag = true;
    // someone else's light, dark, at exactly the place you would have chosen
    const old = this.led(9, 0.35, 1.45, false); g.ledSkip.add(9); await this.reach(9); this.obj('o_old'); await this.used('u_ledon', old.position.clone(), { r: 1.9 }); await g.handTo(old.position, 'press'); g.flags.old = true; old.userData.set(1); a.play('click', { pos: old.position, vol: 0.5 }); await this.say('b04'); this.obj('o_down'); g.pack++; g.addGlimpse('corner', 9);
    await this.reach(10.4); old.userData.set(0); this.spawn((async () => { await this.wait(0.8); a.play('click', { pos: old.position, vol: 0.5, wet: 0.8 }); })()); g.echo = 1;
    await this.reach(11); await this.wait(0.8); await this.say('b05'); c = await this.choice(['c13', 'c14'], 9); await this.say(c === 0 ? 'b07' : 'b06'); g.addGlimpse('below', 11); 
    // the wall
    a.level('shepard', 0.05, 6);
    await this.reach(12); this.obj('o_led'); g.ledSkip.delete(12); g.ledSnap = { k: 12, x: 0.27, h: 1.56 }; await this.until(() => g.ledAt(12)); g.ledSnap = null; p.gate = null; g.flags.wall = true; g.nag = false;
    // the light comes on fifteen centimetres from it
    const f0 = g.cam.getWorldDirection(V()); const near = p.pos.distanceTo(rel.position.clone().setY(p.pos.y)) < 1.7; if (near) { g.tug = { pos: rel.position.clone(), k: 7, t: this.time + 3.4 }; } g.lampLock = true; const wl = g.ledAt(12); if (wl) wl.userData.rake = 1; { const rp = rel.getWorldPosition(V()); if (g.offAxis(rp) < 0.6) g.stillNow('wall', false, rp); } await this.wait(0.5); a.play('stat', { vol: 0.2, wet: 0 }); for (const v of [0.4, 0.05, 0.6, 0]) { g.lampPower = v; await this.wait(0.07); } g.zoomT = 2.1; await this.wait(1.45); for (let i = 0; i <= 10; i++) { rel.userData.blink(1 - i / 10); await this.wait(0.035); } a.play('inhale', { pos: rel.position, vol: 1.3, wet: 0.1, rate: 0.7 }); await this.wait(0.8); a.play('sting', { vol: 0.85, bus: 'scare', wet: 0.4 }); p.jolt = 1.2; g.stress = 1; this.spawn(this.lampFail(1.5)); g.ledAt(12)?.userData.set(0); g.zoomT = 1; w.removeProp(rel); await this.wait(2.3); g.ledAt(12)?.userData.set(1);
    await this.wait(1.2); await this.say('b08'); c = await this.choice(['c_yes', 'c_no'], 9); await this.say('b09'); this.obj('o_cont'); g.nag = true; g.addGlimpse('behind', 13); await this.reach(12.9); await this.wait(0.2); await this.gap(22, 9, 0, true);
  }
  async part4() { // k 13 = 51
    const g = this.g, p = g.player, a = g.audio, w = g.well; p.teleport('L', 13, -0.6, 0.6, Math.PI); this.startWell(13, 38); g.pack = Math.min(g.pack || 11, 11); a.cry.on = true; a.cry.dist = 1; g.stressBase = 0.26; a.level('shepard', 0.055, 6); g.nag = false; g.echo = 0.6; w.variant(14, { smashed: true }); this.wallPage('n5', 14, 0.7);
    const go = gouge(); w.onLanding(13, 0, 0, 0, go.position); go.rotation.y = w.yaw(13); w.addProp(13, go); const gp = w.onLanding(13, 0, S.R - 0.05, 1.38); g.ledSkip.add(13); p.gate = k => k === 13 && !g.flags.fifty;
    await this.wait(1); this.obj('o_wall'); this.spawn(this.say('c01')); await this.used('u_touch', gp, { r: 1.9 }); await this.until(() => !this.talking); await g.handTo(gp, 'touch'); let c = await this.choice(['c_glass', 'c_none'], 8); await this.say('c02'); await this.wait(0.6);
    // ── the dark ──
    this.spawn(this.say('c03')); this.obj('o_dark'); await this.until(() => !g.lampOn && !this.talking); for (const l of g.leds) l.userData.set(0); await this.wait(4); a.cry.on = false; a.level('drone', 0.12, 1.2); a.level('shepard', 0, 1); g.sig = 0; g.stressBase = 0.42; await this.wait(5);
    const side = () => { const y = p.camY; return p.pos.clone().add(V(-Math.cos(y) * 0.42, 1.5, Math.sin(y) * 0.42)); }; a.play('exhale', { pos: side(), vol: 0.85, rate: 0.62, wet: 0.05, ref: 0.6 }); await this.wait(3.4); a.play('inhale', { pos: side(), vol: 0.7, rate: 0.6, wet: 0.05, ref: 0.6 }); await this.wait(2.2);
    await this.say('c04'); this.obj('o_on'); let obeyed = null; { const t = this.time; await this.until(() => g.lampOn || this.time - t > 1.8); }
    if (g.lampOn) { obeyed = true; this.dread(); }
    else { this.spawn(this.say('c05')); this.obj('o_dark'); const t = this.time; await this.until(() => g.lampOn || (this.time - t > 10 && !this.talking)); if (g.lampOn) { obeyed = true; this.dread(); } }
    if (obeyed) { await this.wait(2.6); await this.say('c05'); await this.choice(['c_yours', 'c_none'], 7); this.lampSet(true); }
    else { a.play('f02', { voice: true, pos: side(), vol: 0.55, wet: 0, ref: 0.6, rate: 0.9 }); g.ui.sub('child', LINES.f02[1], LINES.f02[2], 2.2); await this.wait(3); this.obj('o_on'); await this.say('c06'); await this.until(() => g.lampOn); }
    // ── first open sighting: bottom of the flight, exactly at the edge of the light ──
    g.stressBase = 0.45; a.level('drone', 0.4, 3); await this.wait(1.4); a.cry.on = true; a.cry.dist = 0.96; const fp = w.toWorld(14, -0.72, -S.H + 1.46, S.L + 0.12); this.showFace(fp, { self: 0.03 }); p.limit = { k: 14, t: S.L - 1.7 }; g.flags.fifty = true; this.obj('o_cont'); this.spawn(this.say('c10'));
    await this.until(() => g.seen(g.face.position) && this.dist(g.face) < 5.4 && (p.zone === 'F' || Math.abs(g.offAxis(g.face.position)) < 0.35)); g.stillNow('open', true); a.play('sting', { vol: 0.32, rate: 0.6, wet: 0.8, bus: 'scare' }); a.level('shepard', 0.09, 3); g.stress = 0.95; g.stressBase = 0.7; await this.wait(1.6); await this.say('c07'); await this.choice(['c_mov', 'c_none'], 7); this.obj('o_app'); await this.say('c08');
    { const t = this.time; let bl = false; await this.until(() => { if (!bl && this.time - t > 5) { bl = true; this.spawn(this.blink(1)); } return this.dist(g.face) < 2.35 || this.prog() < 12.6; }); }
    await this.blink(1.4); { const s = this.time, o = g.face.position.clone(), d = g.cam.position.clone().sub(o).normalize().multiplyScalar(0.5); a.play('crack', { pos: o, vol: 1.1, wet: 0.4 }); await this.until(() => { const t = clamp((this.time - s) / 0.09); g.face.position.copy(o).addScaledVector(d, t); return t >= 1; }); }
    a.play('screech', { vol: 0.55, bus: 'scare', wet: 0.2, rate: 1.1 }); p.jolt = 1; this.spawn(this.glitch(0.7, 0.5)); await this.wait(0.22); g.lampPower = 0; this.hideFace(); p.limit = null; await this.lampFail(2.4); g.stress = 1; await this.wait(1.5); await this.say('c09'); this.obj('o_cont'); g.nag = true; g.stressBase = 0.38; g.addGlimpse('corner', 14); g.addGlimpse('behind', 15); await this.reach(15); await this.wait(1.8); await this.gap(16, 38, 0, true);
  }
  dist(o) { return o.position.distanceTo(this.g.cam.position); }
  // She is already at arm's length when the camera comes round: one still beat, the lunge, then the picture sticks on her.
  async ghostScare(d) {
    const g = this.g, a = g.audio, G = g.ghost, c = g.cam.position, yaw = Math.atan2(-d.x, -d.z), s = this.time; this.hideFace(); G.visible = true; g.stress = 1; g.stats.heart = 187; g.sig = 4; a.level('drone', 0, 0.05); a.level('shepard', 0, 0.05);
    const pose = (r, roll, y, glow) => { G.position.copy(c).addScaledVector(d, r); G.position.y += y; G.rotation.set(0, yaw, roll); G.userData.glow(glow); };
    let hit = false; await this.until(() => {
      const t = this.time - s, j = Math.sin(t * 71) * 0.012 + Math.sin(t * 113) * 0.008;
      g.lampPower = t < 0.42 ? 0.35 + 0.3 * Math.random() : 0.1 + 0.12 * Math.random(); if (t < 0.42) { pose(0.95, 0.16, -0.03, 0.05 + 0.05 * (Math.sin(t * 60) > 0)); return false; }
      if (!hit) { hit = true; g.ae = 0.6; g.zoomT = 1.38; g.glitch = 0.3; g.player.jolt = 1; a.play('thump', { vol: 1, bus: 'scare' }); if (!a.play('scream', { vol: 1, wet: 0.12, bus: 'scare' })) a.level('screech', 0.85, 0.02); else a.level('screech', 0.3, 0.02); }
      const q = clamp((t - 0.42) / 0.13), e = 1 - (1 - q) ** 3, z = clamp((t - 0.6) / 1.1); pose(0.95 - 0.53 * e - 0.10 * z + j, 0.16 + 0.12 * e + j * 5, -0.03 + 0.06 * e + j, 0.12 + 0.62 * e * (Math.sin(t * 47) > -0.75 ? 1 : 0.35)); g.ae = 0.6; return t > 1.75;
    });
    pose(0.31, 0.3, 0.04, 0.7); await this.wait(0.04); g.stillNow('ghost', true, G.position); g.gfx.freeze(g.scene, g.cam); g.frozenFeed = true; g.glitch = 0.5; a.level('screech', 0.5, 0.02); await this.wait(0.9);
    a.level('screech', 0.12, 0.1); g.gfx.u.uFreeze.value = 0; g.frozenFeed = false; g.zoomT = 1; G.visible = false; G.userData.glow(0); g.lampPower = 1;
  }
  async blink(s = 1) { const f = this.g.face, t = this.time, d = 0.26 / s; await this.until(() => { const q = (this.time - t) / d; f.userData.blink(q < 0.5 ? q * 2 : Math.max(0, 2 - q * 2)); return q >= 1; }); }
  dread() { // the lamp was not supposed to be on
    const g = this.g, a = g.audio; this.spawn((async () => { const d = g.cam.getWorldDirection(V()); d.y *= 0.3; d.normalize(); const pos = g.cam.position.clone().addScaledVector(d, 0.44).add(V(0.02, -0.03, 0)); this.showFace(pos); g.ae = 0.3; g.cam.zoom = g.zoomT = 1.45; a.play('screech', { vol: 0.9, bus: 'scare' }); a.play('thump', { vol: 1, bus: 'scare' }); g.stress = 1; g.player.jolt = 1.6; g.glitch = 0.55; await this.wait(0.36); g.lampPower = 0; this.hideFace(); g.zoomT = 1; await this.lampFail(1.6); })());
  }

  async part7() { // k 16 = 89
    const g = this.g, p = g.player, a = g.audio, w = g.well; p.teleport('L', 15, -0.6, 0.45, Player.downYaw(15)); this.startWell(15, 73); g.sig = 0; g.pack = Math.min(g.pack || 9, 9); a.cry.on = true; a.cry.dist = 0.95; g.stressBase = 0.34; a.level('shepard', 0.06, 6); g.echo = 1; g.nag = false;
    w.variant(16, { hole: true, ceilHole: true }); p.hole = 16; g.ledSkip.add(16); this.obj('o_down'); this.spawn((async () => { await this.wait(1.5); await this.say('j07'); })()); await this.reach(16); p.gate = k => k === 16 && !g.flags.hole; await this.wait(0.7); const hc = w.onLanding(16, 0, S.HOLE.u, 0);
    this.spawn(this.say('e01')); this.obj('o_drop'); await this.used('u_drop', hc.clone(), { r: 2.1, dot: 0.6 }); g.pack--; const L = ledPuck(); L.userData.set(1); L.position.copy(hc).add(V(0, 0.9, 0)); g.scene.add(L); g.leds.push(L); L.userData.k = 16; L.userData.free = true; a.play('click', { vol: 0.4 }); this.obj(null); p.autoLook = hc.clone().add(V(0, -1, 0));
    { let v = 0, s = this.time; await this.until(() => { v += 9.8 * g.dt * 0.55; L.position.y -= v * g.dt; L.rotation.x += g.dt * 5; L.rotation.z += g.dt * 3; return this.time - s > 1.7; }); } L.visible = false; L.userData.set(0); await this.wait(2.4);
    // four seconds later something far below answers with a lamp
    const glow = g.holeGlow; glow.position.copy(hc).add(V(0, -2.4, 0)); glow.visible = true; { const s = this.time; await this.until(() => { const t = this.time - s; glow.material.opacity = ss(0, 0.12, t) * (1 - ss(1.75, 1.85, t)) * 0.75; return t > 2; }); } glow.visible = false; p.autoLook = null; await this.wait(1.1);
    // and the light you dropped arrives. from the ceiling.
    { const b = hc.clone().add(V(0.0, S.CEIL + 1.5, 0)); L.visible = true; L.userData.set(1); L.position.copy(b); const side = w.onLanding(16, 0.72, 0.42, 0.02); let v = 1; const s = this.time; await this.until(() => { v += 9.8 * g.dt; L.position.y -= v * g.dt; const q = clamp((b.y - L.position.y) / (b.y - side.y)); L.position.x = b.x + (side.x - b.x) * q * q; L.position.z = b.z + (side.z - b.z) * q * q; L.rotation.x += g.dt * 9; return L.position.y <= side.y; }); L.position.copy(side); L.rotation.set(-Math.PI / 2, 0, 0); a.play('tick', { pos: side, vol: 1.1, wet: 0.7 }); a.play('tick', { pos: side, vol: 0.5, wet: 0.7, delay: 0.17, rate: 1.1 }); a.play('tick', { pos: side, vol: 0.3, wet: 0.7, delay: 0.27, rate: 1.2 }); g.stress = Math.max(g.stress, 0.85); p.jolt = 0.4; }
    await this.wait(0.8); await this.used('u_pick', L.position.clone(), { r: 2.2, dot: 0.55 }); L.visible = false; L.userData.set(0); g.pack++; a.play('slap', { vol: 0.4 }); await this.say('e02'); await this.choice(['c_same', 'c_dk'], 9); g.flags.hole = true; this.obj('o_down'); g.addGlimpse('below', 16);
    await this.reach(17); 
    // ── D-9884 ──
    const sit = makeSitter(); w.onLanding(18, 0.05, 1.12, 0, sit.position); sit.rotation.y = w.yaw(18) + Math.PI + 0.25; w.addProp(18, sit); g.anim.push(sit); p.blocks = [{ k: 18, x: 0.05, u: 1.12, r: 0.62 }]; g.ledSkip.add(18); const sp = sit.position.clone().add(V(0, 0.62, 0)); a.cry.on = false; a.level('shepard', 0.02, 2);
    this.obj(null); await this.until(() => this.prog() >= 17.45); p.gate = k => k === 18; await this.say('e03'); this.obj('o_talk'); await this.used('u_talk', sp, { r: 2.4, dot: 0.6 }); p.autoCrouch = 1; const Z = (id) => this.say(id, { pos: sp, wet: 0.08, vol: 1.5, ref: 1.6 }); await Z('z01'); let c = await this.choice(['c_real', 'c_long'], 8); await Z('z02'); c = await this.choice(['c_find', 'c_here'], 10); await Z(c === 1 ? 'z03' : 'z03b'); await this.wait(0.5); await Z('z04'); await this.wait(0.8); await Z('z05'); await Z('z06'); c = await this.choice(['c_come', 'c_none'], 8); await Z('z08'); await this.wait(1.1); p.autoCrouch = 0;
    g.sig = 4; this.spawn(this.glitch(0.35, 0.3)); await this.say('e04'); g.sig = 0; await this.say('e05'); g.sig = 4; await this.wait(0.5); await Z('z07'); this.spawn(this.say('e06')); this.obj('o_up'); g.stressBase = 0.75; a.level('drone', 0.15, 1);
    // ── she got up without a sound ──
    const up = () => Math.cos(p.camY - (Player.downYaw(17) + Math.PI)) ; { const t = this.time; await this.until(() => up() > 0.45 || (p.zone === 'F') || this.time - t > 14); }
    p.vY = p.vP = 0; p.aimY = p.camY; p.aimP = p.camP; const d = g.cam.getWorldDirection(V()); p.frozen = true; sit.visible = false; await this.ghostScare(d); w.removeProp(sit); p.blocks = []; const bl = makeBlanket(); w.onLanding(18, 0.05, 1.0, 0, bl.position); w.addProp(18, bl);
    await this.chase();
  }
  async chase() {
    const g = this.g, p = g.player, a = g.audio, w = g.well; p.gate = null; p.frozen = false; p.speedMul = 1.55; g.sig = 0; p.aimY = Player.downYaw(18); p.aimP = -0.2; g.stress = 1; g.stressBase = 1; g.nag = false; g.ledOK = false; this.obj('o_run'); a.cry.on = true; a.cry.dist = 0.75; a.level('shepard', 0.16, 2); g.echo = 0; g.hint('run'); 
    p.trail.length = 0; for (let k = 19; k <= 32; k++) { const l = this.led(k, rnd(-0.7, 0.7), rnd(1.1, 1.8), true); l.userData.flick = 1; } g.chase = { lag: 1.5, next: this.time + 3 };
    const END = 27.5, s = this.time; let lampDead = false, wrong = 0;
    await this.until(() => {
      const q = clamp((this.prog() - 18) / (END - 18)); a.cry.dist = 0.75 - 0.72 * q; a.level('screech', 0.05 + 0.22 * clamp(1 - g.chase.lag / 1.6), 0.2); a.cry.t = Math.min(a.cry.t, 1.4);
      const still = p.realSpeed < 0.35 || this.prog() < g.chase.best - 0.15; g.chase.best = Math.max(g.chase.best || 0, this.prog()); g.chase.lag = clamp(g.chase.lag + (still ? -0.9 : 0.12) * g.dt, 0, 1.5);
      if (!lampDead && this.prog() > 23) { lampDead = true; this.spawn(this.lampFail(1.1)); }
      if (this.prog() > 25 && !wrong) { wrong = 1; this.showFace(w.toWorld(26, -0.77, -S.H + 1.5, S.L + 0.35), { self: 0.05 }); g.chase.hold = true; a.play('thump', { vol: 0.9, bus: 'scare' }); } // ahead of you as well
      if (wrong === 1 && this.prog() > 25.9) { wrong = 2; g.chase.hold = false; }
      return this.prog() >= END || g.chase.lag <= 0.02 || this.time - s > 95;
    });
    // ── the fall ──
    g.chase = null; this.hideFace(); p.frozen = true; g.ui.objective(null); a.play('gasp', { vol: 0.8, wet: 0.2 }); a.play('fall', { vol: 1, wet: 0.5 }); const c0 = g.cam.position.clone(), r0 = new THREE.Euler().copy(g.cam.rotation), k = Math.max(p.k, 19), land = w.onLanding(k, 0.1, 0.75, 0.13), yaw = w.yaw(k) + Math.PI * 0.86, t0 = this.time; g.leds.forEach(l => { l.userData.flick = 0; if (l.userData.k !== k) l.userData.set(0); });
    p.cine = c => { const t = this.time - t0, q = ss(0, 1.5, t); c.position.lerpVectors(c0, land, q); c.position.y += Math.sin(clamp(t / 1.5) * Math.PI) * 0.25 + Math.abs(Math.sin(t * 9)) * 0.10 * (1 - q); c.rotation.set(r0.x + (0.06 - r0.x) * q + Math.sin(t * 11) * 0.7 * (1 - q) * Math.min(1, t * 3), r0.y + (yaw - r0.y) * q + Math.sin(t * 7) * 0.5 * (1 - q) * Math.min(1, t * 3), 1.42 * q + Math.sin(t * 8) * 0.9 * (1 - q) * Math.min(1, t * 3), 'YXZ'); if (t > 1.5) { c.position.y += Math.sin(t * 1.4) * 0.003; } };
    await this.wait(1.5); p.jolt = 1; g.glitch = 0.6; a.level('screech', 0.03, 0.3); a.level('shepard', 0, 1); a.cry.dist = 0.05; a.cry.t = 0.4; g.lampPower = 0.35; g.stressBase = 0.55; g.tunnelT = 0.35; if (!g.ledAt(k)) this.led(k, -0.5, 1.2, true); await this.wait(6.2); a.cry.on = false; await this.wait(3.4);
    // it comes to look
    { const dir = V(0, 0, -1).applyEuler(g.cam.rotation), up = V(0, 1, 0), tg = g.cam.position.clone().addScaledVector(dir, 0.46).add(V(0, 0.05, 0)), st = tg.clone().add(V(0, 0.62, 0)).addScaledVector(dir, 0.25); this.showFace(st, { self: 0.02, scale: 1.5 }); g.zoomT = 1.55; const s = this.time; a.play('crack', { pos: tg, vol: 0.8, wet: 0.2 }); await this.until(() => { const t = (this.time - s) / 3.4; g.face.position.lerpVectors(st, tg, ss(0, 1, t)); g.face.lookAt(g.cam.position); g.face.rotateZ(0.9 * ss(0.1, 1, t)); return t >= 1; }); await this.wait(1.5); g.gfx.freeze(g.scene, g.cam); g.frozenFeed = true; a.level('screech', 0.7, 0.02); g.glitch = 0.8; await this.wait(0.7); }
    a.level('screech', 0, 0.01); g.fade = g.fadeT = 1; g.frozenFeed = false; g.gfx.u.uFreeze.value = 0; this.hideFace(); g.tunnelT = 0; await this.wait(1.6);
  }

  async part8() {
    const g = this.g, p = g.player, a = g.audio, w = g.well; g.fade = g.fadeT = 1; p.frozen = true; g.ui.hud(false); g.ui.objective(null); a.level('screech', 0); a.level('shepard', 0); a.level('drone', 0.12); a.cry.on = false; a.noBreath = false; g.stress = g.stressBase = 0.05; g.lampOn = true; g.hasLamp = true;
    // fourteen minutes and thirty-two seconds
    g.ui.novis(true); await this.wait(5); for (let i = 0; i < 8; i++) { a.play('heart2', { pos: g.cam.position.clone().add(V(0.3, 0.6, 0.2)), vol: 0.25 + i * 0.09, wet: 0.15 }); if (i === 3 || i === 6) a.play('crack', { vol: 0.5 + i * 0.05, wet: 0.2 }); await this.wait(0.74); } await this.wait(1.2); g.ui.novis(false);
    p.teleport('L', 9, 0.15, 0.8, w.yaw(9)); this.startWell(9, 0); g.fade = 1; g.fadeT = 0; g.pack = 0; g.ledOK = false; g.nag = false; g.lampPower = 0.55; g.lampDim = true; g.sig = 3; p.frozen = true; g.stress = 1; g.stressBase = 0.4; a.level('drone', 0.2); a.play('gasp', { vol: 1, wet: 0.3 });
    const n0 = 460; g.dispFn = k => n0 + (9 - k); // telemetry disagrees with the stairs
    for (let k = 1; k <= 9; k++) this.led(k, k === 9 ? -0.6 : rnd(-0.6, 0.6), rnd(1.25, 1.6), true);
    const s = this.time, base = g.cam.position.clone(), tp = p.pos.clone(); p.cine = c => { const t = this.time - s, q = ss(1.2, 4.2, t); c.position.set(tp.x, tp.y + 0.16 + (p.eye - 0.16) * q + Math.sin(t * 6) * 0.02 * (1 - q), tp.z); c.rotation.set(0.35 * (1 - q) + Math.sin(t * 2) * 0.08 * (1 - q), p.aimY + 0.4 * (1 - q), 1.3 * (1 - q), 'YXZ'); }; await this.wait(4.3); p.cine = null; p.camP = p.aimP = 0; p.frozen = false; p.canRun = false; { const b = makeBlanket(); w.onLanding(9, -0.72, 0.85, 0, b.position); w.addProp(9, b); this.floorPage('n11', 9, -0.6, 0.8, 0.14); }
    await this.wait(1.2); await this.say('f01'); await this.say('f01b'); this.obj('o_choice'); g.canCut = g.prog.pages.includes('n10');
    this.spawn((async () => { await this.wait(3); a.play('f02', { voice: true, pos: w.toWorld(10, -0.77, -S.H, S.L), vol: 0.75, wet: 0.5 }); g.ui.sub('child', LINES.f02[1], LINES.f02[2], 2.4); })());
    // lights die behind you, from whichever direction you came
    let dark = 9, said = false; const child = await this.until(() => { const q = this.prog(); while (dark > 1 && q < dark - 0.75) { const l = g.leds.find(l => l.userData.k === dark); if (l && l.userData.v) { l.userData.set(0); a.play('click', { pos: l.position, vol: 0.45, wet: 0.8 }); a.play('step', { pos: l.position, vol: 0.35, wet: 0.8, delay: 0.5 }); } dark--; } if (q < 5.6 && !said) { said = true; this.spawn(this.say('f03')); g.stressBase = 0.6; } if (g.flags.cut) return 3; if (q > 9.6) return 2; if (q <= 0) return 1; });
    if (child === 3) return this.endDark(); if (child === 2) { g.canCut = false; return this.endChild(); }
    try { await this.endKnock(); } catch (e) { if (e !== CUT) throw e; g.uses = []; await this.endDark(); }
  }
  async endKnock() {
    const g = this.g, p = g.player, a = g.audio, H = g.hall, dp = V(0, 1.35, -1.62); g.nag = false; g.stressBase = 0.45; p.gate = () => true; g.slit.visible = true; g.slitLevel = 1; g.leds.forEach(l => l.userData.set(0)); this.obj('o_knock'); g.sig = 3;
    let n = 0; g.knockVol = 1; const it = this.use('u_knock', V(0, 1.4, -1.5), () => { g.knock(); n++; }, { once: false, r: 2, dot: 0.6 }); const far = { pos: V(0.3, 1.5, -3), wet: 0.05, vol: 1.7, lpf: 950, ref: 3, off: true }; let need = 0; const next = async (k, t = 9) => { need = n + k; const s = this.time; await this.until(() => g.flags.cut || n >= need || (n > 0 && this.time - s > t)); if (g.flags.cut) throw CUT; await this.wait(0.7); };
    // Control and Hale, heard through six centimetres of steel. Nobody is talking to you any more.
    const thr = id => this.say(id, { ...far, vol: LINES[id][0] === 'doc' ? 0.6 : 1.7 }); await next(4, 1e9); g.slitShadow = 1; await thr('f04'); await next(2); await thr('f05'); await next(2); await thr('f06'); await this.wait(0.4); await thr('f07'); await next(1); await thr('f08'); await thr('f10'); g.slitShadow = 0; await next(3, 12); await thr('f09'); if (g.flags.cut) throw CUT; g.canCut = false; g.sig = 0; 
    for (let i = 1; i <= 6; i++) { await next(1, 3.5); a.play('foam', { pos: dp, vol: 0.9, rate: 0.8 + Math.random() * 0.3, lpf: 1500 }); a.play('knock', { pos: dp, vol: 0.25, rate: 1.7, lpf: 700, delay: 0.7 }); g.slitLevel = 1 - i / 6; g.knockVol = 1 - i * 0.13; a.muffle = i * 0.1; g.lampPower = 0.55 - i * 0.07; }
    g.slit.visible = false; this.obj(null); await next(2, 5); g.lampPower = 0; g.stressBase = 0.2; await this.wait(2.2); this.showFace(p.pos.clone().add(V(0, 1.5, 0)).add(g.cam.getWorldDirection(V()).setY(0).normalize().multiplyScalar(-0.7))); g.fadeT = 1; await this.wait(1.5); g.unuse(it); for (let i = 0; i < 4; i++) { a.play('knock', { vol: 0.4 - i * 0.08, lpf: 420 - i * 60, wet: 0 }); await this.wait(rnd(1.1, 1.9)); } a.muffle = 0; this.hideFace(); this.ending = 'knock';
  }
  async endChild() {
    const g = this.g, p = g.player, a = g.audio, w = g.well; g.leds.forEach(l => l.userData.k <= 9 && l.userData.set(0)); this.obj('o_cont'); g.sig = 1; a.level('shepard', 0.08, 4); a.cry.on = true; a.cry.dist = 0.4; g.dispFn = k => 460 + k; const ch = makeChild(), K = 13; w.onLanding(K, 0.0, 1.08, 0, ch.position); ch.rotation.y = w.yaw(K); w.addProp(K, ch); p.blocks = [{ k: K, x: 0, u: 1.08, r: 0.62 }]; p.gate = k => k === K; const cp = ch.position.clone().add(V(0, 0.6, 0)); a.cry.pos = cp; a.cry.vol = 0.85;
    const s = this.until(() => { a.cry.dist = clamp((K - this.prog()) / 7, 0.02, 0.5); ch.rotation.z = Math.sin(this.time * 13) * 0.006; return g.flags.child; }); await this.reach(K - 0.4); g.stressBase = 0.6; await this.until(() => p.zone === 'L' && p.k === K); this.obj(null); await this.used('u_child', cp, { r: 2, dot: 0.6 }); g.flags.child = true; p.autoCrouch = 1; p.autoLook = cp.clone().add(V(0, 0.08, 0)); p.frozen = true; await s; g.handTo(cp.clone(), 'touch'); await this.wait(0.7); a.cry.on = false; a.cry.pos = null; a.level('shepard', 0, 0.3); a.level('drone', 0, 0.3); g.stressBase = 0; g.stress = 0.1; a.noBreath = true; await this.wait(2.8);
    // it turns all the way round. the body does not.
    const hd = ch.userData.head, f = ch.userData.face; f.visible = true; f.userData.u.uSelf.value = 0.05; const t0 = this.time; a.play('crack', { pos: cp, vol: 1.1, wet: 0.1 }); hd.rotation.y = 0; g.nearFace = true; ch.updateMatrixWorld(true);
    const c0 = g.cam.position.clone(), hw = hd.getWorldPosition(V()), away = c0.clone().sub(hw).setY(0).normalize(), c1 = hw.clone().addScaledVector(away, 0.62).add(V(0, 0.1, 0)), lc = ch.worldToLocal(c1.clone()).sub(hd.position), ty = Math.atan2(lc.x, lc.z), tx = Math.atan2(lc.y, Math.hypot(lc.x, lc.z)); const q0 = g.cam.quaternion.clone(); p.autoLook = null;
    p.cine = c => { const t = this.time - t0, e = ss(0.2, 3.4, t); c.position.lerpVectors(c0, c1, e).add(V(0, Math.sin(t * 2.1) * 0.004, 0)); c.lookAt(hw); c.rotateZ(Math.sin(t * 0.9) * 0.02); const q = c.quaternion.clone(); c.quaternion.copy(q0).slerp(q, ss(0, 1.2, t)); g.lampPower = 0.55 - 0.33 * e; }; await this.until(() => { const t = (this.time - t0) / 2.3, e = ss(0, 1, t); hd.rotation.y = ty * e; hd.rotation.x = tx * e; return t >= 1; }); await this.wait(1.2); f.userData.blink(1); await this.wait(0.12); f.userData.blink(0); await this.wait(2);
    p.autoLook = null; p.freeLook = false; g.gfx.freeze(g.scene, g.cam); g.frozenFeed = true; a.level("screech", 0.5, 0.02); await this.wait(1.1); a.level("screech", 0, 0.05); g.ui.hud(false); g.gfx.u.uFreeze.value = 0; g.frozenFeed = false;
    // the feed was always on a monitor
    { const s = this.time; this.spawn((async () => { await this.wait(1.4); await this.say('h02', { rate: 0.98 }); await this.wait(1.2); await this.say('h03'); })()); await this.until(() => { g.crt = ss(0, 3.4, this.time - s); return this.time - s > 9.4; }); }
    // everything in the picture is frozen. except this.
    { const s = this.time; await this.until(() => { const t = this.time - s; g.crt = 1.001 - ss(0.2, 2.6, t); g.cam.zoom = 1 + ss(0.2, 2.6, t) * 1.5; g.cam.updateProjectionMatrix(); return t > 2.9; }); } a.play('h04', { voice: true, vol: 1, wet: 0, bus: 'vox' }); g.ui.sub('child', LINES.h04[1], LINES.h04[2], 1.8); await this.wait(1.5); g.gfx.u.uFlash.value = 0; a.play('screech', { vol: 0.8, bus: 'scare', rate: 0.9 }); g.glitch = 1; await this.wait(0.28); g.fade = g.fadeT = 1; g.crt = 0; g.zoomT = 1; g.cam.zoom = 1; g.cam.updateProjectionMatrix(); g.frozenFeed = false; await this.wait(2.5); this.ending = 'child';
  }
}

Object.assign(Director.prototype, depth);
