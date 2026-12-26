import * as THREE from 'three';
import BIN from '../../assets/ghost.bin';
import { wellify } from './stairwell.js';

// The woman from landing 18. Sculpted in Blender by tools/ghost.py; the origin is the centre of her head, +z is her front.
export function makeGhost() {
  const G = new THREE.Group(), u = { uGlow: { value: 0 } }, buf = BIN.slice().buffer, dv = new DataView(buf); let o = 4;
  const lit = (m, k, eye, wet = '') => { wellify(m, { key: 'gh' + k }); const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.uniforms.uGlow = u.uGlow;
    // a headlight of its own, so the picture never depends on where the lamp happens to point
    s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', eye ? 'outgoingLight=min(outgoingLight*.1,vec3(.1))+vec3(1.,1.,.94)*uGlow*1.7*pow(max(0.,normal.z),.6);\n#include <opaque_fragment>' : '{ vec3 al=diffuseColor.rgb*diffuseColor.rgb*2.1; float l=dot(outgoingLight,vec3(.33)); outgoingLight*=.16/(1.+l*2.2); outgoingLight+=al*uGlow*(pow(max(0.,normal.z*.80+normal.y*.42+normal.x*-.42),2.2)*1.15+.03*max(0.,normal.z)); ' + wet + ' }\n#include <opaque_fragment>'); }; return m; };
  const mats = { skin: lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), 's'), gown: lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 'g'), hair: lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), 'h', false, 'outgoingLight+=uGlow*(diffuseColor.rgb*1.2+vec3(.055,.058,.055)*pow(max(0.,normal.z*.55+normal.y*.55-normal.x*.5),5.)+vec3(.014)*pow(1.-abs(normal.z),3.));') };
  for (let i = dv.getUint32(0, true); i > 0; i--) {
    const name = String.fromCharCode(...new Uint8Array(buf, o, 8)).replace(/\0/g, ''), n = dv.getUint32(o + 8, true), ni = dv.getUint32(o + 12, true), wide = dv.getUint32(o + 16, true), f = k => dv.getFloat32(o + 20 + k * 4, true), lo = [f(0), f(1), f(2)], sz = [f(3) - f(0), f(4) - f(1), f(5) - f(2)]; o += 44;
    const take = (T, c) => { const a = new T(buf, o, c); o += Math.ceil(c * T.BYTES_PER_ELEMENT / 4) * 4; return a; }, q = take(Uint16Array, n * 3), nr = take(Int8Array, n * 3), cl = take(Uint8Array, n * 3), ix = take(wide ? Uint32Array : Uint16Array, ni), P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (let k = 0; k < n * 3; k++) { P[k] = lo[k % 3] + q[k] / 65535 * sz[k % 3]; C[k] = (cl[k] / 255) ** 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = new THREE.Mesh(g, mats[name]); m.castShadow = true; m.frustumCulled = false; G.add(m);
  }
  const eye = lit(new THREE.MeshStandardMaterial({ color: 0xd8d8cf, roughness: 0.3 }), 'e', true), eg = new THREE.SphereGeometry(0.0158, 32, 20);
  for (const x of [-1, 1]) { const e = new THREE.Mesh(eg, eye); e.position.set(x * 0.0305, 0.008, 0.0535); G.add(e); }
  G.userData.glow = v => { u.uGlow.value = v; }; G.visible = false; return G;
}
