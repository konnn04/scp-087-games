// Parts III, V and VI, the recovered pages, and the ending where the recording stops.
// Mixed into Director.prototype.
import * as THREE from 'three';
import { S, ledPuck } from '../world/stairwell.js';
import { Player } from '../player.js';
import { makeFace, makeSitter } from '../world/entities.js';
import { ANOMALIES, dressLanding, stencil, marker, paper, doorProp } from '../world/dressing.js';
import { LINES } from './lines.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BASE = 40; // these parts happen far down the shaft so there is always a flight above
export const CUT = Symbol('cut');

export const depth = {
  // ── pages ──
  hang(k, o, x, h, inset = 0.014) { const w = this.g.well; w.onLanding(k, x, Math.sqrt(S.R * S.R - x * x) - inset, h, o.position); o.lookAt(w.onLanding(k, 0, 0, h)); w.addProp(k, o); return o; },
  wallPage(id, k, x, h = 1.45) { const o = this.hang(k, paper(), x, h); this.pageUse(id, o.position.clone()); return o; },
  floorPage(id, k, x, u, h = 0.012) { const o = paper(); o.children[0].rotation.x = -Math.PI / 2; this.g.well.onLanding(k, x, u, h, o.position); o.rotation.y = 0.5; this.g.well.addProp(k, o); this.pageUse(id, o.position.clone()); return o; },
  pageUse(id, pos, o = {}) { return this.use('u_read', pos, () => this.spawn(this.read(id)), { r: 1.7, dot: 0.86, page: id, ...o }); },
  async read(id) {
    const g = this.g, p = g.player, was = p.frozen; p.frozen = true; g.audio.play('slap', { vol: 0.3, rate: 0.8, wet: 0.1 });
    g.collect(id); g.reading = id; g.ui.page(id); try { await this.until(() => !g.reading); } finally { g.ui.page(null); p.frozen = was; }
    g.audio.play('slap', { vol: 0.2, rate: 0.9, wet: 0.1 });
  },

  // ── PART III: the landing that repeats ──
  undress(k) { const g = this.g, d = this.dressed?.[k]; if (!d) return; d.props.forEach(o => g.well.removeProp(o)); g.leds = g.leds.filter(l => !d.props.includes(l)); g.player.blocks = g.player.blocks.filter(b => b.k !== k); delete this.dressed[k]; },
  dress(k, odd) { this.undress(k); const d = this.dressed[k] = dressLanding(this, k, odd, { makeFace, makeSitter }); this.g.player.blocks.push(...d.blocks); },
  dressExit(k) { this.undress(k); const o = stencil('34'); this.hang(k, o, 0, 1.62, 0.034); const l = this.led(k, 0.52, 1.78, true); this.dressed[k] = { props: [o, l], blocks: [] }; },
  async part3() {
    const g = this.g, p = g.player, a = g.audio; p.teleport('L', BASE, 0.6, 0.45, Player.downYaw(BASE)); this.startWell(BASE, 0);
    this.dressed = {}; g.dispFn = () => 33; g.ledOK = false; g.nag = false; g.sig = 3; a.cry.on = true; a.cry.rec = true; a.cry.dist = 1; g.stressBase = 0.2; a.level('shepard', 0.03, 6);
    this.dress(BASE, null); p.gate = p.gateUp = () => !g.flags.study;
    await this.wait(1.2); this.obj('o_study'); await this.say('d01'); await this.say('d02'); await this.wait(5); await this.say('d03'); await this.choice(['c_same7', 'c_none'], 6); this.obj('o_same');
    let cur = BASE, odd = null, first = true, streak = 0, need = 5, fails = 0, run = 0, lied = false, lure = false, praised = false;
    const easy = shuffle(['number', 'nochair', 'red', 'turned']), rest = shuffle(ANOMALIES.filter(x => !easy.includes(x))), bag = [...easy, ...rest];
    const next = () => { const n = this.time && first ? false : run >= 2 ? false : run < 0 ? Math.random() < 0.8 : Math.random() < 0.62; if (!n) { run = -1; return null; } run = Math.max(0, run) + 1; if (!bag.length) bag.push(...shuffle(ANOMALIES)); return bag.shift(); };
    g.rep = { n: 0, need }; g.flags.study = true;
    for (;;) {
      const nx = next(), last = streak === need - 1, good = odd ? cur - 1 : cur + 1;
      for (const k of [cur - 1, cur + 1]) last && !first && k === good ? this.dressExit(k) : this.dress(k, nx);
      await this.until(() => p.zone === 'L' && p.k !== cur);
      const ok = first || p.k === good, missed = !!odd, was = odd; cur = p.k; odd = this.odd = nx;
      if (first) { first = false; continue; }
      if (ok) {
        g.rep.n = ++streak; a.play('tick', { vol: 0.12, wet: 0.1, rate: 0.8 }); if (streak >= need) break;
        if (!praised) { praised = true; this.spawn(this.say('d04')); } else if (streak === need - 1) this.spawn(this.say('d10'));
      } else {
        fails++; g.stats.loop += missed ? 1 : 0; streak = 0; need = fails >= 4 ? 3 : fails >= 2 ? 4 : 5; g.rep = { n: 0, need }; g.missed = was;
        a.play('thump', { vol: 0.8, bus: 'scare' }); g.stress = Math.max(g.stress, 0.8); p.jolt = 0.4; this.spawn(this.lampFail(0.6)); const l = lure; this.spawn((async () => { await this.wait(1); await this.say(missed ? 'd05' : 'd06'); if (l && missed) await this.say('d08'); })());
      }
      lure = false; if (odd && streak >= 2 && !lied) { lied = lure = true; this.spawn((async () => { await this.wait(2.2); await this.say('d07'); })()); }
      g.stressBase = 0.2 + streak * 0.05;
    }
    g.rep = null; g.dispFn = k => 34 + k - cur; this.obj(null); for (const k of [cur - 1, cur + 1]) this.undress(k); this.wallPage('n4', cur, -0.6); p.gateUp = k => k === cur; await this.wait(0.8); await this.say('d09'); this.obj('o_cont'); g.stressBase = 0.16;
    await this.reach(cur + 0.95); await this.gap(9, 0, 0, true);
  },

  // ── PART V: dead air ──
  // a continuous line through flights and landings: k..k+.22 crosses landing k, the rest is flight k+1
  path(q, out = V()) { const w = this.g.well, k = Math.floor(q), f = q - k; if (f < 0.22) { const s = f / 0.22; return w.onLanding(k, -0.6 + 1.2 * s, 0.34 * Math.sin(Math.PI * s), 0, out); } const t = (f - 0.22) / 0.78; return w.toWorld(k + 1, -0.6, -S.H * t, S.L * t, out); },
  myPath() { const p = this.g.player; if (p.zone === 'L') return p.k + 0.11; const t = p.k & 1 ? p.pos.z : S.L - p.pos.z; return p.k - 1 + 0.22 + 0.78 * clamp(t / S.L); },
  // It walks past. True when it is gone, false when it noticed you.
  async pass({ side = 1, far = 3.3, speed = 0.3, linger = 0, limit = 0.8, tick } = {}) {
    const g = this.g, p = g.player, a = g.audio, f = g.face, pos = V(), at = V(); let q = this.myPath() + side * far, heat = 0, lt = 0, st = 0, step = 0, sob = 0, quiet = 0, look = 0; g.airOn = true; a.cry.on = false; a.level('shepard', 0.02, 2);
    try {
      return (await this.until(() => {
        const dt = g.dt, me = this.myPath(), dq = (q - me) * side, near = Math.abs(dq);
        if (linger && dq < 0.02 && lt < linger && p.zone === 'L') { lt += dt; g.lingering = true; } else { g.lingering = false; q -= side * speed * dt; st -= dt; if (st < 0) { st = 0.92; step = 3; } }
        this.path(q, pos); at.copy(pos); at.y += 1.5; const D = at.distanceTo(g.cam.position), flat = Math.hypot(at.x - p.pos.x, at.z - p.pos.z), same = Math.abs(at.y - g.cam.position.y) < 1.3;
        if (step && (this.stepT = (this.stepT || 0) - dt) < 0) { step--; this.stepT = 0.13; a.play('step', { pos: pos.clone(), vol: 0.5, rate: 0.72, wet: 0.6 }); }
        // it cries only in bursts once it is close; that is when you may breathe
        if (sob > 0) { sob -= dt; if (sob <= 0) quiet = rnd(4.5, 6.5); } else if ((quiet -= dt) <= 0 && (near > 1.1 || linger)) { sob = near > 1.1 ? 2 : 3.4; a.play('sob', { pos: at.clone(), vol: 0.75, wet: 0.45, ref: 2 }); if (near < 1.1) { a.play('sob', { pos: at.clone(), vol: 0.7, wet: 0.4, ref: 2, delay: 1.7 }); g.ui.note('sobs', 3); } }
        for (const l of g.leds) { const v = Math.abs(l.userData.k + 0.11 - q) < 0.95 ? 0 : 1; if (l.userData.v !== v && !l.userData.dead) { l.userData.set(v); a.play('click', { pos: l.position, vol: 0.4, wet: 0.8 }); } }
        const seen = near < 1.05 && D < 5; if (seen) { if (!f.visible) this.showFace(at, { self: 0.02, scale: 2 }); f.position.copy(at); look += ((D < 2.1 ? 1 : 0) - look) * (1 - Math.exp(-dt * 2.4)); const ah = this.path(q - side * 0.05, V()); ah.y = at.y; f.lookAt(ah.lerp(g.cam.position, look)); f.userData.u.uSelf.value = 0.03 + 0.24 * clamp(1.4 - D / 2.6); } else if (f.visible) this.hideFace();
        const mute = g.sob = sob > 0.15; g.passD = D; g.passNear = near; let hot = 0; if (g.lampOn && g.lampV > 0.1 && near < 1.15) hot += 1.7; if (p.realSpeed > 0.28 && D < 3.1 && !mute) hot += 1.4; if (!g.holding && D < 2.5 && same && !mute) hot += 1; if (flat < 0.4 && same && D < 1.2) hot += 9;
        heat = Math.max(0, heat + (hot ? hot * dt : -dt * 0.5)); a.level('screech', Math.min(0.25, heat * 0.22), 0.1); if (heat > 0.25) g.glitch = Math.max(g.glitch, heat * 0.4); g.stress = Math.max(g.stress, clamp(1.15 - near * 0.42)); tick?.({ near, dq, lt, D });
        return heat > limit ? { r: false } : dq < -1.7 ? { r: true } : 0;
      })).r;
    } finally { g.airOn = g.lingering = false; a.level('screech', 0, 0.2); this.hideFace(); for (const l of g.leds) if (!l.userData.dead) l.userData.set(1); }
  },
  async caughtAt(k) {
    const g = this.g, p = g.player, a = g.audio; p.frozen = true; g.stats.caught++; const d = g.cam.getWorldDirection(V()); d.y *= 0.3; d.normalize(); this.showFace(g.cam.position.clone().addScaledVector(d, 0.44).add(V(0, -0.03, 0)), { self: 0.05 }); g.lampLock = true; g.lampOn = true; g.lampPower = 0.5; g.ae = 0.4; a.play('screech', { vol: 0.9, bus: 'scare' }); a.play('thump', { vol: 1, bus: 'scare' }); p.jolt = 1.5; g.glitch = 0.6; await this.wait(0.55);
    g.fade = g.fadeT = 1; this.hideFace(); g.ui.message('caught'); await this.wait(2.6); g.ui.message(null); g.clock += 14; p.teleport('L', k, k & 1 ? -0.6 : 0.6, 0.45, Player.downYaw(k)); g.lampPower = 1; g.lampLock = false; g.breath = 1; g.fadeT = 0; p.frozen = false; g.stress = 0.6; await this.wait(2);
  },
  async encounter(k, o) { let n = 0; for (;;) { if (await this.pass({ ...o, limit: 0.8 + 0.45 * n })) return; n++; await this.caughtAt(k); } },
  async part5() {
    const g = this.g, p = g.player, a = g.audio, w = g.well, B = BASE; p.teleport('L', B, 0.6, 0.45, Player.downYaw(B)); this.startWell(B, 60 - B); g.sig = 0; g.nag = false; g.stressBase = 0.3; g.echo = 0; g.breath = 1; a.cry.on = true; a.cry.dist = 1; a.level('shepard', 0.04, 6); p.gateUp = k => k === B; const F = g.flags;
    for (let k = B; k <= B + 8; k++) this.led(k, k & 1 ? 0.4 : -0.35, 1.7, true); g.ledSkip.add(B + 9); // somebody has already lit the way
    this.hang(B + 1, marker(['IT COMES UP', 'LAMP OFF', 'DO NOT BREATHE'], 'air', 1.0, 0.62), 0, 1.5, 0.09); this.wallPage('n6', B + 1, 0.82, 1.35);
    p.gate = k => (k === B + 1 && !F.read) || (k === B + 2 && !F.e1) || (k === B + 5 && !F.e2) || (k === B + 7 && !F.e3) || k === B + 9;
    this.obj('o_cont'); await this.wait(2); this.spawn(this.say('g01')); await this.reach(B + 1); this.obj('o_read'); await this.until(() => !g.uses.some(u => u.page === 'n6') && !g.reading); F.read = true; this.obj('o_cont');
    await this.reach(B + 2); await this.wait(1.6); this.obj('o_hide'); g.ui.note('k_hold', 7, 'Space'); a.play('sob', { pos: w.onLanding(B + 5, 0, 0.5, 1), vol: 0.9, wet: 0.8 }); await this.encounter(B + 2, { far: 3.4, speed: 0.27 }); F.e1 = true; g.stressBase = 0.38; await this.wait(1.5); this.obj('o_cont');
    // in the middle of a flight, with a voice asking you to do the wrong thing
    this.wallPage('n7', B + 4, -0.5, 1.4); await this.reach(B + 4.35); this.obj('o_hide'); { let said = 0; await this.encounter(B + 4, { far: 3.7, speed: 0.3, tick: ({ near }) => { if (!said && near < 1.7) { said = 1; this.spawn(this.say('g02')); } } }); } F.e2 = true; await this.wait(1.2); this.obj('o_cont');
    // from above, and it does not walk on
    await this.reach(B + 7); await this.wait(1.4); this.obj('o_hide'); { let said = 0; await this.encounter(B + 7, { side: -1, far: 3.3, speed: 0.3, linger: 17, tick: ({ lt }) => { if (!said && lt > 9) { said = 1; this.spawn(this.say('g03')); } } }); } F.e3 = true; g.stressBase = 0.3; await this.wait(2); this.obj('o_cont');
    const d = doorProp(); w.onLanding(B + 9, 0, 1.38, 0, d.position); d.rotation.y = w.yaw(B + 9) + Math.PI; w.addProp(B + 9, d); a.cry.on = false; const glow = ledPuck(); glow.visible = false; w.onLanding(B + 9, 0, 1.3, 0.12, glow.position); glow.userData.k = B + 9; glow.userData.tint(1, 0.93, 0.8);
    await this.reach(B + 9); this.obj('o_door'); this.spawn(this.say('g04')); await this.used('u_open', w.onLanding(B + 9, 0, 1.36, 1.1), { r: 1.9 }); p.frozen = true; this.obj(null); a.play('bolt', { vol: 0.8, wet: 0.5 }); await this.wait(0.5); a.play('creak', { vol: 0.8, wet: 0.4 }); g.fadeT = 1; await this.wait(1.8);
  },

  // ── PART VI: B-113 ──
  layer(o, n) { o.traverse(x => x.layers.set(n)); },
  async part6() {
    const g = this.g, p = g.player, a = g.audio, X = g.annex, near = (id) => ({ when: () => X.inRoom(id, p.pos) }), lit = () => X.power > 0.5;
    X.reset(); g.annexOn = true; p.annex = X; g.ui.hud(true); g.hasLamp = true; g.lampOn = true; g.lampPower = 1; g.lampLock = false; g.pack = 0; g.ledOK = false; g.sig = 0; g.dispFn = () => 0; g.stressBase = 0.16; a.noBreath = false; a.cry.on = false; a.level('shepard', 0, 1); a.level('drone', 0.16, 2); p.teleport('hall', 0, 0, -2.3, 0); g.fadeT = 0;
    await this.wait(0.6); a.play('door', { pos: V(0, 1.2, -1.7), vol: 0.9, wet: 0.5 }); p.jolt = 0.4; this.obj('o_way'); await this.wait(2.4); this.spawn(this.say('j01'));
    let fuses = 0, put = 0; const st = { exit: false }, F = g.flags;
    this.use('u_locked', V(0, 1.2, -1.75), () => { a.play('knock', { pos: V(0, 1.3, -1.7), vol: 1, wet: 0.3 }); }, { once: false, r: 1.4, dot: 0.85 });
    const exit = this.use('u_exit', V(0, 1.1, -16.65), () => { if (F.out) { st.exit = true; return; } a.play('bolt', { pos: V(0, 1.1, -16.7), vol: 0.7, rate: 0.7 }); if (!lit()) { this.obj('o_power'); F.tried = true; } }, { once: false, r: 1.7, dot: 0.7 });
    // the end of the hallway can be seen moving by anyone who looks back from the first open door
    const openDoor = id => this.use('u_open', X.doors[id].pos, () => { X.door(id, true); a.play('creak', { pos: X.doors[id].pos, vol: 0.6, wet: 0.25, rate: 1.1 }); }, { r: 1.5, dot: 0.72 }); for (const id of [114, 116, 117]) openDoor(id);
    const l115 = this.use('u_locked', X.doors[115].pos, () => { a.play('bolt', { pos: X.doors[115].pos, vol: 0.6 }); if (!F.no115) { F.no115 = true; this.spawn(this.say('j02')); } }, { once: false, r: 1.5, dot: 0.72 });
    const leaf = (id, x, y, z, room, ry = 0.3) => { const o = paper(); o.children[0].rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.rotation.y = ry; X.group.add(o); this.litter.push(o); this.pageUse(id, o.position.clone(), { dot: 0.8, r: 1.6, ...near(room) }); }; this.litter = [];
    leaf('n8', -2.95, 0.775, -5.0, 114); leaf('n9', -2.35, 0.805, -11.82, 116, -0.2); leaf('n10', 3.5, 0.805, -5.72, 115);
    const fuse = (x, y, z, room, then) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.13, 14).rotateZ(Math.PI / 2), X.M.cream); o.position.set(x, y, z); o.castShadow = true; X.group.add(o); this.litter.push(o); this.use('u_fuse', o.position.clone(), () => { X.group.remove(o); fuses++; a.play('tick', { vol: 0.5, rate: 0.7 }); a.play('slap', { vol: 0.35 }); then?.(); }, { r: 1.6, dot: 0.8, ...near(room) }); };
    fuse(-2.65, 1.375, -6.72, 114); fuse(-2.05, 0.83, -11.8, 116, () => this.spawn(this.wardScare()));
    this.spawn((async () => { while (!lit()) { if (!g.reading) a.play('piano', { pos: X.piano, vol: X.inRoom(117, p.pos) ? 0.9 : 0.5, wet: 0.4, lpf: X.inRoom(117, p.pos) ? 0 : 1500, rate: [1, 1, 0.944][Math.random() * 3 | 0] }); await this.wait(rnd(4, 8)); } })());
    // the breaker
    await new Promise((ok, no) => { this.spawn((async () => { try {
      const br = this.use('u_breaker', X.breaker, () => { if (put < 2) { if (fuses > put) { X.sockets[put].visible = true; put++; a.play('click', { pos: X.breaker, vol: 0.8 }); br.label = put === 2 ? 'u_lever' : fuses > put ? 'u_insert' : 'u_breaker'; if (put === 2) this.obj('o_lever'); } else { a.play('tick', { pos: X.breaker, vol: 0.5 }); this.obj('o_fuse'); F.tried = true; } } else { g.unuse(br); F.lever = true; } }, { once: false, r: 1.6, dot: 0.75, ...near(117) });
      await this.until(() => { if (put < 2) br.label = fuses > put ? 'u_insert' : 'u_breaker'; if (fuses === 2 && !F.told) { F.told = true; this.obj('o_lever'); } return F.lever; }); ok();
    } catch (e) { no(e); } })()); });
    X.lever.rotation.x = 0.9; a.play('bolt', { pos: X.breaker, vol: 1 }); await this.wait(0.35); a.play('thump', { vol: 0.8 }); g.lampLock = true; g.lampPower = 0; await this.wait(0.9);
    // every chair in the room has turned round
    X.kids.forEach(k => { k.rotation.y = Math.atan2(p.pos.x - k.position.x, p.pos.z - k.position.z); k.children[0].rotation.set(0, 0, 0); }); X.power = 1; a.level('hum', 0.05, 0.4); a.play('buzz', { pos: X.breaker, vol: 0.35 }); g.lampPower = 1; g.lampLock = false; g.stress = 0.7; this.obj(null); await this.wait(2.6);
    // ── the voice has an address ──
    X.reeling = true; X.scr = 0.8; g.cctv = true; let tape = true; const T = X.tape; this.spawn((async () => { const q = ['a14', 'e05', 'a15', 'a14', 'c08', 'e05']; for (let i = 0; tape; i = (i + 1) % q.length) { const inR = X.inRoom(115, p.pos), id = q[i]; await this.until(() => !this.talking && !g.reading); if (!tape) break; a.play(id, { voice: true, pos: T, vol: inR ? 1.5 : 1.3, wet: 0.2, ref: 2.4, lpf: inR ? 4200 : 900 }); if (p.pos.distanceTo(T) < 7) g.ui.sub('fake', LINES[id][1], LINES[id][2], 2.4); await this.wait((g.audio.voice[id]?.duration || 3) + 1.3); } })());
    this.obj('o_voice'); g.unuse(l115); F.no115 = true; a.play('buzz', { pos: X.doors[115].pos, vol: 0.4 }); openDoor(115); await this.until(() => X.inRoom(115, p.pos)); this.obj('o_tape');
    await this.used('u_tape', T, { r: 1.7, dot: 0.75, ...near(115) }); await this.until(() => !this.talking); await this.say('j03', { pos: T, vol: 1.2, wet: 0.1 }); await this.used('u_tape', T, { r: 1.7, dot: 0.75, ...near(115) }); tape = false; X.reeling = false; a.play('click', { pos: T, vol: 1 }); a.play('bolt', { pos: T, vol: 0.4, rate: 1.4 }); a.level('hum', 0.015, 0.3); await this.wait(2.8);
    await this.monitors();
    // ── a real voice ──
    X.ringing = true; this.obj('o_phone'); const php = X.phone.position; let up = false; this.spawn((async () => { while (!up) { a.play('ring', { pos: php, vol: 1.3, wet: 0.35, ref: 3 }); await this.wait(3.4); } })()); await this.used('u_answer', php.clone(), { r: 1.5, dot: 0.72 }); up = true; X.ringing = false; X.offHook = true; a.play('click', { vol: 0.6 });
    const H = id => this.say(id, { vol: 1.1, wet: 0, lpf: 2600, off: true }); await this.wait(0.6); await H('j04'); await this.choice(['c_7714', 'c_help'], 9); await H('j05'); await this.wait(0.5); await H('j06'); await this.wait(0.7); await H('j09'); a.play('stat', { vol: 0.3, wet: 0 }); await this.wait(0.7); a.play('h04', { voice: true, vol: 0.9, wet: 0 }); g.ui.sub('child', LINES.h04[1], LINES.h04[2], 1.6); await this.wait(1.6); X.offHook = false;
    // ── the hallway goes out behind you ──
    F.out = true; this.obj('o_exit'); g.stressBase = 0.8; a.level('drone', 0.4, 1); for (;;) { if (await this.corridor(st)) break; await this.corridorCaught(); }
    g.unuse(exit); p.frozen = true; this.obj(null); this.hideFace(); a.play('door', { vol: 0.9, wet: 0.5 }); a.play('creak', { vol: 0.7, wet: 0.3 }); a.level('hum', 0, 0.2); a.level('screech', 0, 0.1); g.cctv = false; await this.gap(31, 0, 0, true); this.litter.forEach(o => X.group.remove(o));
  },
  async wardScare() { // the door of the ward swings shut by itself, and something breathes out
    const g = this.g, X = g.annex, a = g.audio, d = X.doors[116]; await this.wait(0.5); if (!d.to) return; d.slam = true; X.door(116, false); await this.wait(0.12); a.play('door', { pos: d.pos, vol: 0.8, wet: 0.4, rate: 1.5 }); g.player.jolt = 0.6; g.stress = 0.8; await this.wait(1.6); d.slam = false; a.play('exhale', { pos: V(-4.4, 0.3, -11), vol: 0.9, rate: 0.62, wet: 0.05 });
    this.use('u_open', d.pos, () => { X.door(116, true); a.play('creak', { pos: d.pos, vol: 0.6, wet: 0.25 }); const f = V(0, 1.5, -2.9); this.spawn((async () => { await this.until(() => !X.inRoom(116, g.player.pos)); this.showFace(f, { self: 0.02 }); const t = this.time; await this.until(() => (g.offAxis(f) < 0.6 && this.time - t > 0.4) || this.time - t > 9 || g.player.pos.z > -6.5); await this.wait(0.35); if (g.face.position.distanceTo(f) < 0.1) { this.hideFace(); a.play('click', { pos: f, vol: 0.4, wet: 0.6 }); } })()); }, { r: 1.6, dot: 0.6 });
  },
  async monitors() { // she is only on the screens
    const g = this.g, X = g.annex, a = g.audio, p = g.player, w = g.ghost, scr = V(4.35, 1.05, -7.4), looking = () => X.inRoom(115, p.pos) && g.offAxis(scr) < 0.62 && g.cam.position.distanceTo(scr) < 3.4; X.scr = 1; this.obj('o_mon'); await this.until(looking); await this.wait(1.8);
    const tape = (at, eye, glow = 0.3) => { w.position.copy(at); w.rotation.set(0, Math.atan2(eye.x - at.x, eye.z - at.z), 0.14); w.userData.glow(glow); w.visible = true; };
    this.layer(w, 1); try {
      this.spawn((async () => { await this.until(() => { g.zoomT = looking() ? 1.7 : 1; return !X.scr && X.power === 0; }); g.zoomT = 1; })());
      for (const [z, x] of [[-3.6, 0], [-6.0, 0.2], [-8.3, -0.05]]) { X.scr = 0.12; g.glitch = 0.2; a.level('stat', 0.12, 0.02); await this.wait(0.16); tape(V(x, 1.5, z), V(0.85, 2.3, -11.2)); X.scr = 1; a.level('stat', 0, 0.1); const t = this.time; await this.until(() => looking() || this.time - t > 6); await this.wait(1.9); }
      tape(V(1.6, 1.5, -7.4), V(4.7, 2.4, -9.0)); a.play('step', { pos: V(1.3, 0, -7.4), vol: 0.9, rate: 0.72 }); a.play('step', { pos: V(1.4, 0, -7.4), vol: 0.9, rate: 0.72, delay: 0.14 }); a.play('step', { pos: V(1.5, 0, -7.4), vol: 0.9, rate: 0.72, delay: 0.28 }); g.stress = 0.9;
      { const t = this.time; await this.until(() => g.offAxis(V(1.5, 1.4, -7.4)) < 0.7 || this.time - t > 4.5); } await this.wait(0.7); a.play('inhale', { pos: p.pos.clone().add(V(0, 1.5, 0)).addScaledVector(p.forward, -0.4), vol: 1, rate: 0.6, wet: 0 });
      tape(V(4.2, 2.24, -8.62), V(4.75, 2.42, -9.15), 0.5); { const t = this.time; await this.until(() => looking() || this.time - t > 5); } await this.wait(0.9);
    } finally { this.layer(w, 0); w.visible = false; w.userData.glow(0); }
    a.play('sting', { vol: 0.7, bus: 'scare' }); X.scr = 0; X.power = 0; g.stress = 1; p.jolt = 0.8; a.level('hum', 0, 0.05); await this.lampFail(1.4); await this.wait(1.8); X.power = 1; a.level('hum', 0.05, 0.5); a.play('buzz', { vol: 0.25 }); await this.wait(1.2);
  },
  async corridor(st) { // true = reached the exit
    const g = this.g, p = g.player, X = g.annex, a = g.audio, f = g.face; st.exit = false; X.tubes.forEach(t => { t.userData.on = 1; }); let z = -1.6, i = 0; await this.wait(1.2); p.speedMul = 1.1; g.ui.note('k_run', 5, 'Shift');
    const r = await this.until(() => {
      z -= g.dt * (p.pos.z > z - 3 ? 1.35 : 1.75); while (i < 4 && z < X.tubes[i].position.z) { X.tubes[i].userData.on = 0; a.play('bolt', { pos: X.tubes[i].position, vol: 0.9, rate: 0.6 }); a.play('thump', { vol: 0.4 }); i++; }
      const at = V(0, 1.5, Math.max(z, p.pos.z + 0.5)), back = Math.cos(p.camY) < -0.2; if (back && z - p.pos.z < 9) { if (!f.visible) this.showFace(at, { self: 0.04 }); f.position.copy(at); f.lookAt(g.cam.position); g.glitch = Math.max(g.glitch, 0.2); } else if (f.visible) this.hideFace(); a.level('screech', 0.25 * clamp(1 - (z - p.pos.z) / 5), 0.2);
      return st.exit ? { r: true } : z < p.pos.z - 0.2 ? { r: false } : 0;
    }); p.speedMul = 1; return r.r;
  },
  async corridorCaught() { const g = this.g, p = g.player, a = g.audio; p.frozen = true; g.stats.caught++; const d = g.cam.getWorldDirection(V()); this.showFace(g.cam.position.clone().addScaledVector(d, 0.44), { self: 0.05 }); a.play('screech', { vol: 0.9, bus: 'scare' }); p.jolt = 1.5; g.glitch = 0.6; await this.wait(0.5); g.fade = g.fadeT = 1; this.hideFace(); a.level('screech', 0, 0.1); g.ui.message('caught'); await this.wait(2.4); g.ui.message(null); g.clock += 14; p.teleport('hall', 0, 0.3, -3.6, 0); g.fadeT = 0; p.frozen = false; },

  // ── the ending where nobody is watching ──
  async endDark() {
    const g = this.g, p = g.player, a = g.audio, at = (x, y, z) => g.cam.position.clone().add(V(x, y, z)), far = { wet: 0.5, vol: 0.8 }; g.canCut = false; this.obj(null); p.frozen = true; p.gate = null; a.play('click', { vol: 0.9, wet: 0 }); g.fade = g.fadeT = 1; g.glitch = 0; g.ui.hud(false); this.hideFace(); g.slit.visible = false; a.cry.on = false; a.muffle = 0; g.stressBase = 0.55; a.level('shepard', 0, 0.5); a.level('drone', 0.14, 1); await this.until(() => !this.talking); await this.wait(2.6);
    a.level('screech', 0.5, 0.3); await this.wait(1.7); a.level('screech', 0, 0.02); await this.wait(2.4);
    const tri = (x, y, z, v = 0.8) => { for (let i = 0; i < 3; i++) a.play('step', { pos: at(x, y, z), vol: v, rate: 0.72, wet: 0.4, delay: i * 0.13 }); };
    for (const q of [[0.4, -3.2, 2.6], [0.3, -2.4, 1.8], [0.2, -1.6, 1.0]]) { tri(...q); await this.wait(1.05); } await this.wait(1); a.noBreath = true; a.play('inhale', { pos: at(0.35, 0, 0.1), vol: 1, rate: 0.6, wet: 0.02, ref: 0.6 }); await this.wait(2.2); await this.say('k01', { pos: at(0.4, 0, 0.1), wet: 0.05, vol: 1.1, ref: 0.8 }); await this.wait(1.4); tri(-0.6, -1.5, 0.3); await this.wait(1.3); await this.say('k02', { pos: at(-0.5, 0, -0.1), wet: 0.05, vol: 1, ref: 0.8 }); await this.wait(1.6);
    for (const [i, y] of [-2.4, -3.8, -5.4, -7.5].entries()) { tri(0.5, y, 1.5 + i, 0.7 - i * 0.12); await this.wait(1); } await this.wait(1.6); a.noBreath = false; g.stressBase = 0.3;
    for (let i = 0; i < 15; i++) { a.play('step', { vol: 0.32, wet: 0.42 }); await this.wait(0.52 + (i > 11 ? 0.2 : 0)); } await this.wait(1);
    for (let i = 0; i < 4; i++) { a.play('knock', { pos: at(0, 0, -0.5), vol: 1, wet: 0.6 }); await this.wait(1.25); } const thr = { pos: at(0.2, 0, -1.8), lpf: 950, vol: 1.7, wet: 0.05, ref: 3, off: true }; await this.wait(0.8); await this.say('k03', thr); await this.say('k04', { ...thr, vol: 0.7 }); await this.wait(0.5); await this.say('k05', thr);
    a.play('bolt', { ...far, pos: at(-0.3, -0.2, -0.7), vol: 1 }); await this.wait(0.8); a.play('creak', { ...far, pos: at(0, 0, -0.7) }); a.level('hum', 0.03, 1); await this.wait(1.4); await this.say('k06', { pos: at(0.2, 0.1, -0.6), vol: 1.4, wet: 0.1 }); await this.wait(0.4); a.play('door', { vol: 1, wet: 0.3 }); a.level('drone', 0, 0.4); await this.wait(1.6); await this.say('k07', { pos: at(0.2, 0.1, -0.6), vol: 1.4, wet: 0.1 }); await this.wait(2.4); a.level('hum', 0, 1); this.ending = 'dark';
  },
};
