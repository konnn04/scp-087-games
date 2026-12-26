import * as THREE from 'three';
const R = Math.random, SR = 24000, TAU = Math.PI * 2;
const lp = (x, f) => { const a = 1 - Math.exp(-TAU * f / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; };
const hp = (x, f) => { const a = 1 - Math.exp(-TAU * f / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] -= y; } return x; };
const reson = (x, f, q, g = 1, out = new Float32Array(x.length)) => { const F = typeof f === 'function' ? f : () => f; let a1 = 0, a2 = 0, b0 = 0; const r = Math.exp(-Math.PI * q / SR); let y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { if (!(i & 31)) { a1 = 2 * r * Math.cos(TAU * F(i / SR) / SR); a2 = -r * r; b0 = (1 - r) * 1.6; } const y = b0 * x[i] + a1 * y1 + a2 * y2; y2 = y1; y1 = y; out[i] += y * g; } return out; };
const mk = (s, f) => { const n = s * SR | 0, x = new Float32Array(n); if (f) for (let i = 0; i < n; i++) x[i] = f(i / SR, i / n); return x; };
const noise = s => mk(s, () => R() * 2 - 1);
const norm = (x, p = 0.9) => { let m = 1e-6; for (const v of x) m = Math.max(m, Math.abs(v)); const g = p / m; for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const modal = (s, parts, strike = 0.002) => mk(s, t => parts.reduce((a, [f, g, d]) => a + Math.sin(TAU * f * t) * g * Math.exp(-t * d), 0) * Math.min(1, t / strike));
const sum = (...a) => { const n = Math.max(...a.map(x => x.length)), o = new Float32Array(n); for (const x of a) for (let i = 0; i < x.length; i++) o[i] += x[i]; return o; };
const seam = (x, f) => { const n = x.length - f, o = x.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f * Math.PI / 2; o[i] = x[i] * Math.sin(k) + x[n + i] * Math.cos(k); } return o; }; // the tail melts into the head: the loop has no edge
const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR, i / x.length); return x; };
const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

// fallback only: real CC0 recordings (assets/sfx, see CREDITS.md) replace every name they cover
const SYNTH = {
  step: v => { const h = 0.9 + R() * 0.25, body = lp(env(noise(0.16), t => Math.exp(-t * 55)), 330 * h), heel = hp(env(noise(0.16), t => Math.exp(-t * 260)), 1500), grit = hp(env(noise(0.22), t => 0.16 * Math.exp(-Math.pow((t - 0.07) / 0.045, 2)) * (R() < 0.35 ? 1 : 0.15)), 2300), thud = mk(0.16, t => Math.sin(TAU * (78 * h) * t) * Math.exp(-t * 32) * 0.8); return norm(sum(env(body, () => 3.2), env(heel, () => 0.34), grit, thud), 0.8); },
  lino: () => { const a = lp(env(noise(0.14), t => Math.exp(-t * 70)), 700), b = hp(env(noise(0.05), t => Math.exp(-t * 300)), 2000); return norm(sum(env(a, () => 3), env(b, () => 0.3), mk(0.12, t => Math.sin(TAU * 105 * t) * Math.exp(-t * 45) * 0.6)), 0.7); },
  knock: () => norm(sum(modal(0.6, [[92, 1, 17], [151, 0.7, 22], [236, 0.45, 30], [417, 0.28, 44], [933, 0.1, 80]]), env(lp(noise(0.05), 1500), t => Math.exp(-t * 130)))),
  door: () => norm(sum(modal(3.2, [[47, 1, 4], [83, 0.8, 5], [131, 0.6, 4], [212, 0.45, 3.4], [347, 0.3, 4.4], [563, 0.16, 6], [871, 0.09, 8]]), env(lp(noise(0.4), 900), t => 2.4 * Math.exp(-t * 28)), env(hp(noise(0.5), 1800), t => 0.22 * Math.exp(-Math.pow((t - 0.17) / 0.03, 2)))), 0.95),
  bolt: () => norm(sum(modal(0.9, [[318, 1, 14], [782, 0.6, 18], [1420, 0.4, 24], [2210, 0.2, 30]]), env(noise(0.06), t => Math.exp(-t * 90)), mk(0.9, t => t > 0.13 ? Math.sin(TAU * 205 * t) * Math.exp(-(t - 0.13) * 16) * 0.9 + (R() - 0.5) * Math.exp(-(t - 0.13) * 90) : 0)), 0.8),
  buzz: () => norm(lp(mk(1.4, t => (Math.sign(Math.sin(TAU * 100 * t)) * 0.5 + Math.sin(TAU * 200 * t) + (R() - 0.5) * 0.4) * smooth(0, 0.02, t) * (1 - smooth(1.32, 1.4, t))), 1900), 0.5),
  creak: () => { const x = mk(2.6, (t, p) => { const f = 74 + 40 * Math.sin(p * 5.1) + 16 * Math.sin(t * 9); return ((t * f) % 1 < 0.09 ? R() : 0) * Math.sin(Math.PI * p); }); return norm(sum(reson(x, t => 610 + 170 * Math.sin(t * 3.1), 60), reson(x, 1330, 80, 0.5), reson(x, 2180, 130, 0.25)), 0.5); },
  click: () => norm(sum(env(hp(noise(0.03), 900), t => Math.exp(-t * 380)), modal(0.06, [[1850, 0.5, 90], [620, 0.5, 70]])), 0.6),
  slap: () => norm(sum(env(lp(noise(0.09), 1100), t => Math.exp(-t * 60)), modal(0.1, [[190, 1, 45]])), 0.6),
  stat: () => { const x = noise(1.6); let g = 0; return norm(hp(env(x, () => { if (R() < 0.003) g = R(); return 0.35 + g * 0.65; }), 900), 0.5); },
  burst: () => norm(hp(env(noise(0.22), t => Math.exp(-t * 9)), 700), 0.45),
  screech: () => { const n = 3.4, src = mk(n, t => { const f = 690 + 210 * Math.sin(t * 5.3) + 130 * Math.sin(t * 31); return ((t * f) % 1) * 2 - 1 + (R() - 0.5) * 2.4; }); let a = reson(src, t => 1450 + 700 * Math.sin(t * 3.7) + 260 * Math.sin(t * 47), 170); reson(src, t => 2900 + 600 * Math.sin(t * 2.1 + 1), 260, 0.9, a); reson(src, t => 540 + 90 * Math.sin(t * 23), 120, 0.7, a); a = sum(a, env(hp(noise(n), 2200), t => 0.10 + 0.05 * Math.sin(t * 70))); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 3); return norm(env(a, (t, p) => smooth(0, 0.008, t) * (1 - smooth(0.72, 1, p))), 0.9); },
  sting: () => { const n = 2.6; const a = mk(n, t => { let s = 0; for (const f of [58, 61.7, 87, 92.5, 123, 131]) s += Math.sin(TAU * f * t + Math.sin(TAU * f * 1.01 * t) * 2.2 * Math.exp(-t * 2)); return s * Math.exp(-t * 1.7) * smooth(0, 0.004, t); }); return norm(sum(a, env(lp(noise(n), 420), t => 6 * Math.exp(-t * 7)))); },
  thump: () => norm(sum(mk(1.1, t => Math.sin(TAU * (34 + 38 * Math.exp(-t * 16)) * t) * Math.exp(-t * 4.6)), env(lp(noise(0.2), 240), t => 2.5 * Math.exp(-t * 26)))),
  heart: () => norm(mk(0.5, t => { const b = (u, f) => u > 0 ? Math.sin(TAU * f * u) * Math.exp(-u * 24) * smooth(0, 0.008, u) : 0; return b(t, 52) + 0.75 * b(t - 0.17, 44); })),
  // too fast, three beats, and the third one comes from the wrong place
  heart2: () => norm(mk(0.62, t => { const b = (u, f) => u > 0 ? Math.sin(TAU * f * u + Math.sin(TAU * 19 * u)) * Math.exp(-u * 17) * smooth(0, 0.01, u) : 0; return b(t, 41) + 0.8 * b(t - 0.11, 33) + 0.9 * b(t - 0.26, 56); })),
  crack: () => { const x = mk(1.9); for (let i = 0; i < 26; i++) { const o = (Math.pow(R(), 0.8) * 1.6 * SR) | 0, g = 0.2 + R() * 0.8, f = 500 + R() * 1500; for (let j = 0; j < 900; j++) if (o + j < x.length) x[o + j] += Math.sin(TAU * f * j / SR) * Math.exp(-j / 60) * g + (R() - 0.5) * Math.exp(-j / 24) * g; } return norm(sum(x, reson(x, 260, 60, 1.4))); },
  inhale: () => norm(reson(env(noise(1.0), (t, p) => Math.pow(Math.sin(Math.PI * Math.pow(p, 0.8)), 1.4)), t => 1250 + 500 * t, 620, 1, hp(env(noise(1.0), (t, p) => 0.10 * Math.sin(Math.PI * p)), 1600)), 0.5),
  exhale: () => norm(sum(reson(env(noise(1.25), (t, p) => Math.pow(Math.sin(Math.PI * Math.pow(p, 0.55)), 1.3)), t => 820 - 230 * t, 560), reson(env(noise(1.25), (t, p) => 0.3 * Math.sin(Math.PI * Math.pow(p, 0.5))), 2300, 900)), 0.5),
  gasp: () => norm(sum(reson(env(noise(0.85), (t, p) => smooth(0, 0.12, p) * (1 - smooth(0.75, 1, p))), t => 1050 + 900 * t, 380), mk(0.85, (t, p) => Math.sin(TAU * (240 + 130 * p) * t) * 0.05 * Math.sin(Math.PI * p))), 0.8),
  fall: () => { const x = mk(1.6); for (const [o, g, f] of [[0, 1, 90], [0.21, 0.8, 120], [0.39, 0.9, 74], [0.62, 0.7, 140], [0.84, 1, 62]]) { const s = o * SR | 0; let y = 0; for (let j = 0; j < 5000 && s + j < x.length; j++) { y += 0.13 * ((R() * 2 - 1) - y); x[s + j] += (y * 4 * Math.exp(-j / 700) + Math.sin(TAU * f * j / SR) * Math.exp(-j / 1300)) * g; } } return norm(x); },
  tick: () => norm(sum(modal(0.25, [[2450, 1, 40], [3900, 0.6, 55], [1200, 0.5, 40]]), env(noise(0.02), t => 0.5 * Math.exp(-t * 300))), 0.6),
  foam: () => norm(env(lp(noise(1.5), 700), (t, p) => (0.5 + 0.5 * Math.sin(t * 17)) * Math.sin(Math.PI * p)), 0.6),
  sob: v => { // glottal source with a wavering child's pitch -> three moving formants
    const n = [1.9, 2.4, 1.6, 2.9][v % 4], base = 395 + v * 19, jerk = v % 2 ? 7.5 : 0; let ph = 0; const src = mk(n, (t, p) => { const f = base * (1 + 0.24 * Math.exp(-Math.pow((p - 0.22) / 0.14, 2)) - 0.22 * p + 0.022 * Math.sin(TAU * 6.1 * t) + 0.012 * (R() - 0.5)); ph += f / SR; const g = ph % 1; const am = Math.pow(Math.sin(Math.PI * Math.pow(p, 0.6)), 0.8) * (jerk ? 0.35 + 0.65 * Math.max(0, Math.sin(TAU * jerk * 0.5 * t)) : 1); return ((1 - g) * (1 - g) - 0.33 + (R() - 0.5) * 0.5) * am; });
    const a = reson(src, t => 850 - 130 * t, 110); reson(src, t => 1500 + 160 * Math.sin(t * 3), 150, 0.55, a); reson(src, 3350, 260, 0.3, a); return norm(sum(a, env(hp(noise(n), 2500), (t, p) => 0.012 * Math.sin(Math.PI * p))), 0.8);
  },
  sniff: () => { const x = env(hp(noise(0.7), 1700), t => Math.exp(-Math.pow((t - 0.1) / 0.05, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.42) / 0.07, 2))); return norm(x, 0.4); },
  drone: () => { // wind column of an endless shaft: no beginning, very low
    const n = 16, a = lp(lp(noise(n), 95), 130), b = reson(noise(n), 63, 5, 1), c = reson(noise(n), 117, 6, 0.4, b); const x = sum(env(a, t => 7 * (0.7 + 0.3 * Math.sin(TAU * t / 8))), env(c, () => 1.1)); const f = SR * 2; for (let i = 0; i < f; i++) { const k = i / f; x[i] = x[i] * k + x[x.length - f + i] * (1 - k); } return norm(x.slice(0, x.length - f), 0.8);
  },
  shepard: () => { // falls forever and never arrives. Bands of wind, not sines: a gliding sine reads as a beep
    const T = 28, V = 6, f = SR, o = new Float32Array((T + 1) * SR); for (let v = 0; v < V; v++) { const a = reson(noise(T + 1), t => 27.5 * Math.pow(2, v + 1 - t / T), 9); for (let i = 0; i < o.length; i++) o[i] += a[i] * Math.exp(-Math.pow((v - 1.1 - i / SR / T) / 1.15, 2)); }
    return norm(seam(o, f), 0.8);
  },
  piano: () => norm(sum(modal(3.4, [[311, 1, 1.5], [312.1, 0.7, 1.9], [622.6, 0.5, 2.4], [935, 0.24, 3.4], [1249, 0.12, 4.6], [1880, 0.05, 7]], 0.003), env(lp(noise(0.08), 900), t => 1.4 * Math.exp(-t * 60)))),
  ring: () => { const bell = [[1310, 1, 5], [1655, 0.9, 5.5], [2630, 0.4, 8], [3320, 0.3, 9]]; return norm(mk(2.2, t => { let s = 0; for (let i = 0; i < 24; i++) { const u = t - i * 0.052; if (u > 0 && u < 0.6) s += (i & 1 ? 0.85 : 1) * (Math.sin(TAU * bell[i & 1][0] * u) + 0.4 * Math.sin(TAU * bell[2 + (i & 1)][0] * u)) * Math.exp(-u * 11); } return s; }), 0.6); },
  hum: () => norm(mk(2, t => Math.sin(TAU * 100 * t) + 0.5 * Math.sin(TAU * 200 * t) + 0.28 * Math.sin(TAU * 400 * t) + 0.12 * Math.sin(TAU * 1500 * t)), 0.5),
};
const MULTI = { step: 7, lino: 5, sob: 4, knock: 3, crack: 2, inhale: 2, exhale: 2 }, LOOP = ['drone', 'shepard', 'hum', 'stat', 'screech'];

export class Audio {
  constructor(set) { this.set = set; this.buf = {}; this.voice = {}; this.stress = 0; this.cry = { on: false, dist: 1, rec: true, t: 2 }; this.mic = 0; this.muffle = 0; }
  init() {
    if (this.ctx) return; const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), G = (v = 1, to) => { const g = c.createGain(); g.gain.value = v; to && g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.18; comp.connect(c.destination);
    this.master = G(1, comp); this.world = G(1, this.master); this.filt = c.createBiquadFilter(); this.filt.type = 'lowpass'; this.filt.frequency.value = 20000; this.filt.connect(this.world);
    this.sfx = G(1, this.filt); this.amb = G(1, this.filt); this.vox = G(1, this.master); this.scare = G(1, this.master);
    this.wet = c.createConvolver(); this.wetG = G(0.9, this.filt); this.wet.connect(this.wetG); this.send = G(1, this.wet);
    this.applyVolumes();
  }
  async load(voiceData, sfxData, progress) {
    const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, names = Object.keys({ ...SYNTH, ...sfxData }); let i = 0;
    await Promise.all(Object.keys(sfxData || {}).map(async n => { try { const b = await Promise.all(sfxData[n].map(d => this.ctx.decodeAudioData(b64(d)))); if (LOOP.includes(n)) b[0] = this.seamless(b[0]); this.buf[n] = b; } catch (e) { console.warn('sfx', n, e); } }));
    for (const n of names) { progress?.(++i / names.length * 0.5); if (this.buf[n] || !SYNTH[n]) continue; const cnt = MULTI[n] || 1; this.buf[n] = []; for (let v = 0; v < cnt; v++) this.buf[n].push(this.toBuf(SYNTH[n](v))); await new Promise(r => setTimeout(r)); }
    // impulse response: concrete shaft, long and dark
    const T = 4.6, ir = this.ctx.createBuffer(2, T * SR, SR); for (let ch = 0; ch < 2; ch++) { const x = noise(T); let y = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, a = 0.55 * Math.exp(-t * 1.6) + 0.045; y += a * (x[i] - y); x[i] = y * Math.exp(-t * 1.35) * (t < 0.012 ? 0.15 : 1); } for (const [d, g] of [[0.019, 0.8], [0.031, 0.6], [0.047, 0.55], [0.083, 0.4], [0.127, 0.3], [0.211, 0.22]]) x[(d + ch * 0.0037) * SR | 0] += g; ir.copyToChannel(norm(x, 0.7), ch); } { const o = new OfflineAudioContext(2, T * this.ctx.sampleRate, this.ctx.sampleRate), q = o.createBufferSource(); q.buffer = ir; q.connect(o.destination); q.start(); this.wet.buffer = await o.startRendering(); }
    const ids = Object.keys(voiceData); let k = 0;
    await Promise.all(ids.map(async id => { try { this.voice[id] = await this.ctx.decodeAudioData(b64(voiceData[id])); } catch (e) { console.warn('voice', id, e); } progress?.(0.5 + ++k / ids.length * 0.5); }));
    this.loops = {}; const loop = (n, bus) => { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[n][0]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bus); s.start(); this.loops[n] = g.gain; return s; };
    loop('drone', this.amb); this.shep = loop('shepard', this.amb); loop('hum', this.amb); loop('stat', this.vox); loop('screech', this.scare);
  }
  toBuf(x) { const b = this.ctx.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); return b; }
  // mp3 pads both ends with silence: drop it, then crossfade
  seamless(b) { const r = b.sampleRate, p = r * 0.06 | 0, x = seam(b.getChannelData(0).slice(p, -p), Math.min(r, b.length / 4) | 0), o = this.ctx.createBuffer(1, x.length, r); o.copyToChannel(x, 0); return o; }
  applyVolumes() { if (!this.ctx) return; const s = this.set; this.master.gain.value = s.master; this.sfx.gain.value = s.sfx; this.amb.gain.value = s.amb; this.vox.gain.value = s.voice; this.scare.gain.value = s.sfx * (s.softScare ? 0.45 : 1); }
  level(loop, v, t = 0.6) { const g = this.loops?.[loop]; if (g) g.setTargetAtTime(v, this.ctx.currentTime, t / 3); }
  // positional one-shot. wet = reverb send, bus = sfx|scare
  // in a loop name take 0 is the loop, the others are its one-shots; the same take never comes twice in a row
  play(name, { pos, vol = 1, rate = 1, wet = 0.25, bus = 'sfx', delay = 0, lpf = 0, voice = false, hrtf = true, ref = 1.5 } = {}) {
    if (!this.ctx) return null; const c = this.ctx, src = c.createBufferSource(), set = voice ? [this.voice[name]] : this.buf[name]; if (!set || !set[0]) return null;
    const lo = !voice && set.length > 1 && LOOP.includes(name) ? 1 : 0, n1 = set.length - lo; let k = R() * n1 | 0; if (n1 > 1 && k === set.last) k = (k + 1) % n1; set.last = k; src.buffer = set[k + lo]; src.playbackRate.value = rate; const g = c.createGain(); g.gain.value = vol; let n = src;
    if (lpf) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpf; n.connect(f); n = f; }
    n.connect(g);
    if (pos) { const p = c.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.1; const s = (a, v) => a ? a.value = v : 0; s(p.positionX, pos.x); s(p.positionY, pos.y); s(p.positionZ, pos.z); g.connect(p); p.connect(this[bus]); src.panner = p; } else g.connect(this[bus]);
    if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.send); }
    src.start(c.currentTime + delay); src.g = g; return src;
  }
  listener(cam) { const l = this.ctx?.listener; if (!l) return; const p = cam.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } }
  update(dt, cam) {
    if (!this.ctx || !this.loops) return; this.listener(cam); this.mic *= Math.exp(-dt * 6); const s = this.stress;
    this.filt.frequency.setTargetAtTime(20000 * Math.pow(0.012, this.muffle), this.ctx.currentTime, 0.1);
    // breath + heart follow stress
    this.bt = (this.bt ?? 2) - dt; if (this.bt < 0) { this.inh = !this.inh; const v = 0.05 + s * 0.42; this.play(this.inh ? 'inhale' : 'exhale', { vol: v * (this.noBreath ? 0 : 1), rate: 0.86 + s * 0.42 + R() * 0.06, wet: 0.05 }); this.bt = (this.inh ? 1.15 : 1.9) / (1 + s * 1.7) * (0.92 + R() * 0.16); this.mic = Math.max(this.mic, s * 0.3); }
    this.ht = (this.ht ?? 1) - dt; if (this.ht < 0) { this.ht = 60 / (68 + s * 92); if (s > 0.35) this.play('heart', { vol: (s - 0.35) * 1.1, wet: 0 }); }
    const c = this.cry; if (c.on) { c.t -= dt; if (c.t < 0) { // the source: always ~200 m below, unless it is not
      const near = 1 - c.dist, q = R(), p = cam.position, pos = c.pos || { x: p.x + (R() - 0.5) * 0.6, y: p.y - 4 - 5 * c.dist, z: p.z + (R() - 0.5) * 0.6 }, o = { pos, vol: (0.20 + near * 1.05) * (c.vol ?? 1), wet: 0.75 - near * 0.4, lpf: 620 + near * near * 7500, ref: 3, rate: 0.97 + R() * 0.07 };
      if (q < 0.62) this.play('sob', o); else if (q < 0.72) this.play('sniff', { ...o, vol: o.vol * near }); else this.play(['f02', 'h01', 'h04'][R() * 3 | 0], { ...o, voice: true, vol: o.vol * 0.8 }); if (c.rec) this.mic = Math.max(this.mic, 0.18 + near * 0.7); c.t = 1.5 + R() * (2.4 + 1.6 * c.dist); } }
  }
}
