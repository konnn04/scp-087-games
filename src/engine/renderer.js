import * as THREE from 'three';

export const PRESETS = {
  low:    { scale: 0.68, shadow: 512,  bloom: false, blur: 0, msaa: 0, tex: 512,  dust: 120 },
  medium: { scale: 0.75, shadow: 1024, bloom: true,  blur: 5, msaa: 0, tex: 1024, dust: 260 },
  high:   { scale: 1.0,  shadow: 1024, bloom: true,  blur: 8, msaa: 2, tex: 1024, dust: 420 },
  ultra:  { scale: 1.25, shadow: 2048, bloom: true,  blur: 14, msaa: 4, tex: 2048, dust: 700 },
};

const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

const FINAL = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene, tBloom, tFreeze;
uniform vec2 uRes, uVel;
uniform float uTime, uExposure, uDistort, uCA, uGrain, uGlitch, uFade, uGain, uBloom, uVig, uTear, uFreeze, uDesat, uGamma, uCrt, uTunnel, uFlash;
uniform vec3 uFadeCol;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec2 lens(vec2 uv, float k){
  vec2 d=uv-.5; d.x*=uRes.x/uRes.y; float r2=dot(d,d);
  float f=1.+k*(r2*.62+r2*r2*.55); float n=1.+k*(.25*.62+.0625*.55)*1.75;
  d*=f/n; d.x*=uRes.y/uRes.x; return d+.5;
}
vec3 samp(vec2 uv){ return texture2D(tScene,clamp(uv,.001,.999)).rgb; }
void main(){
  vec2 uv=vUv;
  // epilogue: the whole feed shrinks into a monitor in a dark room
  float mask=1.;
  if(uCrt>0.){
    vec2 c=(uv-.5)*mix(1.,2.5,uCrt); c*=1.+dot(c,c)*.22*uCrt; uv=c+.5;
    vec2 e=smoothstep(vec2(0.),vec2(.012),uv)*smoothstep(vec2(0.),vec2(.012),1.-uv); mask=mix(1.,e.x*e.y,min(1.,uCrt*6.));
  }
  float t=floor(uTime*24.);
  // transmission faults: displaced macro-block rows
  float row=floor(uv.y*mix(60.,18.,h1(t)));
  float g=step(1.-uGlitch*.55,h2(vec2(row,t)));
  uv.x+=g*(h2(vec2(row+3.,t))-.5)*.22*uGlitch;
  uv.y+=uTear*(h1(t+9.)-.5)*.12; 
  vec2 blk=floor(uv*uRes/16.); 
  float bad=step(1.-uGlitch*.28,h2(blk*.13+t));
  uv+=bad*(vec2(h2(blk+t),h2(blk-t))-.5)*.07*uGlitch;

  vec2 q=lens(uv,uDistort);
  vec2 d=q-.5; float r=length(d*vec2(uRes.x/uRes.y,1.));
  float ca=uCA*(.0012+r*r*.009)+uGlitch*.006*g;
  vec3 col=vec3(0.);
  float j=h2(gl_FragCoord.xy+t);
  #if BLUR > 0
    for(int i=0;i<BLUR;i++){
      float f=(float(i)+j)/float(BLUR)-.5; vec2 o=uVel*f;
      col.r+=samp(q+o-d*ca).r; col.g+=samp(q+o).g; col.b+=samp(q+o+d*ca).b;
    }
    col/=float(BLUR);
  #else
    col=vec3(samp(q-d*ca).r,samp(q).g,samp(q+d*ca).b);
  #endif
  // cheap in-camera sharpening
  vec2 px=1./uRes; vec3 n4=samp(q+vec2(px.x,0.))+samp(q-vec2(px.x,0.))+samp(q+vec2(0.,px.y))+samp(q-vec2(0.,px.y));
  #if BLUR == 0
  col+=max(vec3(-.5),(col-n4*.25))*.55;
  #endif
  if(uFreeze>0.) col=mix(col,texture2D(tFreeze,clamp(q,.001,.999)).rgb,uFreeze);
  col=max(col,0.);
  #if BLOOM
    col+=texture2D(tBloom,q).rgb*uBloom;
  #endif
  col*=uExposure;
  float lum=dot(col,vec3(.3,.59,.11));
  // sensor gain noise: strong in the dark, chroma noise is coarser than luma noise
  float dark=1.-smoothstep(0.,.35,lum);
  float nl=h2(gl_FragCoord.xy*1.0+vec2(t*17.,t*31.))-.5;
  vec2 cc=floor(gl_FragCoord.xy/3.);
  vec3 nc=vec3(h2(cc+t*3.),h2(cc+t*5.+9.),h2(cc+t*7.+21.))-.5;
  col+=(nl*(.010+.03*dark)+nc*(.004+.017*dark))*uGrain*uGain;
  col=aces(max(col,0.)*1.05);
  // sensor colour: greenish blacks, warm highlights, low saturation
  lum=dot(col,vec3(.3,.59,.11));
  col=mix(col,vec3(lum),.28+uDesat*.72);
  col=mix(col*vec3(.93,1.03,.98),col*vec3(1.05,1.,.92),smoothstep(.1,.7,lum));
  col+=vec3(.0030,.0048,.0042)*uGain;
  col=pow(max(col,vec3(1e-5)),vec3(1./(2.2*uGamma)));
  // codec: posterised shadows in 8x8 blocks
  float bn=h2(floor(gl_FragCoord.xy/8.)+floor(uTime*6.)); 
  float ql=mix(255.,46.,dark*.7); col=mix(col,floor(col*ql+bn)/ql,.6*step(.01,uGrain));
  // lens housing
  float v=smoothstep(uVig+.42,uVig-.10,r); col*=mix(.0,1.,v);
  col*=1.-uTunnel*smoothstep(.12,.62,r);
  col*=1.-.035*sin(gl_FragCoord.y*3.14159*.5+uTime*3.)*uGrain;
  float st=h2(gl_FragCoord.xy*.5+t*13.);
  col=mix(col,vec3(st*st*.75),clamp(uGlitch*uGlitch*.55*step(.6,h2(vec2(floor(uv.y*9.),t*1.7))),0.,1.));
  col+=uFlash;
  if(uCrt>0.){ float sl=.82+.18*sin(uv.y*uRes.y*1.2); col*=mix(1.,sl,uCrt); col=mix(vec3(.004,.005,.006)+.02*max(0.,.6-length((vUv-.5)*1.6))*vec3(.5,.8,.75)*uCrt,col*1.1,mask); }
  col=mix(col,uFadeCol,uFade);
  gl_FragColor=vec4(col,1.);
}`;

const DOWN = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th;
void main(){ vec3 c=texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv).rgb*4.; c=min(max(c*.125,0.),vec3(12.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.+.001,l); gl_FragColor=vec4(c,1.); }`;
const BLURS = `varying vec2 vUv; uniform sampler2D t; uniform vec2 dir;
void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+dir*1.385).rgb+texture2D(t,vUv-dir*1.385).rgb)*.316; c+=(texture2D(t,vUv+dir*3.231).rgb+texture2D(t,vUv-dir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`;

export class Renderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: /[?&]debug/.test(location.search) });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass encodes sRGB itself
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
    this.cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.dyn = 1; this.preset = 'medium'; this.q = PRESETS.medium; this.userScale = 1;
    const u = v => ({ value: v });
    this.u = {
      tScene: u(null), tBloom: u(null), tFreeze: u(null), uRes: u(new THREE.Vector2(1, 1)), uVel: u(new THREE.Vector2()),
      uTime: u(0), uExposure: u(1), uDistort: u(1), uCA: u(1), uGrain: u(1), uGlitch: u(0), uTear: u(0), uFade: u(1), uGain: u(1), uBloom: u(0.5), uVig: u(0.74),
      uFreeze: u(0), uDesat: u(0), uGamma: u(1), uCrt: u(0), uTunnel: u(0), uFlash: u(0), uFadeCol: u(new THREE.Color(0, 0, 0)),
    };
    this.down = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: DOWN, uniforms: { t: u(null), px: u(new THREE.Vector2()), th: u(0) }, depthTest: false, depthWrite: false });
    this.blur = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BLURS, uniforms: { t: u(null), dir: u(new THREE.Vector2()) }, depthTest: false, depthWrite: false });
    this.setPreset('medium');
  }
  static guess(gpu) {
    const g = gpu.toLowerCase();
    if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'low';
    if (/rtx|rx [67]\d{3}|rx 9|arc\(tm\) [ab]|apple m[1-9]|gtx 10[78]0/.test(g)) return 'ultra';
    if (/gtx|geforce|quadro|radeon rx|rx 5|apple/.test(g)) return 'high';
    if (/iris|xe|vega|radeon|780m|680m/.test(g)) return 'medium';
    return 'low'; // Intel UHD / HD and unknown parts
  }
  setPreset(name) {
    this.preset = name; this.q = PRESETS[name];
    this.final?.dispose();
    this.final = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FINAL, uniforms: this.u, defines: { BLUR: this.q.blur, BLOOM: this.q.bloom ? 1 : 0 }, depthTest: false, depthWrite: false });
    this.resize(true);
  }
  resize(force) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
    // the canvas keeps native size for the noise/OSD, the scene is rendered at a scaled resolution
    const cap = Math.min(1, Math.sqrt(2560 * 1440 / (W * H * dpr * dpr)));
    const w = Math.max(2, W * dpr * cap * Math.min(1, this.q.scale + 0.15) | 0), h = Math.max(2, H * dpr * cap * Math.min(1, this.q.scale + 0.15) | 0);
    const s = this.q.scale * this.userScale * this.dyn, sw = Math.max(2, W * dpr * cap * s | 0), sh = Math.max(2, H * dpr * cap * s | 0);
    if (!force && this.key === `${w},${h},${sw},${sh}`) return;
    this.key = `${w},${h},${sw},${sh}`;
    this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    this.u.uRes.value.set(w, h);
    const mk = (a, b, depth, samples = 0) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: depth, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    [this.rt, this.b1, this.b2, this.frz].forEach(t => t?.dispose());
    this.rt = mk(sw, sh, true, this.q.msaa);
    this.frz = mk(sw, sh, true, this.q.msaa);
    const bw = Math.max(2, sw >> 2), bh = Math.max(2, sh >> 2);
    this.b1 = mk(bw, bh, false); this.b2 = mk(bw, bh, false);
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.quad, this.cam2); }
  freeze(scene, cam) { // hold one frame (transmission freeze)
    this.r.setRenderTarget(this.frz); this.r.render(scene, cam); this.u.tFreeze.value = this.frz.texture; this.u.uFreeze.value = 1;
  }
  render(scene, cam) {
    this.r.info.reset();
    this.r.setRenderTarget(this.rt); this.r.render(scene, cam);
    this.u.tScene.value = this.rt.texture;
    if (this.q.bloom) {
      this.down.uniforms.t.value = this.rt.texture; this.down.uniforms.px.value.set(2 / this.rt.width, 2 / this.rt.height);
      this.pass(this.down, this.b1);
      for (const k of [1, 2.6]) {
        this.blur.uniforms.t.value = this.b1.texture; this.blur.uniforms.dir.value.set(k / this.b1.width, 0); this.pass(this.blur, this.b2);
        this.blur.uniforms.t.value = this.b2.texture; this.blur.uniforms.dir.value.set(0, k / this.b1.height); this.pass(this.blur, this.b1);
      }
      this.u.tBloom.value = this.b1.texture;
    }
    this.pass(this.final, null);
  }
  // Evidence stills for the final report: re-expose the frame the way an analyst would.
  still(scene, cam, gain = 7, mark = null, w = 960, h = 540) { // returns a function: developing the picture waits until the report
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    const asp = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix();
    this.r.setRenderTarget(rt); this.r.render(scene, cam);
    const mk = mark && mark.clone().project(cam), dist = mark ? mark.distanceTo(cam.position) : 1, rad = Math.max(24, 0.24 / dist / Math.tan(cam.fov * Math.PI / 360 / cam.zoom) * h / 2);
    cam.aspect = asp; cam.updateProjectionMatrix();
    const buf = new Uint16Array(w * h * 4); this.r.readRenderTargetPixels(rt, 0, 0, w, h, buf); rt.dispose(); this.r.setRenderTarget(null);
    return () => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4;
      let l = (THREE.DataUtils.fromHalfFloat(buf[i]) * 0.3 + THREE.DataUtils.fromHalfFloat(buf[i + 1]) * 0.59 + THREE.DataUtils.fromHalfFloat(buf[i + 2]) * 0.11) * gain;
      l = Math.pow(l / (1 + l), 0.55) + (Math.random() - 0.5) * 0.13; l = Math.max(0, Math.min(1, l)) * (y & 1 ? 0.92 : 1);
      im.data[o] = l * 225; im.data[o + 1] = l * 240; im.data[o + 2] = l * 228; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (mk) { // grease pencil, and the detail blown up in the far corner
      const x = (mk.x * 0.5 + 0.5) * w, y = (0.5 - mk.y * 0.5) * h, q = Math.min(rad * 1.25, 120), Z = 200, ix = x < w / 2 ? w - Z - 18 : 18, iy = 18; g.strokeStyle = '#c2281c'; g.lineWidth = 4; g.lineCap = 'round';
      const s = document.createElement('canvas'); s.width = s.height = Z; s.getContext('2d').drawImage(c, x - q, y - q, q * 2, q * 2, 0, 0, Z, Z); g.drawImage(s, ix, iy); g.strokeRect(ix, iy, Z, Z);
      g.beginPath(); for (let i = 0; i <= 44; i++) { const a = -0.7 + i / 44 * 6.9, r = rad * (1.02 + 0.09 * Math.sin(a * 1.3) + i * 0.003); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * 1.12); } g.stroke();
    }
    return c.toDataURL('image/jpeg', 0.78); };
  }
}
