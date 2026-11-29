// Headless WebGL2 RGBA8 shader-assertion harness for @saxster/atlas.
// Imports exact GLSL chunks from engine/shader_chunks.js, renders 64x32 unblended RGBA8 targets,
// asserts all 2,048 pixels equal (255,255,255,255), and runs mandatory negative controls (#define ATLAS_NEG_CONTROL 1).
import { pathToFileURL } from 'node:url';
import { launch } from './render.mjs';
import {
  PRINT_MEDIUM_GLSL,
  WIND_GLSL,
  SURFACE_GLSL,
  OPTICS_GLSL,
} from '../engine/shader_chunks.js';

const VERT_300 = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

function buildFrag(chunk, body, negChannel = 'a') {
  return `#version 300 es
precision highp float;
precision highp int;
${chunk}
out vec4 fragColor;
void main() {
${body}
#ifdef ATLAS_NEG_CONTROL
  res.${negChannel} = !res.${negChannel};
#endif
  fragColor = vec4(res);
}
`;
}

export const GPU_SUITES = Object.freeze({
  wind: {
    name: 'wind',
    negChannel: 'a',
    vert: VERT_300,
    frag: buildFrag(
      WIND_GLSL,
      `
  float i = floor(gl_FragCoord.x);
  float j = floor(gl_FragCoord.y);
  vec3 anchor = vec3(0.15, -0.35, 0.28);
  mat3 frame = atlasWindFrame(vec3(0.2, 1.0, -0.15), vec3(1.0, 0.1, 0.4));
  float span = 1.4;
  float t = i * 0.19;
  vec3 gust = atlasWindSample(t, 5.0, 0.72, j * 0.37);
  vec2 pose = vec2(0.18 * span * gust.x, 0.55 * gust.y);
  vec3 p = anchor + frame * vec3(0.18 * sin(i * 0.3), 0.14 * cos(j * 0.4), 0.1 + 1.2 * (j / 31.0));
  vec3 moved = atlasWindDeform(p, anchor, frame, span, pose);

  bool rootFixed = distance(atlasWindDeform(anchor, anchor, frame, span, pose), anchor) < 1e-6;
  bool invOk = distance(atlasWindRestPoint(moved, anchor, frame, span, pose), p) < 2e-5;

  vec3 n0 = normalize(vec3(cos(i * 0.2), sin(j * 0.3), 0.45));
  vec3 nDef = atlasWindDeformNormal(p, n0, anchor, frame, span, pose);
  vec3 tang = normalize(cross(n0, abs(n0.x) < 0.8 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 pTang = atlasWindDeform(p + 1e-3 * tang, anchor, frame, span, pose);
  vec3 dt = normalize(pTang - moved);
  bool normOk = abs(length(nDef) - 1.0) < 1e-4 && abs(dot(nDef, dt)) < 3e-3;

  vec3 gNext = atlasWindSample(t + 15.0, 5.0, 0.72, j * 0.37);
  bool periodOk = distance(gust, gNext) < 1e-4;
  bvec4 res = bvec4(rootFixed, invOk, normOk, periodOk);
`,
      'a'
    ),
  },

  print: {
    name: 'print',
    negChannel: 'a',
    vert: VERT_300,
    frag: buildFrag(
      PRINT_MEDIUM_GLSL,
      `
  float i = floor(gl_FragCoord.x);
  float j = floor(gl_FragCoord.y);
  float cov = clamp((i + 0.5) / 64.0, 0.02, 0.93);
  float tA = atlasCosineHalftoneThreshold(cov);
  float tB = atlasCosineHalftoneThreshold(cov + 0.05);
  float tSym = atlasCosineHalftoneThreshold(1.0 - cov);
  bool halftoneOk = (tA > tB) && abs(tA + tSym) < 1e-4;

  vec3 paper = vec3(0.92, 0.89, 0.83);
  vec3 d1 = vec3(0.2 + 0.02 * i, 0.35, 0.5);
  vec3 d2 = d1 + vec3(0.35, 0.25, 0.15);
  vec3 b0 = atlasBeerLambert(paper, vec3(0.0));
  vec3 b1 = atlasBeerLambert(paper, d1);
  vec3 b2 = atlasBeerLambert(paper, d2);
  bool beerOk = distance(b0, paper) < 1e-5
    && all(greaterThanEqual(b1, vec3(0.0)))
    && all(lessThanEqual(b1, paper + 1e-5))
    && all(lessThanEqual(b2, b1 + 1e-5));

  vec2 fp = vec2(gl_FragCoord.x * 3.7 + 11.0, gl_FragCoord.y * 4.1 + 7.0);
  float tooth = atlasPaperTooth(fp, 1.0);
  float strands = atlasPaperStrands(fp, 1.0);
  bool stockOk = !(tooth != tooth) && !(strands != strands)
    && tooth >= 0.0 && tooth <= 1.0 && strands >= 0.0 && strands <= 1.0;

  vec2 rZero = atlasRisoPlate(fp, 1.0, 15.0, 0.0, 4.0, vec2(0.0), tooth);
  vec2 rFull = atlasRisoPlate(fp, 1.0, 15.0, 1.0, 4.0, vec2(0.0), tooth);
  bool risoOk = rZero.x < 0.01 && rFull.x > 0.99;
  bvec4 res = bvec4(halftoneOk, beerOk, stockOk, risoOk);
`,
      'a'
    ),
  },

  optics: {
    name: 'optics',
    negChannel: 'a',
    vert: VERT_300,
    frag: buildFrag(
      OPTICS_GLSL,
      `
  float i = floor(gl_FragCoord.x);
  float j = floor(gl_FragCoord.y);
  float n1 = 1.0 + 0.01 * j;
  float n2 = 1.33 + 0.01 * i;
  float rNorm = atlasFresnelDielectric(1.0, n1, n2);
  float rExp = pow((n1 - n2) / (n1 + n2), 2.0);
  bool fresnelOk = abs(rNorm - rExp) < 1e-5;

  float tirVal = atlasFresnelDielectric(0.5, 1.5, 1.0);
  float transVal = atlasFresnelDielectric(0.9, 1.5, 1.0);
  bool tirOk = abs(tirVal - 1.0) < 1e-6 && transVal < 0.99;

  vec3 sig = vec3(0.4, 0.85, 1.3);
  float dA = 0.25 + 0.03 * i;
  float dB = 0.40 + 0.02 * j;
  bool beerOk = distance(atlasBeerTransmittance(sig, dA + dB), atlasBeerTransmittance(sig, dA) * atlasBeerTransmittance(sig, dB)) < 1e-5;

  float sumR = 0.0;
  float sumHG = 0.0;
  float dMu = 2.0 / 32.0;
  for (int k = 0; k < 32; k++) {
    float mu = -1.0 + (float(k) + 0.5) * dMu;
    sumR += atlasRayleighPhase(mu) * dMu;
    sumHG += atlasHGPhase(mu, 0.55) * dMu;
  }
  float target = 1.0 / 6.28318530718;
  vec3 blackFilm = atlasThinFilmAiry(0.0, 1.333, 1.0);
  bool phaseAndFilmOk = abs(sumR - target) < 2e-3 && abs(sumHG - target) < 2e-3 && length(blackFilm) < 1e-4;
  bvec4 res = bvec4(fresnelOk, tirOk, beerOk, phaseAndFilmOk);
`,
      'a'
    ),
  },

  surface: {
    name: 'surface',
    negChannel: 'a',
    vert: VERT_300,
    frag: buildFrag(
      SURFACE_GLSL,
      `
  float i = floor(gl_FragCoord.x);
  float j = floor(gl_FragCoord.y);
  vec3 p = vec3(0.13 * i - 2.1, 0.17 * j - 1.5, 0.07 * (i + j));
  vec3 v2 = atlasVoronoi2(p.xy, 0.85);
  vec3 v3 = atlasVoronoi3(p, 0.85);
  vec3 v2Reg = atlasVoronoi2(vec2(0.5, 0.5), 0.0);
  vec3 v3Reg = atlasVoronoi3(vec3(0.5, 0.5, 0.5), 0.0);
  bool voronoiOk = v2.x >= 0.0 && v2.x <= 1.5 && v3.x >= 0.0 && v3.x <= 2.0
    && abs(v2Reg.x - 0.5) < 1e-5 && abs(v2Reg.y) < 1e-5
    && abs(v3Reg.x - 0.5) < 1e-5 && abs(v3Reg.y) < 1e-5;

  bool finiteOk = true;
  for (int k = 0; k < 6; k++) {
    vec4 sv = atlasEvalSurface(k, p, 3.2, 0.4);
    if (sv.x != sv.x || sv.y != sv.y || length(sv) > 10.0) finiteOk = false;
  }

  vec4 g1 = atlasSurfGyroid(p, 2.0, 0.42);
  vec4 g2 = atlasSurfGyroid(p + vec3(3.14159265, 0.0, 0.0), 2.0, 0.42);
  bool gyroidOk = abs(g1.x - g2.x) < 1e-4 && abs(g1.y - g2.y) < 1e-4;

  vec4 kn = atlasSurfKnurl(p, 4.0, 0.9);
  bool knurlOk = kn.x >= 0.0 && kn.x <= 1.0 && kn.y >= 0.0 && kn.y <= 1.0;
  bvec4 res = bvec4(voronoiOk, finiteOk, gyroidOk, knurlOk);
`,
      'a'
    ),
  },
});

export async function runGpuChecks({
  suites = Object.keys(GPU_SUITES),
  browser: externalBrowser = null,
  width = 64,
  height = 32,
} = {}) {
  const chosen = (Array.isArray(suites) ? suites : [suites]).filter(Boolean);
  for (const s of chosen) {
    if (!GPU_SUITES[s]) throw new Error(`Unknown GPU check suite: ${s}`);
  }
  const ownsBrowser = !externalBrowser;
  const browser = externalBrowser || (await launch());
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body><canvas id="c" width="64" height="32"></canvas></body></html>');
    const results = await page.evaluate(
      async ({ suiteDefs, w, h }) => {
        const canvas = document.getElementById('c');
        canvas.width = w;
        canvas.height = h;
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true });
        if (!gl) return { ok: false, error: 'WebGL2 context unavailable', suites: [] };
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        const fboStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        if (fboStatus !== gl.FRAMEBUFFER_COMPLETE) {
          return { ok: false, error: `Incomplete FBO: ${fboStatus}`, suites: [] };
        }
        gl.viewport(0, 0, w, h);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);

        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            const log = gl.getShaderInfoLog(sh) || 'compile error';
            gl.deleteShader(sh);
            throw new Error(log);
          }
          return sh;
        };

        const runOne = (vertSrc, fragSrc, negChannel) => {
          let vs = null;
          let fs = null;
          let prog = null;
          try {
            vs = compile(gl.VERTEX_SHADER, vertSrc);
            fs = compile(gl.FRAGMENT_SHADER, fragSrc);
            prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
              throw new Error(gl.getProgramInfoLog(prog) || 'link error');
            }
            gl.useProgram(prog);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            const px = new Uint8Array(w * h * 4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
            const chIdx = { r: 0, g: 1, b: 2, a: 3 }[negChannel];
            let passPixels = 0;
            let negZeroPixels = 0;
            const channelPass = [0, 0, 0, 0];
            let firstFail = null;
            for (let p = 0; p < w * h; p++) {
              const o = p * 4;
              if (px[o] === 255) channelPass[0]++;
              if (px[o + 1] === 255) channelPass[1]++;
              if (px[o + 2] === 255) channelPass[2]++;
              if (px[o + 3] === 255) channelPass[3]++;
              if (px[o] === 255 && px[o + 1] === 255 && px[o + 2] === 255 && px[o + 3] === 255) {
                passPixels++;
              } else if (!firstFail) {
                firstFail = [p % w, Math.floor(p / w), px[o], px[o + 1], px[o + 2], px[o + 3]];
              }
              if (px[o + chIdx] === 0) negZeroPixels++;
            }
            return { ok: true, totalPixels: w * h, passPixels, negZeroPixels, channelPass, firstFail };
          } finally {
            if (prog) gl.deleteProgram(prog);
            if (vs) gl.deleteShader(vs);
            if (fs) gl.deleteShader(fs);
          }
        };

        const out = [];
        for (const s of suiteDefs) {
          try {
            const pos = runOne(s.vert, s.frag, s.negChannel);
            const negFrag = s.frag.replace('#version 300 es', '#version 300 es\n#define ATLAS_NEG_CONTROL 1');
            const neg = runOne(s.vert, negFrag, s.negChannel);
            const passed = pos.passPixels === pos.totalPixels && neg.negZeroPixels === neg.totalPixels;
            out.push({
              name: s.name,
              passed,
              posPassPixels: pos.passPixels,
              totalPixels: pos.totalPixels,
              channelPass: pos.channelPass,
              firstFail: pos.firstFail,
              negChannel: s.negChannel,
              negZeroPixels: neg.negZeroPixels,
            });
          } catch (err) {
            out.push({ name: s.name, passed: false, error: err.message });
          }
        }
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(tex);
        gl.deleteVertexArray(vao);
        return { ok: out.every(x => x.passed), suites: out };
      },
      {
        suiteDefs: chosen.map(k => GPU_SUITES[k]),
        w: width,
        h: height,
      }
    );
    await page.close();
    return results;
  } finally {
    if (ownsBrowser) await browser.close().catch(() => {});
  }
}

export async function gpuCheckCli(suites = [], { json = false } = {}) {
  const targetSuites = suites.length ? suites : Object.keys(GPU_SUITES);
  const res = await runGpuChecks({ suites: targetSuites });
  if (json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    if (res.error) console.error('FAIL  gpu-check:', res.error);
    for (const s of res.suites) {
      if (s.error) {
        console.log(`FAIL  gpu:${s.name}  ${s.error}`);
      } else {
        const tag = s.passed ? 'PASS' : 'FAIL';
        console.log(`${tag}  gpu:${s.name}  pos=${s.posPassPixels}/${s.totalPixels}  neg(${s.negChannel})=${s.negZeroPixels}/${s.totalPixels}`);
      }
    }
  }
  return res.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const suites = args.filter(a => !a.startsWith('--'));
  process.exit(await gpuCheckCli(suites, { json }));
}
