/* ============================================================================
   visual-upgrade.js — 「拾光圣诞」poster-grade visual layer
   ----------------------------------------------------------------------------
   The published app is a bundled module. This layer runs BEFORE app.bundle.js,
   hooks shared Three.js prototypes to capture the live scene / camera /
   renderer / UnrealBloomPass, and then augments them with:
     - deep navy night + teal/emerald volumetric aurora (full-screen shader)
     - a fuller fluffy emerald radial-stardust fir + pine needle layers
     - a 3.25-turn golden spiral ribbon with flowing gold dust + halos
     - a sharp hand-drawn gold wireframe star with four-point flares
     - restrained red / gold / silver baubles, six-arm snowflakes, warm lights
     - a cyan-white stardust vortex + ground-hugging aurora mist pedestal
   Original photo upload, gesture state, shape switching, photo orbs, dialogs,
   OrbitControls, quality selector and offline model loading are left intact.
   ========================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';

/* The photo showcase is an explicit "show me the transition" moment. Several
   Windows / remote-desktop / headless setups report prefers-reduced-motion:
   reduce, which made the app's built-in photo open/close transitions instant
   (the "无过渡动画" problem). Opt the showcase (and the app's short motion
   effects) into motion while leaving CSS other accessibility behaviour alone. */
try {
  const nativeMM = window.matchMedia.bind(window);
  window.matchMedia = function (query) {
    if (/prefers-reduced-motion/i.test(String(query))) {
      return { matches: false, media: String(query), onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
    }
    return nativeMM(query);
  };
} catch (e) {}

const SG = (window.__SG = window.__SG || { scenes: [], passes: [], ready: false });
// Collapsible photo album tab (built early so the thumbnail row is tucked away
// from the first paint instead of covering the tree). Skipped in ?poster=off.
if (new URLSearchParams(location.search).get('poster') !== 'off') {
  const bootTray = () => {
    try { SG.photoTray = initPhotoTray(); } catch (e) { SG._trayErr = String(e && e.stack || e); console.warn('[poster] photo tray', e); }
  };
  SG._trayReadyState = document.readyState;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootTray, { once: true });
  else bootTray();
}
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------- capture hooks ------------------------------ */
if (!SG._addHooked) {
  SG._addHooked = true;
  const origAdd = THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add = function (...args) {
    try {
      if (this && this.isScene && !SG.scenes.includes(this)) { SG.scenes.push(this); SG.scene = this; }
      for (const o of args) if (o && o.isScene && !SG.scenes.includes(o)) SG.scenes.push(o);
    } catch (e) {}
    return origAdd.apply(this, args);
  };
}
if (!SG._composerHooked) {
  SG._composerHooked = true;
  const origAddPass = EffectComposer.prototype.addPass;
  EffectComposer.prototype.addPass = function (pass) {
    try {
      SG.composer = this;
      SG.renderer = this.renderer;
      SG.passes.push(pass);
      if (pass && pass.scene) { if (!SG.scenes.includes(pass.scene)) SG.scenes.push(pass.scene); SG.scene = pass.scene; }
      if (pass && pass.camera) SG.camera = pass.camera;
    } catch (e) {}
    return origAddPass.call(this, pass);
  };
}
// The bundled app requests its optional config from root (`/custom-config.json`).
// Rewrite that one request relative to the document so sub-path deployments
// (GitHub Pages project site, repo-root preview, /shiguang/ on CloudBase) work.
if (!SG._fetchHooked) {
  SG._fetchHooked = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const raw = typeof input === 'string' ? input : (input && input.url) || '';
      if (raw === '/custom-config.json' || raw.startsWith('/custom-config.json?')) {
        // Double-clicked desktop single-file edition: file:// cannot fetch, so
        // answer the optional config locally with the shipped defaults.
        if (location.protocol === 'file:') {
          return Promise.resolve(new Response(JSON.stringify({ theme: 'classic', defaultShape: 'tree', lighting: { photoCount: 7 }, photos: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        input = new URL('custom-config.json', document.baseURI).href;
      }
    } catch (e) {}
    return origFetch(input, init);
  };
}

/* --------------------------------- layout --------------------------------- */
// World coordinates of the original scene (camera at [0,1.2,17], fov 40):
//   original tree base  y ≈ -2.38 ; top star centre y ≈ 4.55 ; |x| max ≈ 2.4
const BASE_Y = -2.35, TOP_Y = 4.12, TREE_H = TOP_Y - BASE_Y, RMAX = 2.62, STAR_Y = 4.56;
function envAt(h) {
  const u = clamp((h - 0.08) / 0.92, 0, 1);
  return 0.12 + RMAX * Math.pow(1 - u, 1.02);
}

const HEX = (h) => new THREE.Color(h);
const C_DEEP = [0.025, 0.27, 0.205];
const C_MID = [0.055, 0.56, 0.405];
const C_LIGHT = [0.17, 0.88, 0.63];
const C_MINT = [0.48, 1.0, 0.79];
const C_WHITE = [0.83, 1.0, 0.93];
const C_CYAN = [0.27, 0.9, 0.96];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ----------------------------- canvas textures ----------------------------- */
function makeGlowTexture(size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,.72)');
  grd.addColorStop(0.46, 'rgba(255,255,255,.2)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeFlakeTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.translate(S / 2, S / 2);
  g.strokeStyle = 'rgba(230,250,250,.98)'; g.fillStyle = 'rgba(230,250,250,.98)';
  g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(150,235,255,.95)'; g.shadowBlur = 9;
  for (let k = 0; k < 6; k++) {
    g.save(); g.rotate(k * Math.PI / 3);
    g.lineWidth = 6.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -108); g.stroke();
    g.lineWidth = 4.6;
    for (const [at, up, side] of [[42, 30, 22], [70, 24, 19], [92, 16, 14]]) {
      g.beginPath(); g.moveTo(0, -at); g.lineTo(-side, -at - up); g.moveTo(0, -at); g.lineTo(side, -at - up); g.stroke();
    }
    g.beginPath(); g.moveTo(0, -65); g.lineTo(0, -84); g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeStarTexture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); const cx = S / 2, cy = S / 2;
  const starPath = (R, innerRatio) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? R : R * innerRatio;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  };
  const flare = (w, h, rot, alpha, rgb = '255,240,200') => {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, h));
    grd.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    grd.addColorStop(0.22, 'rgba(' + rgb + ',' + (alpha * 0.72) + ')');
    grd.addColorStop(0.62, 'rgba(' + rgb + ',' + (alpha * 0.16) + ')');
    grd.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, -h); g.quadraticCurveTo(w * 0.2, -w * 0.25, w, 0);
    g.quadraticCurveTo(w * 0.2, w * 0.25, 0, h);
    g.quadraticCurveTo(-w * 0.2, w * 0.25, -w, 0);
    g.quadraticCurveTo(-w * 0.2, -w * 0.25, 0, -h);
    g.closePath(); g.fill(); g.restore();
  };
  g.globalCompositeOperation = 'lighter';
  // wide warm heart + four-point flares (long vertical/horizontal, shorter diagonals)
  const halo = g.createRadialGradient(cx, cy, 0, cx, cy, 430);
  halo.addColorStop(0, 'rgba(255,230,160,.62)'); halo.addColorStop(.22, 'rgba(255,206,112,.22)');
  halo.addColorStop(.55, 'rgba(255,190,90,.07)'); halo.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = halo; g.fillRect(0, 0, S, S);
  flare(76, 488, 0, 0.78); flare(470, 72, 0, 0.52);
  flare(35, 236, Math.PI / 4, 0.48); flare(32, 220, -Math.PI / 4, 0.42);
  // inner hollow wash
  starPath(202, 0.445); g.fillStyle = 'rgba(255,224,148,.055)'; g.fill();
  // layered gold wireframe: bloom pass → bezel → sharp warm-white core
  g.lineJoin = 'miter'; g.lineCap = 'round';
  g.shadowColor = 'rgba(255,194,92,.95)'; g.shadowBlur = 34;
  starPath(205, 0.44); g.strokeStyle = 'rgba(255,206,112,.58)'; g.lineWidth = 25; g.stroke();
  g.shadowBlur = 18; starPath(205, 0.44); g.strokeStyle = 'rgba(255,224,148,.95)'; g.lineWidth = 11; g.stroke();
  g.shadowBlur = 0; starPath(205, 0.44); g.strokeStyle = '#fff8e2'; g.lineWidth = 4.8; g.stroke();
  // inner echo line for a crisp engraved look
  starPath(179, 0.44); g.strokeStyle = 'rgba(255,230,165,.56)'; g.lineWidth = 2.2; g.stroke();
  // crisp glints at the tips
  g.shadowBlur = 10;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * TAU / 5;
    g.fillStyle = 'rgba(255,250,225,.92)';
    g.beginPath(); g.arc(cx + Math.cos(a) * 205, cy + Math.sin(a) * 205, 5.2, 0, TAU); g.fill();
  }
  g.shadowBlur = 0;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ------------------------------ full-screen aurora ------------------------- */
function buildAurora() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1.6 }, uStrength: { value: 1.0 } },
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.99995,1.0); }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uAspect, uStrength;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0.0,a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
      void main(){
        vec2 p = vUv;
        vec2 d = vec2((p.x-.5)*uAspect, p.y-.49);
        float rad = length(d);
        // broad teal → emerald halo behind the tree, fading to deep navy edges
        float halo = exp(-rad*rad*5.2);
        vec3 blue = vec3(.035,.21,.46), teal = vec3(.04,.63,.58), emerald = vec3(.22,.97,.66);
        vec3 col = mix(blue, teal, smoothstep(.55,.08,rad)) * halo * .55;
        col += emerald * exp(-pow(rad*.92, 2.0)*15.0) * .18;
        // three soft flowing curtains (teal / cyan / emerald), kept low & diffused
        for (int i=0;i<3;i++){
          float fi=float(i);
          float yb = .555 + fi*.075 + .065*sin(p.x*(2.8+fi*.7)+uTime*(.17+fi*.045)+fi*1.9) + .022*sin(p.x*10.5-uTime*.36+fi*2.3);
          float band = smoothstep(.115,.005,abs(p.y-yb));
          band *= mix(.28,.82,smoothstep(.02,.32,p.x)*smoothstep(.985,.66,p.x));
          float rays = .50 + .50*sin(p.x*(38.+fi*11.) + sin(p.y*13.+uTime*.3)*2.4 + uTime*(.42+fi*.17));
          rays = pow(max(rays,0.0),1.5);
          vec3 c = mix(teal, emerald, .38+.28*fi); c = mix(c, blue, .16*fi);
          col += c * band * rays * (.15-.024*fi);
        }
        // slow mist clouds concentrated around the hollow behind the tree
        float fog = fbm(vec2(p.x*2.2+uTime*.012, p.y*2.8-uTime*.02));
        col += teal * fog * halo * .08;
        // faint film grain to avoid banding in the dark navy gradient
        col += (noise(gl_FragCoord.xy*.8+uTime*.1)-.5) * .008;
        gl_FragColor = vec4(max(col,0.0)*uStrength, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1000;
  return mesh;
}

/* ----------------------------- stardust material -------------------------- */
function buildStardustMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: 900 }, uOpacity: { value: 1 } },
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      attribute vec3 aColor; attribute float aSize, aPhase, aSpark;
      uniform float uTime, uRes;
      varying vec3 vColor; varying float vTw, vSpark;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mv;
        float depth = max(1.0, -mv.z);
        // subtle particle depth-of-field: nearer/farther dust gets a slightly softer,
        // larger footprint while the mid-tree layer stays pin-sharp
        float coc = clamp(abs(depth-17.0)/15.0, 0.0, 1.0);
        gl_PointSize = aSize * (uRes/900.0) * (17.0/depth) * (1.0 + .55*coc);
        vColor = aColor; vSpark = aSpark;
        vTw = .68 + .32*sin(uTime*(.55+aPhase*.8) + aPhase*6.283);
      }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vColor; varying float vTw, vSpark;
      uniform float uOpacity;
      void main(){
        vec2 p = gl_PointCoord*2.0-1.0; float r = length(p);
        if (r > 1.0) discard;
        float halo = pow(max(0.0, 1.0-r), 2.25);
        float core = exp(-r*r*9.5);
        float a = (halo*.34 + core*.95) * vTw * (.52+.6*vSpark) * uOpacity;
        vec3 c = vColor * (.92 + 1.12*vSpark);
        gl_FragColor = vec4(c*a, a);
      }`,
  });
}

function pointsGeometry(positions, colors, sizes, phases, sparks) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(colors), 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sizes), 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(phases), 1));
  g.setAttribute('aSpark', new THREE.BufferAttribute(new Float32Array(sparks), 1));
  return g;
}

/* --------------------------------- tree ----------------------------------- */
function buildTreeLayer(updaters) {
  const rnd = mulberry32(0x51a0);
  const pts = [], cols = [], sizes = [], phases = [], sparks = [];
  const lpos = [], lcol = [];
  const addP = (x, y, z, c, s, spark) => { pts.push(x, y, z); cols.push(c[0], c[1], c[2]); sizes.push(s); phases.push(rnd()); sparks.push(spark); };
  const addL = (ax, ay, az, bx, by, bz, c) => { lpos.push(ax, ay, az, bx, by, bz); lcol.push(c[0], c[1], c[2], c[0], c[1], c[2]); };

  const TIERS = 15;
  for (let ti = 0; ti < TIERS; ti++) {
    const f = ti / (TIERS - 1);
    const h = 0.075 + f * 0.905;
    const y0 = BASE_Y + h * TREE_H;
    const env = envAt(h);
    const cnt = Math.round(16 - f * 5.5);
    const off = ti * 1.37;
    for (let k = 0; k < cnt; k++) {
      const ang = off + k / cnt * TAU + (rnd() - .5) * .21;
      const len = env * (.80 + rnd() * .27);
      const droop = len * (.055 + rnd() * .12) + .015;
      const arm = [];
      for (let j = 0; j <= 16; j++) {
        const t = j / 16;
        const r = .10 + len * t;
        const aa = ang + Math.sin(t * 2.7 + ti * .9) * .06 + (rnd() - .5) * .04;
        const px = Math.cos(aa) * r, pz = Math.sin(aa) * r * .94;
        const py = y0 + .05 * (1 - t) - droop * t * t + (rnd() - .5) * .035;
        arm.push([px, py, pz]);
        // short pine needles (additive line segments) — denser toward the tips
        if (j >= 2) {
          for (let q = 0; q < 2; q++) {
            const dx = Math.cos(aa) * (.45 + rnd() * .65) - Math.sin(aa) * ((rnd() - .5) * .9);
            const dz = Math.sin(aa) * (.45 + rnd() * .65) + Math.cos(aa) * ((rnd() - .5) * .9);
            const dy = -.12 + (rnd() - .5) * .6;
            const nl = (.075 + rnd() * .145) * (.82 + .45 * t);
            const cc = mix3(C_DEEP, C_MID, .35 + .55 * rnd()); cc[0] += .10 * t; cc[1] += .17 * t; cc[2] += .11 * t;
            addL(px, py, pz, px + dx * nl, py + dy * nl, pz + dz * nl, cc);
          }
        }
        // emerald stardust along each bough
        if (j >= 3) {
          for (let q = 0; q < 2; q++) {
            const tt = clamp(t + (rnd() - .5) * .05, 0, 1.05);
            const rr = .10 + len * tt;
            const jx = (rnd() - .5) * .075, jy = (rnd() - .5) * .07, jz = (rnd() - .5) * .075;
            const edge = clamp(rr / Math.max(.1, env), 0, 1.2);
            let c = mix3(C_DEEP, C_MID, .15 + .5 * edge + .25 * rnd());
            c = mix3(c, C_LIGHT, .14 + .52 * Math.pow(edge, 2.2) * rnd());
            if (edge > .72 && rnd() > .72) c = mix3(c, C_MINT, .55);
            const spark = rnd() > .9 ? .7 + rnd() * .3 : rnd() * .22;
            addP(Math.cos(aa) * rr + jx, py + jy, Math.sin(aa) * rr * .94 + jz, c, (1.15 + rnd() * 1.85) * (0.8 + .25 * edge), spark);
          }
        }
      }
      // a few glowing brush tips per bough
      const tipP = arm[arm.length - 1];
      if (rnd() > .22) addP(tipP[0] + (rnd() - .5) * .09, tipP[1] + (rnd() - .5) * .08, tipP[2] + (rnd() - .5) * .09, mix3(C_MINT, C_WHITE, rnd() * .7), 2.1 + rnd() * 2.3, .45 + rnd() * .42);
    }
  }
  // soft volume dust filling the bough layers
  for (let i = 0; i < 8400; i++) {
    const h = 0.03 + rnd() * .975;
    const env = envAt(h);
    const r = env * Math.pow(rnd(), .62);
    const ang = rnd() * TAU;
    const droop = (r / Math.max(.1, env)) * .19;
    const y = BASE_Y + h * TREE_H - droop + (rnd() - .5) * .19;
    const edge = clamp(r / Math.max(.1, env), 0, 1);
    let c = mix3(C_DEEP, C_MID, .15 + .45 * rnd());
    c = mix3(c, C_LIGHT, .10 + .45 * edge * rnd());
    if (rnd() > .93) c = mix3(c, C_MINT, .55);
    const spark = rnd() > .87 ? .55 + rnd() * .45 : rnd() * .22;
    addP(Math.cos(ang) * r, y, Math.sin(ang) * r * .92, c, 1.0 + rnd() * 1.8 + edge * .7, spark);
  }
  // luminous mint/cyan fuzz along the silhouette — the “velvet” edge
  for (let i = 0; i < 1900; i++) {
    const h = .045 + rnd() * .95;
    const env = envAt(h);
    const ang = rnd() * TAU;
    const r = env * (.93 + rnd() * .14);
    const y = BASE_Y + h * TREE_H + (rnd() - .5) * .16 - .02;
    let c = rnd() > .55 ? mix3(C_MINT, C_WHITE, rnd() * .7) : mix3(C_LIGHT, C_CYAN, rnd() * .8);
    addP(Math.cos(ang) * r, y, Math.sin(ang) * r * .92, c, 1.9 + rnd() * 2.7, .28 + rnd() * .62);
  }
  const group = new THREE.Group(); group.name = 'poster-fir';
  const geom = pointsGeometry(pts, cols, sizes, phases, sparks);
  const mat = buildStardustMaterial();
  mat.uniforms.uOpacity.value = .30;
  const points = new THREE.Points(geom, mat); points.frustumCulled = false; points.renderOrder = 3; group.add(points);
  updaters.push((t, res) => { mat.uniforms.uTime.value = t; mat.uniforms.uRes.value = res; });

  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lpos), 3));
  lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lcol), 3));
  const lm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; lines.renderOrder = 2; group.add(lines);
  return group;
}

/* --------------------------- golden spiral ribbon ------------------------- */
function helixPoint(t) {
  const h = lerp(1.03, .06, t);
  const ang = 1.04 + t * 3.25 * TAU;
  const env = envAt(h);
  const rr = env * (1.01 + .055 * Math.sin(t * TAU * 2.3 + .7)) + .02;
  return {
    x: Math.cos(ang) * rr,
    y: BASE_Y + h * TREE_H + .10 * Math.sin(t * TAU * 2.8 + .4),
    z: Math.sin(ang) * rr,
  };
}

function buildRibbon(updaters) {
  const group = new THREE.Group(); group.name = 'poster-gold-ribbon';
  const N = 460;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N; const p = helixPoint(t);
    const w = (.035 + .016 * Math.sin(t * TAU * 2.3 + .7)) * (0.55 + .45 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(t * 1.02, 0, 1))), .3));
    pos.push(p.x, p.y + w, p.z, p.x, p.y - w, p.z);
    uvs.push(t, 0, t, 1);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  rg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  rg.setIndex(idx);
  const rm = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 } },
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      precision highp float; varying vec2 vUv; uniform float uTime, uOpacity;
      void main(){
        float t = vUv.x;
        float edge = smoothstep(0.0,.24,vUv.y) * smoothstep(1.0,.76,vUv.y);
        float flow = .52 + .48*sin(t*97.0 - uTime*2.9 + vUv.y*4.4);
        float drip = pow(.5+.5*sin(t*39.0 - uTime*1.55 + 2.2), 3.0);
        float spark = pow(.5+.5*sin(t*214.0 + uTime*2.1), 10.0);
        float core = pow(max(0.0,1.0-abs(vUv.y-.5)*1.85), 2.2);
        vec3 gold = mix(vec3(1.0,.25,.006), vec3(1.0,.67,.19), .32+.68*flow);
        gold += vec3(1.0,.82,.42)*spark*.4;
        float a = edge * (.42 + .58*flow + .55*drip + spark*.75) * uOpacity;
        gl_FragColor = vec4(gold * a * 1.34 * (0.72+.6*core), a);
      }`,
  });
  const mesh = new THREE.Mesh(rg, rm); mesh.frustumCulled = false; mesh.renderOrder = 6; group.add(mesh);
  updaters.push((t) => { rm.uniforms.uTime.value = t; });

  // flowing gold dust + soft local halo beads, positions evaluated entirely in the shader
  const dustN = 1280, haloN = 74, n = dustN + haloN;
  const aT = new Float32Array(n), aSpeed = new Float32Array(n), aJit = new Float32Array(n), aPhase = new Float32Array(n), aSize = new Float32Array(n), aKind = new Float32Array(n);
  const rnd = mulberry32(0x901d);
  for (let i = 0; i < n; i++) {
    const isHalo = i >= dustN;
    aT[i] = isHalo ? rnd() : rnd();
    aSpeed[i] = isHalo ? 0 : .026 + rnd() * .044;
    aJit[i] = rnd(); aPhase[i] = rnd() * TAU;
    aSize[i] = isHalo ? 26 + rnd() * 25 : 1.4 + Math.pow(rnd(), 2.3) * 4.3;
    aKind[i] = isHalo ? 1 : 0;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  dg.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  dg.setAttribute('aSpeed', new THREE.BufferAttribute(aSpeed, 1));
  dg.setAttribute('aJit', new THREE.BufferAttribute(aJit, 1));
  dg.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
  dg.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  dg.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  const dm = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: 900 }, uOpacity: { value: 1 } },
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      attribute float aT, aSpeed, aJit, aPhase, aSize, aKind;
      uniform float uTime, uRes;
      varying float vA, vKind, vJit, vTw; varying vec3 vCol;
      float envAt(float h){ return .12 + 2.62*pow(max(0.0,1.0-clamp((h-.08)/.92,0.0,1.0)),1.02); }
      void main(){
        float t = fract(aT + uTime*aSpeed);
        float h = mix(1.03,.06,t);
        float ang = 1.04 + t*3.25*6.2831853 + (aJit-.5)*.05;
        float env = envAt(h);
        float rr = env*(1.01+.055*sin(t*6.2831853*2.3+.7)) + .02 + (aJit-.5)*(.04+.02*aKind);
        vec3 p = vec3(cos(ang)*rr, -2.35 + h*6.47 + .10*sin(t*6.2831853*2.8+.4) + (aJit-.5)*.075, sin(ang)*rr);
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv;
        float depth=max(1.0,-mv.z);
        gl_PointSize = aSize * (uRes/900.0) * (17.0/depth) * (aKind>.5 ? 1.0 : (.75+.45*sin(uTime*2.3+aPhase*6.283)));
        vA = smoothstep(0.0,.024,t)*(1.0-smoothstep(.982,1.0,t));
        vKind=aKind; vJit=aJit; vTw=.68+.32*sin(uTime*(1.1+aJit)+aPhase*4.0);
        vCol = mix(vec3(1.0,.45,.10), vec3(1.0,.80,.42), aJit);
      }`,
    fragmentShader: `
      precision highp float; varying float vA, vKind, vJit, vTw; varying vec3 vCol; uniform float uOpacity;
      void main(){
        vec2 p=gl_PointCoord*2.0-1.0; float r=length(p); if(r>1.0) discard;
        if(vKind>.5){
          float a=pow(max(0.0,1.0-r),2.4)*vA*uOpacity*.12;
          gl_FragColor=vec4(vec3(1.0,.66,.28)*a*1.4,a);
        } else {
          float halo=pow(max(0.0,1.0-r),2.2); float core=exp(-r*r*10.0);
          float a=(halo*.44+core*.98)*vA*vTw*uOpacity;
          gl_FragColor=vec4(vCol*a*1.32,a);
        }
      }`,
  });
  const dust = new THREE.Points(dg, dm); dust.frustumCulled = false; dust.renderOrder = 7; group.add(dust);
  updaters.push((t, res) => { dm.uniforms.uTime.value = t; dm.uniforms.uRes.value = res; });
  return group;
}

/* --------------------------- top wireframe star ---------------------------- */
function buildStar(updaters) {
  const group = new THREE.Group(); group.name = 'poster-top-star';
  const mat = new THREE.SpriteMaterial({ map: makeStarTexture(), color: new THREE.Color(1.12, 1.03, .86), transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat); sprite.position.set(0, STAR_Y, .2); sprite.scale.setScalar(2.45); sprite.renderOrder = 30; group.add(sprite);
  // warm key light at the star so nearby baubles & photo glass catch gold speculars
  const light = new THREE.PointLight(0xffd48a, 16, 8.5, 2.0); light.position.set(0, STAR_Y - .2, .8); group.add(light);
  updaters.push((t) => {
    const s = 2.45 * (1 + .026 * Math.sin(t * 1.8));
    sprite.scale.set(s, s, 1);
    light.intensity = 15 + 3 * Math.sin(t * 1.8);
  });
  return group;
}

/* ------------------------------ ornaments ---------------------------------- */
function buildOrnaments(updaters) {
  const group = new THREE.Group(); group.name = 'poster-ornaments';
  const rnd = mulberry32(0x0c0c1e);
  const sphereGeo = new THREE.SphereGeometry(1, 26, 18);
  const capGeo = new THREE.CylinderGeometry(.14, .19, .20, 10);
  const goldCap = new THREE.MeshStandardMaterial({ color: 0xd8b86a, metalness: .9, roughness: .24 });
  const defs = [];
  for (let i = 0; i < 14; i++) defs.push(i);
  const colors = [
    { c: 0xbd2b33, metal: .78, rough: .18 }, // lacquered red
    { c: 0xe2b760, metal: .94, rough: .16 }, // champagne gold
    { c: 0xd4dde4, metal: .9, rough: .14 },  // moon silver
    { c: 0xe7c47a, metal: .96, rough: .18 },
    { c: 0xc7383d, metal: .8, rough: .16 },
    { c: 0xcfd9df, metal: .92, rough: .16 },
    { c: 0xf1d58c, metal: .93, rough: .2 },
    { c: 0xc4323a, metal: .8, rough: .18 },
    { c: 0xbac9d4, metal: .9, rough: .16 },
    { c: 0xdcae58, metal: .94, rough: .17 },
    { c: 0xd6dee4, metal: .92, rough: .14 },
    { c: 0xc63439, metal: .82, rough: .18 },
    { c: 0xe4ba66, metal: .94, rough: .2 },
    { c: 0xc5d0d9, metal: .9, rough: .15 },
  ];
  const balls = [];
  defs.forEach((i) => {
    const h = .16 + (i / 13) * .71 + (rnd() - .5) * .05;
    const env = envAt(h);
    const ang = .16 + rnd() * (Math.PI - .32);
    const r = env * (.73 + rnd() * .18);
    const rad = .092 + rnd() * .045;
    const x = Math.cos(ang) * r, z = Math.sin(ang) * r, y = BASE_Y + h * TREE_H - .06;
    const c = colors[i % colors.length];
    const mat = new THREE.MeshStandardMaterial({ color: c.c, metalness: c.metal, roughness: c.rough, envMapIntensity: 1.15, emissive: c.c, emissiveIntensity: .055 });
    const m = new THREE.Mesh(sphereGeo, mat); m.position.set(x, y, z); m.scale.setScalar(rad); group.add(m);
    const cap = new THREE.Mesh(capGeo, goldCap); cap.position.set(x, y + rad * .94, z); cap.scale.setScalar(rad * .62); group.add(cap);
    balls.push({ m, rad, baseY: y, phase: rnd() * TAU });
  });
  // warm-white fairy light string: gentle dotted helix just inside the foliage
  const lightPts = [];
  for (let i = 0; i < 88; i++) {
    const t = (i + .4) / 88;
    const h = lerp(.94, .10, t);
    const ang = 2.15 + t * 4.4 * TAU;
    const env = envAt(h);
    const r = env * (.88 + .035 * Math.sin(t * 17 + 1.1));
    lightPts.push(new THREE.Vector3(Math.cos(ang) * r, BASE_Y + h * TREE_H + .07 * Math.sin(t * 22), Math.sin(ang) * r));
  }
  const glowTex = makeGlowTexture(96);
  for (const p of lightPts) {
    const sm = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.16, 1.03, .75), transparent: true, opacity: .48, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false });
    const sp = new THREE.Sprite(sm); sp.position.copy(p); const sz = .13 + rnd() * .07; sp.scale.set(sz, sz, 1); group.add(sp);
    sp.userData.phase = rnd() * TAU; sp.userData.base = .42 + rnd() * .25; sp.userData.kind = 'warm';
  }
  updaters.push((t, res, camera) => {
    for (const b of balls) b.m.position.y = b.baseY + .016 * Math.sin(t * .8 + b.phase);
    group.traverse((o) => { if (o.isSprite && o.userData.kind === 'warm') o.material.opacity = o.userData.base + .2 * Math.sin(t * 1.3 + o.userData.phase); });
  });
  group.userData.balls = balls; group.userData.warmCount = lightPts.length;
  return group;
}

/* ------------------------------ snowflakes --------------------------------- */
function buildSnowflakes(updaters) {
  const group = new THREE.Group(); group.name = 'poster-snowflakes';
  const tex = makeFlakeTexture();
  const rnd = mulberry32(0x5f10);
  const flakes = [];
  const spots = [
    [-3.0, 3.55, -1.5, .58], [3.12, 2.8, -1.8, .46], [-3.55, 1.4, -2.2, .5], [3.5, .95, -1.2, .34],
    [-2.9, -1.05, -.5, .4], [2.95, -.5, -1.3, .38], [-1.85, 4.08, -1.4, .3], [2.0, 3.9, -1.8, .27],
    [3.75, 2.22, -2.3, .32], [-3.8, 2.55, -2.5, .3], [-2.35, -1.9, -1.4, .26], [2.1, -1.65, -1.6, .24],
  ];
  for (const [x, y, z, scale] of spots) {
    const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(.78, .96, .98), transparent: true, opacity: .46, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false });
    const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(scale); s.renderOrder = 9; group.add(s);
    flakes.push({ s, m, phase: rnd() * TAU, base: .3 + rnd() * .28, spin: (rnd() - .5) * .35, baseY: y });
  }
  updaters.push((t) => { for (const f of flakes) { f.m.rotation = f.phase + t * f.spin; f.m.opacity = f.base + .12 * Math.sin(t * .75 + f.phase); f.s.position.y = f.baseY + .035 * Math.sin(t * .5 + f.phase); } });
  return group;
}

/* ---------------------- base vortex + ground aurora mist ------------------- */
function buildBaseVortex(updaters) {
  const group = new THREE.Group(); group.name = 'poster-base-vortex';
  const rnd = mulberry32(0xbead);
  const N = 980;
  const A = new Float32Array(N), R = new Float32Array(N), Y = new Float32Array(N), S = new Float32Array(N), P = new Float32Array(N), C = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    A[i] = rnd() * TAU; R[i] = 1.65 + Math.pow(rnd(), .7) * 1.62; Y[i] = -.09 + rnd() * .32; S[i] = 1.1 + Math.pow(rnd(), 2.2) * 3.2; P[i] = rnd() * TAU;
    const w = rnd(); const c = mix3(mix3(C_CYAN, C_WHITE, w * .72), C_MINT, rnd() * .28);
    C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aAngle', new THREE.BufferAttribute(A, 1)); g.setAttribute('aR', new THREE.BufferAttribute(R, 1));
  g.setAttribute('aY', new THREE.BufferAttribute(Y, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(P, 1)); g.setAttribute('aColor', new THREE.BufferAttribute(C, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: 900 }, uOpacity: { value: .82 } },
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      attribute float aAngle,aR,aY,aSize,aPhase; attribute vec3 aColor;
      uniform float uTime,uRes; varying vec3 vColor; varying float vTw;
      void main(){
        // counter-rotating rings: inner dust glides faster than outer halo
        float ang=aAngle + uTime*(.30+.42/max(.6,aR*.5));
        float len=aR*(1.0 + .035*sin(aPhase*3.0+uTime*.8));
        vec3 p=vec3(cos(ang)*len, -2.39 + aY + .07*sin(ang*2.0+uTime*.85), sin(ang)*len*.93);
        vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv;
        gl_PointSize=aSize*(uRes/900.0)*(17.0/max(1.0,-mv.z));
        vColor=aColor; vTw=.62+.38*sin(uTime*(.8+aPhase*.4)+aPhase*5.0);
      }`,
    fragmentShader: `
      precision highp float; varying vec3 vColor; varying float vTw; uniform float uOpacity;
      void main(){
        vec2 p=gl_PointCoord*2.0-1.0; float r=length(p); if(r>1.0) discard;
        float halo=pow(max(0.0,1.0-r),2.2), core=exp(-r*r*10.0);
        float a=(halo*.38+core*.9)*vTw*uOpacity;
        gl_FragColor=vec4(vColor*a*1.35,a);
      }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; group.add(pts);
  updaters.push((t, res) => { m.uniforms.uTime.value = t; m.uniforms.uRes.value = res; });

  // ground-hugging aurora mist (soft additive sprites)
  const glow = makeGlowTexture(256);
  const mists = [];
  const mkMist = (x, y, z, sx, sy, color, op) => {
    const mm = new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
    const s = new THREE.Sprite(mm); s.position.set(x, y, z); s.scale.set(sx, sy, 1); s.renderOrder = -2; group.add(s);
    mists.push({ s, mm, base: op, phase: rnd() * TAU, y0: y, kind: 'mist' });
  };
  mkMist(0, BASE_Y + .03, -.9, 7.6, 2.35, 0x21b9a0, .19);
  mkMist(0, BASE_Y + .22, .2, 5.2, 1.55, 0x6ff3d3, .12);
  mkMist(0, BASE_Y - .26, .55, 3.7, .62, 0xbdfff0, .12);
  mkMist(0, -1.25, -5.2, 8.6, 5.2, 0x0d8a7a, .065);
  updaters.push((t) => { for (const f of mists) { f.mm.opacity = f.base * (.84 + .16 * Math.sin(t * .55 + f.phase)); f.s.position.y = f.y0 + .035 * Math.sin(t * .42 + f.phase); } });
  return group;
}

/* ------------------------------ one-time upgrade -------------------------- */
function applyUpgrade() {
  if (SG.upgraded) return;
  const scene = SG.scene, camera = SG.camera, renderer = SG.renderer;
  if (!scene || !camera || !renderer) return;
  const treeRoot = scene.children.find((c) => c.isGroup && c.children.length >= 20);
  if (!treeRoot) return;
  SG.upgraded = true;
  const updaters = [];
  const rendererInfo = { lastRes: 0 };

  // --- deep-navy atmosphere: replace the original green-black stage ---------
  scene.background = new THREE.Color(0x040b18);
  if (scene.fog) { scene.fog.color.set(0x061322); if ('density' in scene.fog) scene.fog.density = 0.014; }
  renderer.toneMappingExposure = 0.92;

  // --- identify original layers so tree shape can use the new poster fir ----
  let oldDeco = null, oldStar = null;
  const origTreeLayers = [];
  try {
    oldDeco = treeRoot.children.find((c) => c.isGroup && c.children.length === 21) || null;
    let top = 0;
    for (const c of treeRoot.children) {
      if (!c.isMesh || c.children.length) continue;
      const b = new THREE.Box3().setFromObject(c);
      if (!b.isEmpty() && b.max.y > top) { top = b.max.y; oldStar = c; }
    }
    if (!oldStar || top <= 4.85) oldStar = null;
    // The 9 original colourful stardust tree cards (they are also reused by the
    // cloud / wreath / heart shapes, so we never destroy them).
    for (const c of treeRoot.children) {
      if (!c.isMesh || !c.material || c.material.type !== 'MeshBasicMaterial') continue;
      if (c === oldStar) continue;
      const b = new THREE.Box3().setFromObject(c);
      if (b.isEmpty() || b.max.y < 3.2 || b.max.y > 4.6) continue;
      origTreeLayers.push(c);
    }
    // The app updates `.visible` every frame, so a race-free override: old
    // stardust cards are hidden only while the tree shape is selected (cloud /
    // wreath / heart keep their original layers), and old ornament/star objects
    // are always suppressed in favour of our replacement.
    const shapeIsTree = () => {
      const sel = document.querySelector('.shape-dock button.selected');
      return ((sel && sel.dataset && sel.dataset.shape) || 'tree') === 'tree';
    };
    for (const c of origTreeLayers) Object.defineProperty(c, 'visible', { configurable: true, get: () => !shapeIsTree(), set: () => {} });
    if (oldStar) Object.defineProperty(oldStar, 'visible', { configurable: true, get: () => false, set: () => {} });
    if (oldDeco) Object.defineProperty(oldDeco, 'visible', { configurable: true, get: () => false, set: () => {} });
  } catch (e) { console.warn('[poster] could not identify old layers', e); }

  // --- background aurora (full-screen clip-space shader, always on) ---------
  const aurora = buildAurora(); aurora.name = 'poster-aurora';
  scene.add(aurora);
  updaters.push((t, res, cam) => {
    aurora.material.uniforms.uTime.value = t;
    aurora.material.uniforms.uAspect.value = renderer.domElement.width / Math.max(1, renderer.domElement.height);
  });

  // --- tree-specific world group (visible in tree shape only) ---------------
  const treeGroup = new THREE.Group(); treeGroup.name = 'poster-tree-group';
  scene.add(treeGroup);
  const fir = buildTreeLayer(updaters); treeGroup.add(fir);
  const ribbon = buildRibbon(updaters); treeGroup.add(ribbon);
  const star = buildStar(updaters); treeGroup.add(star);
  const ornaments = buildOrnaments(updaters); treeGroup.add(ornaments);
  const snow = buildSnowflakes(updaters); treeGroup.add(snow);
  const base = buildBaseVortex(updaters); treeGroup.add(base);

  // --- extra coloured key/rim lights for the poster palette -----------------
  const tealLight = new THREE.PointLight(0x2fd9b4, 22, 12, 2.0); tealLight.position.set(0, .2, -3.3); treeGroup.add(tealLight);
  const baseLight = new THREE.PointLight(0x4cecd0, 11, 7, 2.0); baseLight.position.set(0, -2.25, 1.2); treeGroup.add(baseLight);

  // --- post-processing: high-threshold bloom so only HDR gold/star/pixels glow
  const tuneBloom = () => {
    for (const p of SG.passes) {
      if (p && p.constructor && p.constructor.name === 'UnrealBloomPass') {
        p.strength = 0.34; p.radius = 0.50; p.threshold = 1.36;
      }
    }
  };
  tuneBloom(); SG._tuneBloom = tuneBloom;

  // --- shape & checkbox syncing ---------------------------------------------
  const treeShapes = new Set(['tree']);
  const sync = () => {
    const sel = document.querySelector('.shape-dock button.selected');
    const shape = sel && sel.dataset ? sel.dataset.shape : 'tree';
    const isTree = treeShapes.has(shape || 'tree');
    treeGroup.visible = isTree;
    // Narrow portrait screens: pull the whole constellation back so the title,
    // gesture buttons and tree star no longer sit on top of each other.
    const targetZoom = camera.aspect < .78 ? .68 : 1;
    if (Math.abs(camera.zoom - targetZoom) > .005) { camera.zoom = targetZoom; camera.updateProjectionMatrix(); }
    const decoBox = document.querySelector('input[name="decorations"]');
    const crystalBox = document.querySelector('input[name="crystals"]');
    if (decoBox) ornaments.visible = decoBox.checked;
    if (crystalBox) snow.visible = crystalBox.checked;
  };
  sync();
  document.addEventListener('click', () => requestAnimationFrame(sync), true);
  document.addEventListener('change', sync, true);
  const dock = document.querySelector('.shape-dock');
  if (dock && window.MutationObserver) new MutationObserver(sync).observe(dock, { subtree: true, attributes: true, attributeFilter: ['class'] });

  // --- animation loop (shader time, star pulse, object sway) ------------------
  const t0 = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const t = (now - t0) / 1000;
    try {
      sync();
      const res = renderer.domElement.height / 900; // scales with DPR / viewport height
      for (const u of updaters) u(t, res, camera);
      aurora.material.uniforms.uStrength.value = .095 + .008 * Math.sin(t * .27);
      SG._tuneBloom();
    } catch (e) { if (!SG._loopErr) { SG._loopErr = String(e); console.warn('[poster] anim', e); } }
  }
  requestAnimationFrame(animate);

  // --- photo showcase: performance + iOS-style transitions ------------------
  // Seven tiny gold ShapeGeometry sparkles are made visible only when a photo
  // opens. Their first draw compiles a new MeshBasicMaterial shader (~0.9s
  // stall in our software-WebGL profile), so keep them hidden and provide the
  // glints as cheap DOM/CSS elements inside the photo frame instead.
  let photoSparklesHidden = 0;
  const photoSparkleSeen = new WeakSet();
  const hidePhotoSparkles = () => {
    let n = 0;
    try {
      scene.traverse((o) => {
        if (!o.isMesh || o.visible || !o.geometry || o.geometry.type !== 'ShapeGeometry' || o.scale.x > .5) return;
        const m = o.material;
        if (!m || !m.isMeshBasicMaterial || !m.transparent || m.depthWrite !== false) return;
        if (photoSparkleSeen.has(o)) { n++; return; }
        photoSparkleSeen.add(o);
        try { Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set: () => {} }); n++; } catch (e) {}
      });
    } catch (e) {}
    if (n > photoSparklesHidden) photoSparklesHidden = n;
    return n;
  };
  hidePhotoSparkles();
  let sparklePolls = 0;
  const sparkleTimer = setInterval(() => {
    const n = hidePhotoSparkles();
    if (n >= 7 || ++sparklePolls >= 24) clearInterval(sparkleTimer);
  }, 300);
  try { if (!document.getElementById('photo-cluster')) SG.photoTray = initPhotoTray(); } catch (e) { SG._trayErr = String(e && e.stack || e); console.warn('[poster] photo tray', e); }
  try { initPhotoCinema(); } catch (e) { console.warn('[poster] photo cinema', e); }

  window.__POSTER = { scene, camera, renderer, aurora, treeGroup, fir, ribbon, star, ornaments, snow, base, tuneBloom, get shape() { return document.querySelector('.shape-dock button.selected')?.dataset.shape || 'tree'; }, get photoSparklesHidden() { return photoSparklesHidden; } };
  document.documentElement.dataset.posterUpgrade = 'ready';
}

/* ---------------------------- photo album tab ----------------------------- */
// Collapsible "peek-a-boo" photo tray: a compact glass pill sits where the
// upload button / thumbnail circles were. Tapping springs the tray open;
// choosing a photo, clicking elsewhere, Esc, upload completion, fullscreen or
// opening the photo dialog tucks it away again so the tree stays unobstructed.
function initPhotoTray() {
  const intro = document.querySelector('.intro');
  if (!intro) return null;
  if (document.getElementById('photo-cluster')) {
    return { open() {}, close() {}, toggle() {}, isOpen: () => document.getElementById('photo-cluster').classList.contains('open') };
  }
  const upload = intro.querySelector(':scope > .upload-button');
  const input = intro.querySelector(':scope > #photos');
  const status = intro.querySelector(':scope > #photo-status');
  const shortcuts = intro.querySelector(':scope > #photo-shortcuts');
  if (!upload || !shortcuts) return null;

  const cluster = document.createElement('div');
  cluster.id = 'photo-cluster';
  cluster.className = 'photo-cluster';

  const tab = document.createElement('button');
  tab.id = 'photo-tab';
  tab.type = 'button';
  tab.setAttribute('aria-expanded', 'false');
  tab.setAttribute('aria-controls', 'photo-tray');
  tab.innerHTML =
    '<span class="photo-tab-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="4.2"/><circle cx="9" cy="10" r="1.5" fill="currentColor" stroke="none"/><path d="M4.8 17.4l4.9-4.3 3.2 2.8 2.7-2.2 3.8 3.5"/></svg></span>' +
    '<span class="photo-tab-label">回忆相册</span>' +
    '<span id="photo-count" class="photo-tab-count" hidden>0</span>' +
    '<span class="photo-tab-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.8 6l4.2 4.2L12.2 6"/></svg></span>';

  const tray = document.createElement('div');
  tray.id = 'photo-tray';
  tray.className = 'photo-tray';
  tray.setAttribute('aria-hidden', 'true');
  const inner = document.createElement('div');
  inner.className = 'photo-tray-inner';
  tray.appendChild(inner);
  const body = document.createElement('div');
  body.className = 'photo-tray-body';
  inner.appendChild(body);

  upload.parentNode.insertBefore(cluster, upload);
  for (const node of [upload, input, status, shortcuts]) if (node) body.appendChild(node);
  cluster.append(tab, tray);

  const countEl = tab.querySelector('#photo-count');
  const labelEl = tab.querySelector('.photo-tab-label');
  let open = false;
  let hideTimer = 0;
  let lastCount = -1;
  const narrow = () => window.innerWidth <= 760;

  function updateCount() {
    const n = shortcuts.children.length;
    countEl.textContent = String(n);
    countEl.hidden = n === 0;
    if (lastCount >= 0 && n !== lastCount && n > 0) {
      try {
        countEl.animate([
          { transform: 'scale(.55)', opacity: .35 },
          { transform: 'scale(1.16)', opacity: 1, offset: .65 },
          { transform: 'scale(1)', opacity: 1 },
        ], { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1.2)' });
      } catch (e) {}
    }
    lastCount = n;
    tab.setAttribute('aria-label', '回忆相册，共 ' + n + ' 张，' + (open ? '点击收起' : '点击展开'));
  }
  function setOpen(next, focusTab) {
    clearTimeout(hideTimer);
    open = !!next;
    cluster.classList.toggle('open', open);
    cluster.dataset.state = open ? 'open' : 'closed';
    tab.setAttribute('aria-expanded', String(open));
    tray.setAttribute('aria-hidden', String(!open));
    try { tray.inert = !open; } catch (e) {}
    labelEl.textContent = open ? (narrow() ? '收起' : '收起相册') : (narrow() ? '相册' : '回忆相册');
    updateCount();
    if (!open && focusTab) { try { tab.focus({ preventScroll: true }); } catch (e) {} }
  }
  const close = (focusTab) => { if (open) setOpen(false, focusTab); };
  tab.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
  // Choosing a thumbnail collapses immediately; the photo dialog takes over.
  shortcuts.addEventListener('click', (e) => { if (e.target && e.target.closest('button')) hideTimer = setTimeout(() => close(), 80); }, true);
  // After an upload the status message stays readable briefly, then tucks in.
  if (input) input.addEventListener('change', () => { hideTimer = setTimeout(() => close(), 1000); });
  // Tapping anywhere outside the pill/tray puts the album away.
  document.addEventListener('pointerdown', (e) => {
    if (open && e.target && !cluster.contains(e.target)) close();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!open || e.key !== 'Escape') return;
    const dialog = document.getElementById('photo-dialog');
    if (dialog && dialog.open) return;
    close(true);
    e.stopPropagation();
  }, true);
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement && open) close(); });
  window.addEventListener('resize', () => {
    if (!open) labelEl.textContent = narrow() ? '相册' : '回忆相册';
    updateCount();
  });
  if (window.MutationObserver) new MutationObserver(updateCount).observe(shortcuts, { childList: true });
  updateCount();
  setOpen(false);
  return {
    open: () => setOpen(true),
    close,
    toggle: () => setOpen(!open),
    isOpen: () => open,
  };
}


/* ----------------------------- photo cinema ------------------------------- */
// The app already ships rich open / close / swap WAAPI transitions; they are
// simply skipped when the OS reports prefers-reduced-motion. The compatibility
// shim at the top of this file opts the showcase into those transitions. This
// layer adds touch swipe, directional image/caption entry, neighbour preload
// and cheap CSS glints that replace the hidden 3D sparkle meshes.
function initPhotoCinema() {
  const dialog = document.getElementById('photo-dialog');
  if (!dialog || dialog.dataset.iosPhotoCinema === '1') return;
  dialog.dataset.iosPhotoCinema = '1';
  const img = document.getElementById('large-photo');
  const frame = dialog.querySelector('.photo-frame');
  const titleEl = document.getElementById('photo-title');
  const idxEl = document.getElementById('photo-index');
  const nextBtn = document.getElementById('next-photo');
  const prevBtn = document.getElementById('previous-photo');
  if (img) img.decoding = 'async';
  const EASE = 'cubic-bezier(.16,.84,.24,1)';
  let pendingDir = 0;

  // Small CSS glints: visual stand-ins for the 7 hidden WebGL sparkle meshes.
  if (frame && !frame.querySelector('.ios-photo-glint')) {
    [[10, 14, 1], [90, 8, .72], [95, 82, .8], [7, 80, .62], [72, 93, .5], [20, 52, .45]].forEach((g, i) => {
      const s = document.createElement('i');
      s.className = 'ios-photo-glint';
      s.setAttribute('aria-hidden', 'true');
      s.style.left = g[0] + '%';
      s.style.top = g[1] + '%';
      s.style.width = s.style.height = Math.round(10 * g[2]) + 'px';
      s.style.animationDelay = (i * .31) + 's';
      frame.appendChild(s);
    });
  }

  // Direction of travel for the coming swap: next enters from the right.
  [[nextBtn, 1], [prevBtn, -1]].forEach(([b, d]) => {
    if (b) b.addEventListener('click', () => { pendingDir = d; }, true);
  });
  document.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.key === 'ArrowRight') pendingDir = 1;
    else if (e.key === 'ArrowLeft') pendingDir = -1;
  }, true);

  // iOS-style one-finger swipe to move between photos.
  let tsx = 0, tsy = 0, tst = 0;
  dialog.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    tsx = e.touches[0].clientX; tsy = e.touches[0].clientY; tst = performance.now();
  }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (!e.changedTouches || !e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - tsx, dy = t.clientY - tsy;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6 && performance.now() - tst < 650) {
      pendingDir = dx < 0 ? 1 : -1;
      const b = pendingDir === 1 ? nextBtn : prevBtn;
      if (b) b.click();
    }
  }, { passive: true });

  function neighbourSources() {
    const src = (img && (img.currentSrc || img.src)) || '';
    const arr = [...document.querySelectorAll('#photo-shortcuts img')].map((i) => i.currentSrc || i.src).filter(Boolean);
    const i = arr.findIndex((s) => s === src);
    if (i < 0 || arr.length < 2) return [];
    return [arr[(i + 1) % arr.length], arr[(i - 1 + arr.length) % arr.length]];
  }
  function preloadNeighbours() {
    try {
      neighbourSources().forEach((src) => {
        const im = new Image();
        im.decoding = 'async';
        im.src = src;
        if (im.decode) im.decode().catch(() => {});
      });
    } catch (e) {}
  }
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('#photo-shortcuts button')) setTimeout(preloadNeighbours, 220);
  }, true);

  let lastSrc = img ? (img.src || '') : '';
  let openAt = 0;
  let dialogWasOpen = dialog.open;
  if (window.MutationObserver) {
    new MutationObserver(() => {
      if (dialog.open === dialogWasOpen) return;
      dialogWasOpen = dialog.open;
      if (dialog.open) {
        openAt = performance.now();
        pendingDir = 0;
        try { if (SG.photoTray) SG.photoTray.close(); } catch (e) {}
        setTimeout(preloadNeighbours, 250);
      } else if (img) {
        lastSrc = img.src || '';
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
  if (img) {
    new MutationObserver(() => {
      const src = img.src || '';
      if (src === lastSrc) return;
      lastSrc = src;
      // Let the app's own open animation own the first image reveal; only add
      // directional entry for later swaps (next / prev / gesture / keyboard).
      if (!dialog.open || performance.now() - openAt < 750) return;
      const dir = pendingDir;
      pendingDir = 0;
      try {
        img.animate([
          { opacity: .25, transform: `translateX(${dir * 26}px) scale(.975)` },
          { opacity: 1, transform: 'translateX(0) scale(1)' },
        ], { duration: 420, easing: EASE });
        if (titleEl) titleEl.animate([
          { opacity: 0, transform: `translateY(${dir ? 6 : 8}px)` },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 300, easing: EASE });
        if (idxEl) idxEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      } catch (e) {}
      setTimeout(preloadNeighbours, 120);
    }).observe(img, { attributes: true, attributeFilter: ['src'] });
  }
}

// Start the upgrade as soon as the app has built its scene, composer and bloom.
// Append ?poster=off to fall back to the untouched original look for debugging.
if (new URLSearchParams(location.search).get('poster') === 'off') {
  document.documentElement.dataset.posterUpgrade = 'off';
  window.__POSTER = null;
} else {
  const bootTimer = setInterval(() => {
    try {
      if (SG.scene && SG.camera && SG.renderer && SG.passes.length >= 2) {
        const treeRoot = SG.scene.children.find((c) => c.isGroup && c.children.length >= 20);
        if (treeRoot) { clearInterval(bootTimer); applyUpgrade(); }
      }
    } catch (e) { console.warn('[poster] boot', e); }
  }, 120);
  setTimeout(() => clearInterval(bootTimer), 30000);
}
