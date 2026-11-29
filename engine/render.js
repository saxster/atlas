// Engine: paper shading + ink edges from a normal/depth pass, multi-voice art-direction mediums
// ('paper-ink', 'ciechanow', 'pencil-wash', 'moebius', 'risograph'), assemblies that can be hovered,
// lit and pulled apart, and a camera placed by target/azimuth/elevation/distance.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TONE, ATLAS_INKS, applyTheme, isSharedMaterial } from './parts.js';
import { stepSpring } from './motion.js';
import { PRINT_MEDIUM_GLSL } from './shader_chunks.js';

export const MEDIUMS = ['paper-ink', 'ciechanow', 'pencil-wash', 'moebius', 'risograph'];
const MEDIUM_ID = Object.fromEntries(MEDIUMS.map((m, i) => [m, i]));

export const QUIRKS = ['bland', 'atelier', 'slightly-quirky', 'playful', 'wild'];
export const DEFAULT_QUIRK = 'slightly-quirky';
export const QUIRK_PRESETS = {
  bland: {
    id: 'bland',
    label: 'Bland',
    level: 0.0,
    medium: 'paper-ink',
    wobble: 0.0,
    boilRate: 0.0,
    springZeta: 1.0,
    squashAmp: 0.0,
    voice: 'textbook-pure',
    summary: 'Austere, clinical reference plate: zero edge wobble, zero grain, overdamped transitions.',
  },
  atelier: {
    id: 'atelier',
    label: 'Atelier',
    level: 0.25,
    medium: 'ciechanow',
    wobble: 0.25,
    boilRate: 0.0,
    springZeta: 0.65,
    squashAmp: 0.15,
    voice: 'ciechanowski-mechanism',
    summary: 'Crisp editorial mechanism & visual-proof plate with subtle ink pressure.',
  },
  'slightly-quirky': {
    id: 'slightly-quirky',
    label: 'Slightly Quirky',
    level: 0.5,
    medium: 'pencil-wash',
    wobble: 1.0,
    boilRate: 6.0,
    springZeta: 0.35,
    squashAmp: 0.45,
    voice: 'bugged-sketchbook',
    summary: 'Default Curious Atelier sketchbook: warm pencil-wash watercolour, gentle graphite wobble, lively springs, and tactile probes.',
  },
  playful: {
    id: 'playful',
    label: 'Playful',
    level: 0.75,
    medium: 'risograph',
    wobble: 1.35,
    boilRate: 8.0,
    springZeta: 0.24,
    squashAmp: 0.75,
    voice: 'ncase-playable-toy',
    summary: 'Bouncy tabletop toybox: CMYK Risograph halftones, expressive squash-and-stretch, and stop-motion boil.',
  },
  wild: {
    id: 'wild',
    label: 'Wild & Whacky',
    level: 1.0,
    medium: 'moebius',
    wobble: 1.85,
    boilRate: 12.0,
    springZeta: 0.15,
    squashAmp: 1.15,
    voice: 'whacky-lab',
    summary: 'Over-the-top Mad Atelier maximalism: animated stop-motion line boil, comic cross-hatching + Risograph pop dots, rubber-hose springs, and full soundscape.',
  },
};

const QUIRK_ALIASES = {
  calm: 'bland',
  clinical: 'bland',
  plain: 'bland',
  'textbook-pure': 'bland',
  creative: 'atelier',
  editorial: 'atelier',
  quirky: 'slightly-quirky',
  default: 'slightly-quirky',
  sketchbook: 'slightly-quirky',
  toy: 'playful',
  toybox: 'playful',
  whacky: 'wild',
  wacky: 'wild',
  'over-the-top': 'wild',
  overthetop: 'wild',
  mad: 'wild',
  'whacky-lab': 'wild',
};

export function resolveQuirk(input = DEFAULT_QUIRK) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    const lvl = Math.max(0, Math.min(1, input));
    const id = lvl <= 0.12 ? 'bland'
      : lvl <= 0.37 ? 'atelier'
      : lvl <= 0.62 ? 'slightly-quirky'
      : lvl <= 0.87 ? 'playful' : 'wild';
    return { ...QUIRK_PRESETS[id], level: lvl };
  }
  const key = String(input || DEFAULT_QUIRK).trim().toLowerCase();
  const canonical = QUIRK_PRESETS[key] ? key : (QUIRK_ALIASES[key] || DEFAULT_QUIRK);
  return { ...QUIRK_PRESETS[canonical] };
}

const toKeySet = keys => {
  if (!keys) return new Set();
  if (keys instanceof Set) return keys;
  if (Array.isArray(keys)) return new Set(keys.filter(Boolean));
  return new Set(String(keys).split(',').map(s => s.trim()).filter(Boolean));
};

// Pure normal-pass tone classifier: excludes ghosted shells (_isolatedDim / high _xray / noEdge) so interior lit
// parts keep crisp ink outlines, and shifts paper-washed assemblies (_isolatedWash) into the +2.0 alpha band while
// preserving exact sub-bucket idOff seam offsets.
export function normalPassTone(o) {
  if (!o || o.userData?.noEdge || o.userData?._isolatedDim === 1 || (o.userData?._xray || 0) > 0.45) return null;
  const base = (o.userData?.tone ?? TONE.mid) + (o.userData?.idOff ?? 0);
  return o.userData?._isolatedWash === 1 ? 2.0 + base : base;
}

// Assembly controller: manages named 3D subsystems (ASM), lit/hover tones (single or multi-target),
// section clipping planes (setCutaway), translucent housing ghosting (setXray), subsystem isolation (setIsolate),
// and spring-damped exploded views. Pure Three.js scene-graph logic (no WebGL context required).
export function createAssemblyController(ASM = {}) {
  let isolatedSet = new Set();
  const meshesOf = g => { const out = []; g.traverse(o => { if (o.isMesh && o.userData.part !== undefined) out.push(o); }); return out; };
  function asm(key, parent, meta) {
    const g = new THREE.Group();
    g.userData = { asm: key, ...meta, explode: 0, target: 0, vel: 0 };
    ASM[key] = g; if (parent) parent.add(g);
    return g;
  }
  const ensureOwnMat = m => {
    if (!m.userData._ownMat && m.material?.clone) {
      m.userData._baseMat = m.material;
      m.material = m.material.clone();
      m.userData._ownMat = true;
    }
    return m.material;
  };
  const syncMeshAppearance = m => {
    const on = !!m.userData.lit;
    const dim = !!m.userData._isolatedDim;
    const wash = !!m.userData._isolatedWash;
    const xr = m.userData._xray || 0;
    m.userData.tone = on ? TONE.lit : (dim || wash || xr > 0.05) ? TONE.faint : m.userData.baseTone;
    if (dim || xr > 0 || m.userData._ownMat) {
      const mat = ensureOwnMat(m);
      const op = dim ? 0.14 : (1 - 0.78 * xr);
      mat.transparent = op < 0.995;
      mat.depthWrite = op >= 0.5 && !dim;
      if (mat.uniforms?.uOpacity) mat.uniforms.uOpacity.value = op;
      else mat.opacity = op;
    }
  };
  function setLit(keyOrKeys, partName) {
    const litSet = toKeySet(keyOrKeys);
    for (const [k, g] of Object.entries(ASM)) for (const m of meshesOf(g)) {
      m.userData.lit = litSet.has(k) && (!partName || m.userData.part === partName) ? 1 : 0;
      syncMeshAppearance(m);
    }
  }
  const toPlane = p => p?.isPlane ? p : Array.isArray(p) ? new THREE.Plane(new THREE.Vector3(p[0], p[1], p[2]).normalize(), p[3] ?? 0) : null;
  function setCutaway(planes, asmKeys = null, opts = {}) {
    const list = (Array.isArray(planes) && typeof planes[0] !== 'number' ? planes : planes ? [planes] : []).map(toPlane).filter(Boolean);
    const groups = asmKeys ? asmKeys.map(k => ASM[k]).filter(Boolean) : Object.values(ASM);
    for (const g of groups) {
      if (!asmKeys && g.userData.noCut) continue;
      for (const m of meshesOf(g)) {
        if (m.userData.noCut) continue;
        const mat = ensureOwnMat(m);
        if (m.userData._origSide === undefined) m.userData._origSide = mat.side;
        const isTrans = !!mat.transparent;
        mat.clipping = list.length > 0;
        mat.clippingPlanes = list.length ? list : null;
        mat.side = list.length && !isTrans ? THREE.DoubleSide : m.userData._origSide;
        if (mat.uniforms?.uHasPoche) {
          const usePoche = list.length > 0 && !isTrans && (m.userData.poche ?? !!opts.poche);
          mat.uniforms.uHasPoche.value = usePoche ? 1 : 0;
        }
        mat.needsUpdate = true;
      }
      g.traverse(o => {
        if (!(o.isLine || o.isLineSegments)) return;
        for (let p = o; p && p !== g; p = p.parent) if (p.userData?.noCut) return;
        const mat = ensureOwnMat(o);
        mat.clipping = list.length > 0;
        mat.clippingPlanes = list.length ? list : null;
        mat.needsUpdate = true;
      });
    }
  }
  function setXray(amount = 0, asmKeys = null) {
    const k = Math.max(0, Math.min(1, amount));
    const defaultKeys = Object.entries(ASM).filter(([, g]) => g.userData.xray || g.userData.housing).map(([key]) => key);
    const keys = asmKeys || (defaultKeys.length ? defaultKeys : Object.keys(ASM).slice(0, 1));
    for (const key of keys) {
      const g = ASM[key]; if (!g) continue;
      for (const m of meshesOf(g)) {
        m.userData._xray = k;
        syncMeshAppearance(m);
      }
    }
  }
  function setIsolate(keyOrKeys = null, opts = {}) {
    const isSpec = keyOrKeys && typeof keyOrKeys === 'object' && !(keyOrKeys instanceof Set) && !Array.isArray(keyOrKeys);
    const rawKeys = isSpec ? keyOrKeys.keys : keyOrKeys;
    const mode = (isSpec ? keyOrKeys.mode : opts?.mode) === 'wash' ? 'wash' : 'ghost';
    isolatedSet = toKeySet(rawKeys);
    const active = isolatedSet.size > 0;
    for (const [k, g] of Object.entries(ASM)) {
      const off = active && !isolatedSet.has(k) ? 1 : 0;
      for (const m of meshesOf(g)) {
        m.userData._isolatedDim = mode === 'ghost' ? off : 0;
        m.userData._isolatedWash = mode === 'wash' ? off : 0;
        syncMeshAppearance(m);
      }
    }
  }
  function applyEx(o, k) {
    const u = o.userData, p = u._postEx;
    if (!p) { u.home.copy(o.position); u._postEx = o.position.clone(); }
    else { if (o.position.x !== p.x) u.home.x = o.position.x; if (o.position.y !== p.y) u.home.y = o.position.y; if (o.position.z !== p.z) u.home.z = o.position.z; }
    o.position.copy(u.home).addScaledVector(u.ex, k); u._postEx.copy(o.position);
  }
  function resetExplode() {
    for (const g of Object.values(ASM)) g.traverse(o => { if (o !== g && o.userData.home && o.userData.ex?.lengthSq() > 0) applyEx(o, 0); });
  }
  function setExplode(amount = 0, asmKeys = null, immediate = false) {
    const k = Math.max(0, amount);
    const groups = asmKeys ? asmKeys.map(key => ASM[key]).filter(Boolean) : Object.values(ASM);
    for (const g of groups) {
      g.userData.target = k;
      if (immediate) {
        g.userData.explode = k;
        g.userData.vel = 0;
        g.traverse(o => { if (o !== g && o.userData.home && o.userData.ex && o.userData.ex.lengthSq() > 0) applyEx(o, k); });
      }
    }
  }
  function stepExplode(dt) {
    for (const g of Object.values(ASM)) {
      const u = g.userData;
      const s = { x: u.explode, v: u.vel };
      stepSpring(s, u.target, { omega: Math.sqrt(90), zeta: 1 }, dt);
      u.explode = s.x;
      u.vel = s.v;
      const e = Math.max(u.explode, 0);
      g.traverse(o => { if (o !== g && o.userData.home && o.userData.ex && o.userData.ex.lengthSq() > 0) applyEx(o, e); });
    }
  }
  return { ASM, meshesOf, asm, setLit, setCutaway, setXray, setIsolate, resetExplode, setExplode, stepExplode };
}

/**
 * Element-by-element uniform/camera signature diffing helper so idle frames skip redundant GPU draws.
 */
export function createRenderDiff() {
  let prev = null;
  let draws = 0;
  let skips = 0;
  return {
    shouldDraw(sig) {
      if (!Array.isArray(sig) || !prev) return true;
      if (sig.length === prev.length && sig.every((v, i) => v === prev[i])) {
        skips++;
        return false;
      }
      return true;
    },
    markDrawn(sig) {
      prev = Array.isArray(sig) ? sig.slice() : null;
      draws++;
    },
    invalidate() {
      prev = null;
    },
    get draws() { return draws; },
    get skips() { return skips; },
  };
}

/**
 * Pure grow-only shared WebGL blit viewport math (bottom-left WebGL origin -> 2D canvas top-left).
 */
export function computeBlitViewport(glW, glH, devW, devH) {
  const gw = Math.max(0, Math.round(Number(glW) || 0));
  const gh = Math.max(0, Math.round(Number(glH) || 0));
  const dw = Math.max(1, Math.round(Number(devW) || 1));
  const dh = Math.max(1, Math.round(Number(devH) || 1));
  const nextGlW = Math.max(gw, dw);
  const nextGlH = Math.max(gh, dh);
  return {
    nextGlW,
    nextGlH,
    srcX: 0,
    srcY: nextGlH - dh,
    width: dw,
    height: dh,
  };
}

/**
 * Shared grow-only offscreen WebGL canvas -> 2D canvas blit pool with async-compile pixel verification.
 */
export function createSharedBlitPool({ maxDpr = 2 } = {}) {
  let sharedGlCanvas = null;
  const ctxMap = new WeakMap();
  const ensureGlCanvas = (glCanvas = null) => {
    if (glCanvas) return glCanvas;
    if (!sharedGlCanvas && typeof document !== 'undefined') {
      sharedGlCanvas = document.createElement('canvas');
    }
    return sharedGlCanvas;
  };
  const get2d = targetCanvas => {
    if (!targetCanvas || typeof targetCanvas.getContext !== 'function') return null;
    let ctx = ctxMap.get(targetCanvas);
    if (!ctx) {
      ctx = targetCanvas.getContext('2d');
      if (ctx) ctxMap.set(targetCanvas, ctx);
    }
    return ctx;
  };
  return {
    maxDpr,
    ensureSize(glCanvas, devW, devH) {
      const src = ensureGlCanvas(glCanvas);
      if (!src) return computeBlitViewport(0, 0, devW, devH);
      const vp = computeBlitViewport(src.width, src.height, devW, devH);
      if (src.width !== vp.nextGlW) src.width = vp.nextGlW;
      if (src.height !== vp.nextGlH) src.height = vp.nextGlH;
      return vp;
    },
    blit(glCanvas, targetCanvas, devW, devH) {
      const src = ensureGlCanvas(glCanvas);
      const ctx = get2d(targetCanvas);
      if (!src || !ctx) return false;
      const vp = computeBlitViewport(src.width, src.height, devW, devH);
      if (targetCanvas.width !== vp.width) targetCanvas.width = vp.width;
      if (targetCanvas.height !== vp.height) targetCanvas.height = vp.height;
      ctx.clearRect(0, 0, vp.width, vp.height);
      ctx.drawImage(src, vp.srcX, vp.srcY, vp.width, vp.height, 0, 0, vp.width, vp.height);
      return true;
    },
    verifyPixelOpaque(targetCanvas, x = 0, y = 0) {
      const ctx = get2d(targetCanvas);
      if (!ctx || targetCanvas.width <= 0 || targetCanvas.height <= 0) return false;
      const px = Math.max(0, Math.min(targetCanvas.width - 1, Math.round(x)));
      const py = Math.max(0, Math.min(targetCanvas.height - 1, Math.round(y)));
      try {
        return ctx.getImageData(px, py, 1, 1).data[3] > 0;
      } catch {
        return false;
      }
    },
    dispose() {
      sharedGlCanvas = null;
    },
  };
}

// theme: a host book's colours ({ sheet, ink, red?, blue?, … }, see parts.js applyTheme); without one, the atlas's paper
// quirk: design expressiveness preset ('bland' [0.0] -> 'atelier' [0.25] -> 'slightly-quirky' [0.5, default] -> 'playful' [0.75] -> 'wild' [1.0])
export function createEngine(canvas, { fov = 18, near = 0.1, far = 400, bg = '#fbfbfa', transparent = false, theme = null, medium = null, quirk = DEFAULT_QUIRK, retainContext = false, onContextLost = null, onContextRestored = null } = {}) {
  const th = applyTheme(theme);
  let curQuirk = resolveQuirk(quirk);
  const isTransparent = Boolean(transparent || bg === 'transparent');
  const sheetHex = th ? th.sheet : (bg === 'transparent' ? '#fbfbfa' : bg);
  const clearColor = new THREE.Color(sheetHex).convertSRGBToLinear();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: isTransparent, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.resetState();
  renderer.setClearColor(clearColor, isTransparent ? 0 : 1);
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  const { ASM, meshesOf, asm, setLit, setCutaway, setXray, setIsolate, resetExplode, setExplode, stepExplode } = createAssemblyController({});

  // ---------- normal pass: view normal in rgb (+ Moebius specular island), tone + sub-bucket part ID in alpha ----------
  const nmats = new Map();
  const specIslandU = { value: 0 };
  const normalMat = (tonePlusId, clipPlanes = null) => {
    const clipCount = clipPlanes?.length || 0;
    const key = `${tonePlusId.toFixed(4)}:${clipCount}`;
    let mat = nmats.get(key);
    if (!mat) {
      mat = new THREE.ShaderMaterial({
        clipping: clipCount > 0,
        clippingPlanes: clipCount ? clipPlanes : null,
        side: clipCount > 0 ? THREE.DoubleSide : THREE.FrontSide,
        uniforms: { uTone: { value: tonePlusId }, uSpecIsland: specIslandU },
        vertexShader: `
          #include <clipping_planes_pars_vertex>
          varying vec3 vN; void main(){
          vec3 n = normal;
          #ifdef USE_INSTANCING
            n = mat3(instanceMatrix) * n;
          #endif
          vN = normalize(normalMatrix * n);
          #include <begin_vertex>
          #include <project_vertex>
          #include <clipping_planes_vertex>
        }`,
        fragmentShader: `
          #include <clipping_planes_pars_fragment>
          uniform float uTone; uniform float uSpecIsland; varying vec3 vN;
          void main(){
            #include <clipping_planes_fragment>
            vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
            vec3 outN = n * 0.5 + 0.5;
            if (uSpecIsland > 0.5 && uTone > 0.3) {
              vec3 lDir = normalize(vec3(0.52, 0.72, 0.45));
              vec3 hVec = normalize(lDir + vec3(0.0, 0.0, 1.0));
              float spec = pow(max(0.0, dot(n, hVec)), 420.0);
              if (spec >= 0.25) outN = vec3(1.0);
            }
            gl_FragColor = vec4(outN, uTone);
          }`,
      });
      nmats.set(key, mat);
    }
    mat.clippingPlanes = clipCount ? clipPlanes : null;
    return mat;
  };
  // NearestFilter is critical so dpr=2 fractional pixel offsets never bilinearly average n.a across silhouettes!
  const normalRT = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const colorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, colorRT);
  composer.addPass(new RenderPass(scene, camera));
  const edges = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, tNormal: { value: null }, tDepth: { value: null },
      uRes: { value: new THREE.Vector2() }, uPx: { value: 1 }, cameraNear: { value: near }, cameraFar: { value: far },
      uInk: { value: (th ? th.inks : ATLAS_INKS).map(c => new THREE.Color(c)) },
      uPaper: { value: new THREE.Color(sheetHex) },
      uTransparent: { value: isTransparent ? 1 : 0 },
      uMedium: { value: 0 }, uBoil: { value: 0 }, uQuirk: { value: curQuirk.level },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      #include <packing>
      uniform sampler2D tDiffuse, tNormal, tDepth;
      uniform vec2 uRes; uniform float uPx, cameraNear, cameraFar, uMedium, uBoil, uQuirk, uTransparent;
      uniform vec3 uInk[5]; uniform vec3 uPaper;
      varying vec2 vUv;

      ${PRINT_MEDIUM_GLSL}

      vec3 linToSrgb(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }
      float washBoundary(vec2 uv) {
        vec2 stepUv = (2.2 * uPx) / max(uRes, vec2(1.0));
        float a0 = texture2D(tNormal, uv).a > 0.02 ? 1.0 : 0.0;
        float diff = 0.0;
        diff += abs(a0 - (texture2D(tNormal, uv + vec2(stepUv.x, 0.0)).a > 0.02 ? 1.0 : 0.0));
        diff += abs(a0 - (texture2D(tNormal, uv - vec2(stepUv.x, 0.0)).a > 0.02 ? 1.0 : 0.0));
        diff += abs(a0 - (texture2D(tNormal, uv + vec2(0.0, stepUv.y)).a > 0.02 ? 1.0 : 0.0));
        diff += abs(a0 - (texture2D(tNormal, uv - vec2(0.0, stepUv.y)).a > 0.02 ? 1.0 : 0.0));
        return clamp(diff * 0.5, 0.0, 1.0);
      }

      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 x) {
        vec2 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      vec2 wob(vec2 fp, float seed, float amp) {
        vec2 q = fp / max(1.0, uPx * 58.0) + seed * 13.7;
        return (vec2(vnoise(q), vnoise(q + 5.2)) - 0.5) * 2.0 * amp * uPx / uRes;
      }
      float vz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar); }
      float rawTone(float a){ return a > 1.5 ? a - 2.0 : a; }
      vec3 ink(float tone){ float rt = rawTone(tone); int i = int(clamp(floor(rt * 5. - 0.5), 0., 4.)); return tone > 1.5 ? mix(uInk[0], uPaper, 0.35) : uInk[i]; }
      vec3 applyWash(vec3 c, float a){
        if (a <= 1.5) return c;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        return mix(mix(c, vec3(lum), 0.72), uPaper, 0.76);
      }
      vec4 composeOut(vec3 surf, vec3 inkCol, float edgeAmt, bool isFg){
        float ea = clamp(edgeAmt, 0.0, 1.0);
        if (uTransparent > 0.5 && !isFg) return vec4(inkCol * ea, ea);
        return vec4(mix(surf, inkCol, ea), 1.0);
      }

      vec2 edgeSample(vec2 uv, float pxScale) {
        vec4 n0 = texture2D(tNormal, uv); float z0 = vz(uv);
        float e = 0.; float tone = 0.;
        for (int k = 0; k < 2; k++) {
          vec2 o = (k == 0 ? vec2(uPx * pxScale, 0.) : vec2(0., uPx * pxScale)) / uRes;
          vec4 n1 = texture2D(tNormal, uv + o); float z1 = vz(uv + o);
          bool a0 = n0.a > 0.02, a1 = n1.a > 0.02;
          float ek = 0.;
          if (a0 != a1) ek = 1.;
          else if (a0) {
            float crease = smoothstep(0.12, 0.3, 1. - dot(n0.rgb * 2. - 1., n1.rgb * 2. - 1.));
            float gap = smoothstep(0.004, 0.012, abs(z0 - z1) / max(0.001, min(z0, z1)));
            float id0 = fract(rawTone(n0.a) * 5.0 - 0.5), id1 = fract(rawTone(n1.a) * 5.0 - 0.5);
            float seam = smoothstep(0.015, 0.035, abs(id0 - id1)) * 0.86;
            ek = max(max(crease, gap), seam);
          }
          if (ek > e) { e = ek; tone = (a0 && (z0 <= z1 || !a1)) ? n0.a : n1.a; }
        }
        return vec2(e, tone);
      }

      mat2 rot2(float deg) { float a = radians(deg), s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
      vec4 rgb2cmyk(vec3 rgb) {
        float k = min(1.0 - rgb.r, min(1.0 - rgb.g, 1.0 - rgb.b));
        float invK = 1.0 - k;
        vec3 cmy = invK > 1e-4 ? (1.0 - rgb - k) / invK : vec3(0.0);
        return clamp(vec4(cmy, k), 0.0, 1.0);
      }
      float risoDot(vec2 uv, float deg, float cov, float cellPx) {
        vec2 gUv = rot2(deg) * (uv * uRes) / cellPx;
        vec2 d2 = fract(gUv) - 0.5;
        float d = length(d2);
        float r = 0.56 * sqrt(clamp(cov, 0.0, 1.0));
        float aa = max(0.06, fwidth(d));
        return 1.0 - smoothstep(r - aa, r + aa, d);
      }
      vec2 cellCenterUV(vec2 uv, float deg, float cellPx) {
        vec2 cc = floor(rot2(deg) * (uv * uRes) / cellPx) + 0.5;
        return clamp((rot2(-deg) * cc * cellPx) / uRes, vec2(0.001), vec2(0.999));
      }

      void main(){
        vec2 fp = vUv * uRes;
        vec4 nCenter = texture2D(tNormal, vUv);
        bool fg = nCenter.a > 0.02;
        bool washed = nCenter.a > 1.5;
        float qScale = clamp(uQuirk * 2.0, 0.0, 2.0);
        bool allowTooth = uQuirk > 0.12 && (fg || uTransparent < 0.5);

        if (uQuirk > 0.88) {
          // Quirk = 1.0 ('wild' / 'whacky' / 'over-the-top'): Mad Atelier maximalism combining
          // animated stop-motion boil, Moebius comic cross-hatching, cosine CMYK Risograph rosettes, and double-inked keylines.
          vec2 wildWob = wob(fp, uBoil + 2.3, 1.85);
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          float tooth = atlasPaperTooth(fp, uPx);
          if (fg && !washed) {
            vec2 washUv = clamp(vUv + vec2(3.1, -2.2) * uPx / uRes + wildWob, vec2(0.001), vec2(0.999));
            col = mix(col, texture2D(tDiffuse, washUv).rgb, 0.52);
            float cell = max(3.4, 4.4 * uPx);
            vec4 cmyk = rgb2cmyk(linToSrgb(col));
            vec2 rC = atlasRisoPlate(fp, uPx, 18.0, max(0.0, cmyk.x - 0.06), cell, vec2(0.45, -0.3), tooth);
            vec2 rM = atlasRisoPlate(fp, uPx, 72.0, max(0.0, cmyk.y - 0.06), cell, vec2(-0.35, 0.4), tooth);
            vec3 inkD = rC.x * vec3(1.15, 0.18, 0.08) + rM.x * vec3(0.08, 1.12, 0.32);
            col = mix(col, atlasBeerLambert(max(col, vec3(0.02)), inkD * 0.42), 0.72);
            vec3 nView = normalize(nCenter.rgb * 2.0 - 1.0);
            float kDiff = max(0.0, dot(nView, normalize(vec3(0.52, 0.72, 0.45))));
            float lum = dot(col, vec3(0.2126, 0.7152, 0.0722)) + 0.48 * kDiff;
            vec2 hp = (vUv + wildWob) * uRes / max(1.0, uPx);
            if (lum <= 0.74 && mod(hp.x + hp.y, 7.0) <= 1.15) col = mix(col, uInk[3], 0.58 * (0.75 + 0.25 * tooth));
            if (lum <= 0.48 && mod(hp.x - hp.y, 7.0) <= 1.15) col = mix(col, uInk[4], 0.72 * (0.75 + 0.25 * tooth));
          } else if (allowTooth && !fg) {
            col = atlasPaperRelief(fp, uPx, col, 0.35, tooth, 0.0);
          }
          vec2 es1 = edgeSample(vUv + wildWob, 1.25);
          vec2 es2 = edgeSample(vUv - wildWob * 0.65, 0.9);
          float e = clamp(max(es1.x, es2.x * 0.7), 0.0, 1.0);
          float tone = es1.x >= es2.x * 0.7 ? es1.y : es2.y;
          gl_FragColor = composeOut(applyWash(col, nCenter.a), ink(tone), e * 0.98, fg);
          return;
        }

        if (uMedium > 1.5 && uMedium < 2.5) {
          // Medium 2: 'pencil-wash' (cold-press paper tooth, graphite-on-tooth edge catch, Beer-Lambert watercolor wash & edge pooling)
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          float tooth = uQuirk > 0.12 ? atlasPaperTooth(fp, uPx) : 0.5;
          float strands = uQuirk > 0.12 ? atlasPaperStrands(fp, uPx) : 0.0;
          if (fg) {
            vec2 washUv = clamp(vUv + vec2(2.4, -1.7) * qScale * uPx / uRes + wob(fp, uBoil + 1.7, 0.8 * qScale), vec2(0.001), vec2(0.999));
            vec3 washCol = mix(col, texture2D(tDiffuse, washUv).rgb, clamp(0.68 * qScale, 0.0, 0.85));
            if (!washed && uQuirk > 0.12) {
              vec3 paperBase = max(uPaper, vec3(0.08));
              vec3 ratio = clamp(washCol / paperBase, vec3(0.03), vec3(1.15));
              vec3 optDensity = max(-log(ratio), vec3(0.0));
              float valley = 1.0 + 0.16 * (0.5 - tooth) * qScale;
              float rim = 1.0 + 0.22 * washBoundary(vUv) * qScale;
              vec3 stockCol = atlasPaperRelief(fp, uPx, paperBase, 0.36 * qScale, tooth, strands);
              vec3 pooled = atlasBeerLambert(stockCol, optDensity * valley * rim);
              col = mix(washCol, pooled, clamp(0.55 * qScale, 0.0, 0.85));
            } else {
              col = washCol;
            }
          } else if (allowTooth) {
            col = atlasPaperRelief(fp, uPx, col, 0.32 * qScale, tooth, strands);
          }
          vec2 es1 = edgeSample(vUv + wob(fp, uBoil, 1.35 * qScale), 1.05);
          vec2 es2 = edgeSample(vUv + wob(fp, uBoil + 3.3, 2.1 * qScale) + vec2(0.65, -0.45) * qScale * uPx / uRes, 0.8);
          float handPress = 0.82 + 0.24 * vnoise(fp / max(1.0, uPx * 36.0) + uBoil);
          float toothCatch = smoothstep(0.14, 0.74, tooth + 0.28);
          float press = mix(1.0, handPress * toothCatch, clamp(qScale, 0.0, 1.0));
          float e = clamp(max(es1.x, es2.x * 0.58 * clamp(qScale, 0.0, 1.0)) * press, 0.0, 1.0);
          float tone = es1.x >= es2.x * 0.58 ? es1.y : es2.y;
          gl_FragColor = composeOut(applyWash(col, nCenter.a), ink(tone), e * 0.92, fg);
          return;
        }

        if (uMedium > 2.5 && uMedium < 3.5) {
          // Medium 3: 'moebius' (Maxime Heckel ligne-claire ink wiggle + 3-tier diffuse-compensated cross-hatching)
          vec2 disp = vec2(hash21(floor(fp)) * sin(fp.y * 0.08), hash21(floor(fp + 9.1)) * cos(fp.x * 0.08)) * (1.15 * max(0.25, qScale) * uPx) / uRes;
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          if (fg) {
            vec3 nView = normalize(nCenter.rgb * 2.0 - 1.0);
            float kDiff = max(0.0, dot(nView, normalize(vec3(0.52, 0.72, 0.45))));
            float lum = dot(col, vec3(0.2126, 0.7152, 0.0722)) + 0.52 * kDiff;
            vec2 hp = (vUv + disp) * uRes / max(1.0, uPx);
            float h = 0.0;
            if (lum <= 0.78 && mod(hp.x + hp.y, 7.5) <= 1.05) h = 0.55;
            if (lum <= 0.56 && mod(hp.x - hp.y, 7.5) <= 1.05) h = 0.72;
            if (lum <= 0.36 && mod(hp.y, 6.5) <= 1.05) h = 0.85;
            col = mix(col, uInk[3], h);
          }
          vec2 es = edgeSample(vUv + disp, 1.15);
          gl_FragColor = composeOut(applyWash(col, nCenter.a), ink(es.y), es.x * 0.96, fg);
          return;
        }

        if (uMedium > 3.5) {
          // Medium 4: 'risograph' (calibrated rotated cosine CMYK halftone rosette + subtractive Beer-Lambert overprint + plate misregistration)
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          float tooth = uQuirk > 0.12 ? atlasPaperTooth(fp, uPx) : 0.5;
          if (fg && !washed) {
            float cell = max(3.2, 4.0 * uPx);
            float reg = uQuirk > 0.12 ? 0.42 * clamp(qScale, 0.0, 1.5) : 0.0;
            float cC = max(0.0, rgb2cmyk(linToSrgb(texture2D(tDiffuse, cellCenterUV(vUv, 15.0, cell)).rgb)).x - 0.06);
            float cM = max(0.0, rgb2cmyk(linToSrgb(texture2D(tDiffuse, cellCenterUV(vUv, 75.0, cell)).rgb)).y - 0.06);
            float cY = max(0.0, rgb2cmyk(linToSrgb(texture2D(tDiffuse, cellCenterUV(vUv, 0.0, cell)).rgb)).z - 0.06);
            float cK = max(0.0, rgb2cmyk(linToSrgb(texture2D(tDiffuse, cellCenterUV(vUv, 45.0, cell)).rgb)).w - 0.14);
            vec2 pC = atlasRisoPlate(fp, uPx, 15.0, cC, cell, vec2(reg, -0.5 * reg), tooth);
            vec2 pM = atlasRisoPlate(fp, uPx, 75.0, cM, cell, vec2(-0.6 * reg, 0.7 * reg), tooth);
            vec2 pY = atlasRisoPlate(fp, uPx, 0.0, cY, cell, vec2(0.5 * reg, 0.5 * reg), tooth);
            vec2 pK = atlasRisoPlate(fp, uPx, 45.0, cK, cell, vec2(-0.3 * reg, -0.3 * reg), tooth);
            vec3 density = pC.x * vec3(1.85, 0.36, 0.18)
                         + pM.x * vec3(0.14, 1.80, 0.78)
                         + pY.x * vec3(0.04, 0.16, 1.95)
                         + pK.x * vec3(1.55, 1.52, 1.44);
            float ridge = 0.08 * (pC.y + pM.y + pY.y + pK.y);
            vec3 stockPaper = uQuirk > 0.12
              ? atlasPaperRelief(fp, uPx, max(uPaper, vec3(0.05)), 0.25, tooth, 0.0)
              : max(uPaper, vec3(0.05));
            vec3 printed = atlasBeerLambert(stockPaper, density + vec3(ridge));
            col = mix(col, printed, 0.62);
          } else if (allowTooth && !fg) {
            col = atlasPaperRelief(fp, uPx, col, 0.24, tooth, 0.0);
          }
          vec2 es = edgeSample(vUv + wob(fp, uBoil, 0.45 * max(0.0, qScale - 0.5)), 1.0);
          gl_FragColor = composeOut(applyWash(col, nCenter.a), ink(es.y), es.x * 0.96, fg);
          return;
        }

        // Medium 0 ('paper-ink') & Medium 1 ('ciechanow' self-hue CAD edges)
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        if (allowTooth && uMedium < 0.5) {
          float tooth = atlasPaperTooth(fp, uPx);
          base = atlasPaperRelief(fp, uPx, base, 0.20 * uQuirk, tooth, 0.0);
        }
        vec2 subWob = uQuirk > 0.12 ? wob(fp, uBoil, 0.45 * uQuirk) : vec2(0.0);
        vec2 es = edgeSample(vUv + subWob, 1.0);
        vec3 edgeCol = ink(es.y);
        if (uMedium > 0.5 && uMedium < 1.5 && es.y <= 1.5) {
          edgeCol = mix(base * 0.48, edgeCol, 0.28);
        }
        gl_FragColor = composeOut(applyWash(base, nCenter.a), edgeCol, es.x * 0.95, fg);
      }`,
  });
  edges.material.extensions = { ...(edges.material.extensions || {}), derivatives: true };
  // ShaderPass clones its uniforms (textures too), so bind the live targets after creating it
  edges.uniforms.tNormal.value = normalRT.texture; edges.uniforms.tDepth.value = normalRT.depthTexture;
  composer.addPass(edges);
  composer.addPass(new OutputPass());

  const MEDIUM_BG = {
    'paper-ink': sheetHex,
    ciechanow: '#f8f8f8',
    'pencil-wash': '#faf7ef',
    moebius: '#f6f4ee',
    risograph: '#f7f2e7',
  };
  let curMedium = MEDIUMS.includes(medium) ? medium : curQuirk.medium;
  let isContextLost = false;
  let renderEpoch = 0;
  const frameDiff = createRenderDiff();
  const invalidate = () => {
    renderEpoch++;
    frameDiff.invalidate();
  };
  function setMedium(nextMedium, { boil = 0 } = {}) {
    const mName = MEDIUMS.includes(nextMedium) ? nextMedium : curQuirk.medium;
    if (curMedium !== mName || edges.uniforms.uBoil.value !== boil) renderEpoch++;
    curMedium = mName;
    if (!th) {
      const mHex = MEDIUM_BG[mName] || sheetHex;
      clearColor.set(mHex).convertSRGBToLinear();
      renderer.setClearColor(clearColor, isTransparent ? 0 : 1);
      edges.uniforms.uPaper.value.set(mHex);
    }
    const id = MEDIUM_ID[mName] ?? 0;
    edges.uniforms.uMedium.value = id;
    edges.uniforms.uBoil.value = boil;
    specIslandU.value = (mName === 'moebius' || curQuirk.level > 0.88) ? 1 : 0;
    const isCiech = mName === 'ciechanow' ? 1 : 0;
    scene.traverse(o => {
      if (!o.isMesh || !o.material?.uniforms) return;
      const u = o.material.uniforms;
      if (u.uHeadlight) u.uHeadlight.value = isCiech;
      if (u.uPocheMode && o.userData?.poche !== 'hatch') u.uPocheMode.value = isCiech;
    });
  }
  function setQuirk(nextQuirk, { syncMedium = true, boil = 0 } = {}) {
    renderEpoch++;
    curQuirk = resolveQuirk(nextQuirk);
    edges.uniforms.uQuirk.value = curQuirk.level;
    if (syncMedium && MEDIUMS.includes(curQuirk.medium)) {
      setMedium(curQuirk.medium, { boil });
    } else {
      specIslandU.value = (curMedium === 'moebius' || curQuirk.level > 0.88) ? 1 : 0;
    }
    return curQuirk;
  }
  setMedium(curMedium);

  let dprCap = 2, size = [1, 1];
  const setDprCap = c => { dprCap = c; resize(...size); };
  function resize(w, h) {
    renderEpoch++;
    const rw = Math.max(1, Math.round(Number(w) || 1));
    const rh = Math.max(1, Math.round(Number(h) || 1));
    size = [rw, rh];
    const dpr = Math.min(devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(dpr); renderer.setSize(rw, rh, false);
    composer.setPixelRatio(dpr); composer.setSize(rw, rh);
    normalRT.setSize(rw * dpr, rh * dpr);
    edges.uniforms.uRes.value.set(rw * dpr, rh * dpr);
    edges.uniforms.uPx.value = Math.max(1, dpr * 0.75);
    camera.aspect = rw / rh; camera.updateProjectionMatrix();
  }

  const handleContextLost = e => {
    e?.preventDefault?.();
    isContextLost = true;
    frameDiff.invalidate();
    onContextLost?.(e);
  };
  const handleContextRestored = e => {
    isContextLost = false;
    invalidate();
    if (size[0] > 0 && size[1] > 0) resize(...size);
    setMedium(curMedium);
    onContextRestored?.(e);
  };
  canvas?.addEventListener?.('webglcontextlost', handleContextLost, false);
  canvas?.addEventListener?.('webglcontextrestored', handleContextRestored, false);

  const swap = [];
  function render(opts = null) {
    if (isContextLost) return false;
    let fullSig = null;
    if (opts?.skipIfClean && Array.isArray(opts.signature)) {
      fullSig = [renderEpoch, ...opts.signature];
      if (!frameDiff.shouldDraw(fullSig)) return false;
    }
    scene.traverse(o => {
      if (o.isMesh && o.material?.uniforms?.uLit && !o.onBeforeRender.__lit) {
        o.onBeforeRender = (r, s, c, g, mat) => { if (mat?.uniforms?.uLit) { mat.uniforms.uLit.value = o.userData.lit || 0; mat.uniformsNeedUpdate = true; } };
        o.onBeforeRender.__lit = true;
      }
      if (curMedium === 'ciechanow' && o.isMesh && o.material?.uniforms?.uHeadlight) {
        o.material.uniforms.uHeadlight.value = 1;
      }
    });
    swap.length = 0;
    scene.traverse(o => {
      if (!o.visible) return;
      if (o.isLine || o.isLineSegments || o.isPoints || o.isSprite || o.userData.noEdge) { swap.push([o, null]); o.visible = false; return; }
      if (o.isMesh) {
        const t = normalPassTone(o);
        if (t === null) { swap.push([o, null]); o.visible = false; return; }
        swap.push([o, o.material]);
        const customN = o.userData?.normalMat;
        if (customN) {
          const clipPlanes = o.material?.clippingPlanes;
          const clipCount = clipPlanes?.length || 0;
          customN.clipping = clipCount > 0;
          customN.clippingPlanes = clipCount ? clipPlanes : null;
          customN.side = clipCount > 0 ? THREE.DoubleSide : (o.material?.side ?? THREE.FrontSide);
          if (customN.uniforms?.uTone) customN.uniforms.uTone.value = t;
          if (customN.uniforms?.uSpecIsland) customN.uniforms.uSpecIsland.value = specIslandU.value;
          o.material = customN;
        } else {
          o.material = normalMat(t, o.material?.clippingPlanes);
        }
      }
    });
    renderer.setRenderTarget(normalRT); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    const activeHex = !th ? (MEDIUM_BG[curMedium] || sheetHex) : sheetHex;
    clearColor.set(activeHex).convertSRGBToLinear();
    renderer.setClearColor(clearColor, isTransparent ? 0 : 1);
    for (const [o, m] of swap) { if (m) o.material = m; else o.visible = true; }
    composer.render();
    if (fullSig) frameDiff.markDrawn(fullSig);
    return true;
  }

  // Parallel off-thread shader warm-up (compileAsync) so the first interactive frame never stalls on integrated GPUs
  async function warm() {
    if (typeof renderer.compileAsync === 'function') {
      try { await renderer.compileAsync(scene, camera); } catch {}
    }
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const PAD = 24, corner = new THREE.Vector3(), bb = new THREE.Box3();
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function pick(x, y, w, h, exclude = []) {
    if (!w || !h || w <= 0 || h <= 0) return null;
    ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const groups = Object.entries(ASM).filter(([k, g]) => !exclude.includes(k) && shown(g) && !g.userData.noPick);
    const targets = groups.flatMap(([, g]) => meshesOf(g).filter(shown));
    for (const hit of ray.intersectObjects(targets, false)) {
      let o = hit.object;
      while (o && !o.userData.asm) o = o.parent;
      if (o) return o.userData.asm;
    }
    let best = null, bestArea = Infinity;
    for (const [k, g] of groups) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const m of meshesOf(g)) {
        if (!shown(m)) continue;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        for (let i = 0; i < 8; i++) {
          corner.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).project(camera);
          if (corner.z > 1) continue;
          const sx = (corner.x * 0.5 + 0.5) * w, sy = (-corner.y * 0.5 + 0.5) * h;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
      }
      if (x0 > x1) continue;
      const area = (x1 - x0) * (y1 - y0);
      if (x >= x0 - PAD && x <= x1 + PAD && y >= y0 - PAD && y <= y1 + PAD && area < bestArea && area < w * h * 0.5) { best = k; bestArea = area; }
    }
    return best;
  }

  function placeCamera({ target, az, el, dist, fov: camFov }) {
    const nextFov = camFov ?? camera.fov;
    const nPlane = Math.max(0.08, dist > 40 ? dist * 0.15 : near);
    const fPlane = Math.max(far, dist * 2.5);
    if (Math.abs(camera.fov - nextFov) > 1e-4 || Math.abs(camera.near - nPlane) > 1e-3 || Math.abs(camera.far - fPlane) > 1e-2) {
      camera.fov = nextFov;
      camera.near = nPlane;
      camera.far = fPlane;
      camera.updateProjectionMatrix();
      edges.uniforms.cameraNear.value = nPlane;
      edges.uniforms.cameraFar.value = fPlane;
    }
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    camera.position.set(target[0] + dist * Math.sin(a) * Math.cos(e), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(a) * Math.cos(e));
    camera.lookAt(...target);
    camera.updateMatrixWorld();
  }
  // a camera distance that frames a sphere of radius r
  const distFor = r => r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect) * 1.15;

  const v = new THREE.Vector3();
  function toScreen(p, w, h) { v.copy(p).project(camera); return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h, v.z < 1]; }

  function dispose() {
    canvas?.removeEventListener?.('webglcontextlost', handleContextLost, false);
    canvas?.removeEventListener?.('webglcontextrestored', handleContextRestored, false);
    const disposedMats = new Set();
    scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.userData?.normalMat && !disposedMats.has(o.userData.normalMat)) {
        disposedMats.add(o.userData.normalMat);
        o.userData.normalMat.dispose();
      }
      if (o.userData?._canvasTex) o.userData._canvasTex.dispose?.();
      if (typeof o.userData?._dispose === 'function') o.userData._dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(x => {
        if (!x || disposedMats.has(x) || isSharedMaterial(x)) return;
        disposedMats.add(x);
        x.map?.dispose?.();
        x.dispose?.();
      });
    });
    for (const m of nmats.values()) m.dispose();
    nmats.clear();
    normalRT.depthTexture?.dispose?.();
    normalRT.dispose(); colorRT.dispose(); composer.dispose?.();
    renderer.setRenderTarget(null); renderer.dispose();
    if (!retainContext && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }

  return {
    THREE, renderer, scene, camera, ASM, asm, resize, setDprCap, render, setLit, setCutaway, setXray, setIsolate,
    resetExplode, setExplode, warm, pick, stepExplode, placeCamera, distFor, toScreen, theme: th,
    invalidate, frameDiff,
    get contextLost() { return isContextLost; },
    setMedium, get medium() { return curMedium; },
    setQuirk, get quirk() { return curQuirk.id; }, get quirkPreset() { return curQuirk; },
    dispose,
  };
}
