// Shared, pure-leaf GLSL ES 1.00 / WebGL2 shader chunks for @saxster/atlas.
// Zero imports: safely consumed by engine/render.js, engine/cad_kit.js, and cli/gpu-checks.mjs.
// Portability contract:
//   - No #version, precision, texture2D, varying, attribute, out, gl_FragColor
//   - No GLSL 3.00-only uint/ivec/array constructors/transpose()/inverse()
//   - Compile-time constant loop bounds and float-only Hoskins hashes

export const SURFACE_KINDS = Object.freeze([
  'strata',
  'knurl',
  'terrazzo',
  'gyroid',
  'endgrain',
  'fracture',
]);

export const PRINT_MEDIUM_GLSL = /* glsl */ `
float atlasHash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 atlasHash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float atlasVNoise2(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(atlasHash21(i), atlasHash21(i + vec2(1.0, 0.0)), f.x),
    mix(atlasHash21(i + vec2(0.0, 1.0)), atlasHash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float atlasFbm2(vec2 p) {
  float s = 0.0;
  float a = 0.52;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    s += a * atlasVNoise2(p);
    p = m * p * 2.04 + vec2(5.1, 7.6);
    a *= 0.49;
  }
  return s;
}

mat2 atlasRot2Rad(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Cold-press pulp height field in [0, 1], scale-normalized by uPx so DPR 1 and DPR 2 match.
float atlasPaperTooth(vec2 fp, float px) {
  vec2 p = fp / max(1.0, px * 110.0);
  vec2 warp = vec2(atlasVNoise2(p * 3.1), atlasVNoise2(p * 3.1 + 4.3)) * 0.18;
  vec2 q = atlasRot2Rad(0.51) * (p + warp);
  float hills = atlasFbm2((p + warp) * 5.6);
  float pits = atlasVNoise2(q * vec2(13.5, 19.2));
  float fine = atlasVNoise2(q * vec2(29.0, 44.0));
  return clamp(0.50 * hills + 0.30 * pits + 0.20 * fine, 0.0, 1.0);
}

// Lightweight 2x2-cell sparse curved cellulose fibre strands in [0, 1].
float atlasPaperStrands(vec2 fp, float px) {
  vec2 q = fp / max(1.0, px * 11.0);
  vec2 cell = floor(q);
  vec2 frac = fract(q);
  float baseX = frac.x < 0.5 ? -1.0 : 0.0;
  float baseY = frac.y < 0.5 ? -1.0 : 0.0;
  float fiber = 0.0;
  for (int y = 0; y < 2; y++) {
    for (int x = 0; x < 2; x++) {
      vec2 id = cell + vec2(baseX + float(x), baseY + float(y));
      vec2 h = atlasHash22(id + vec2(13.7, 29.1));
      vec2 v = q - (id + 0.15 + 0.70 * h);
      float ang = 6.2831853 * atlasHash21(id + vec2(53.0, 17.0));
      vec2 loc = atlasRot2Rad(ang) * v;
      loc.y += 0.18 * loc.x * loc.x;
      float d = length(vec2(max(abs(loc.x) - 0.42, 0.0), loc.y));
      float w = (1.0 - smoothstep(0.025, 0.095, d)) * (0.25 + 0.75 * atlasHash21(id + vec2(71.0, 7.0)));
      fiber = max(fiber, w);
    }
  }
  return clamp(fiber, 0.0, 1.0);
}

// Linear-space cold-press paper relief shading using screen-space derivatives.
vec3 atlasPaperRelief(vec2 fp, float px, vec3 baseLin, float roughness, float tooth, float strands) {
  float relief = tooth + 0.045 * strands;
  vec2 slope = vec2(dFdx(relief), dFdy(relief)) * max(1.0, px) * 2.4;
  vec3 n = normalize(vec3(-slope * roughness, 1.0));
  float light = dot(n, normalize(vec3(-0.68, 0.58, 0.82)));
  float shade = 0.88 + 0.14 * light + 0.026 * (tooth - 0.5) + 0.012 * strands;
  return clamp(baseLin * shade, 0.0, 1.0);
}

// Exact area-calibrated threshold for cos(2*pi*x) + cos(2*pi*y) over cov in [0, 1].
// Uses vec4 knot packing (no GLSL3 array constructors) so T(c) = -T(1 - c) and strictly decreases.
float atlasCosineHalftoneThreshold(float cov) {
  float c = clamp(cov, 0.0, 1.0);
  float s = c <= 0.5 ? 1.0 : -1.0;
  float halfC = min(c, 1.0 - c);
  float u = clamp(halfC * 16.0, 0.0, 7.9999);
  float idx = floor(u);
  float f = u - idx;
  // Exact quantiles of cos(2*pi*x)+cos(2*pi*y) at c = 0/16 .. 8/16
  vec4 k0 = vec4(2.00000, 1.62635, 1.28942, 0.98765);
  vec4 k1 = vec4(0.71979, 0.48543, 0.28411, 0.11827);
  float a = 0.0;
  float b = 0.0;
  if (idx < 0.5) { a = k0.x; b = k0.y; }
  else if (idx < 1.5) { a = k0.y; b = k0.z; }
  else if (idx < 2.5) { a = k0.z; b = k0.w; }
  else if (idx < 3.5) { a = k0.w; b = k1.x; }
  else if (idx < 4.5) { a = k1.x; b = k1.y; }
  else if (idx < 5.5) { a = k1.y; b = k1.z; }
  else if (idx < 6.5) { a = k1.z; b = k1.w; }
  else { a = k1.w; b = 0.0; }
  return mix(a, b, f) * s;
}

// Rotated cosine halftone plate with paper-tooth perturbation and ink-ridge emphasis.
// Returns vec2(inkWeight, perimeterRidge).
vec2 atlasRisoPlate(vec2 fp, float px, float deg, float cov, float cellPx, vec2 regOffsetPx, float tooth) {
  float c = clamp(cov, 0.0, 1.0);
  vec2 shifted = fp + regOffsetPx * max(1.0, px);
  vec2 g = atlasRot2Rad(radians(deg)) * shifted / max(2.0, cellPx);
  vec2 cell = fract(g) - 0.5;
  float v = cos(6.2831853 * cell.x) + cos(6.2831853 * cell.y);
  float limit = atlasCosineHalftoneThreshold(c);
  float edge = v - limit + 0.11 * (tooth - 0.5);
  float aa = clamp(0.55 * fwidth(v), 0.04, 0.65);
  float activeMask = smoothstep(0.002, 0.025, c);
  float weight = mix(smoothstep(-aa, aa, edge) * activeMask, 1.0, smoothstep(0.985, 1.0, c));
  weight *= (1.0 - smoothstep(0.0, 0.015, 0.015 - c));
  float ridge = weight * exp(-(edge * edge) / 0.08);
  return vec2(clamp(weight, 0.0, 1.0), clamp(ridge, 0.0, 1.0));
}

// Linear-light Beer-Lambert subtractive pigment absorption.
vec3 atlasBeerLambert(vec3 paperLin, vec3 opticalDensity) {
  return clamp(paperLin * exp(-max(opticalDensity, vec3(0.0))), 0.0, 1.0);
}
`;

export const WIND_GLSL = /* glsl */ `
mat3 atlasTranspose3(mat3 m) {
  return mat3(
    m[0][0], m[1][0], m[2][0],
    m[0][1], m[1][1], m[2][1],
    m[0][2], m[1][2], m[2][2]
  );
}

mat3 atlasWindFrame(vec3 axis, vec3 windDir) {
  vec3 a = length(axis) > 1e-6 ? normalize(axis) : vec3(0.0, 1.0, 0.0);
  vec3 w = windDir - a * dot(windDir, a);
  if (length(w) < 1e-5) {
    vec3 fallback = abs(a.x) < 0.8 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    w = fallback - a * dot(fallback, a);
  }
  vec3 t1 = normalize(w);
  vec3 t2 = normalize(cross(a, t1));
  return mat3(t1, t2, a);
}

// Periodic multi-harmonic gust signal repeating cleanly every 3.0 * period seconds.
vec3 atlasWindSample(float t, float period, float strength, float seed) {
  float p = max(0.05, period);
  float s = clamp(strength, 0.0, 2.0);
  float w = 6.28318530718 * t / (3.0 * p);
  float ph = seed * 1.7320508;
  float along = s * (0.58
    + 0.24 * sin(w + ph)
    + 0.13 * cos(2.0 * w + 1.3 * ph)
    + 0.07 * sin(3.0 * w - 0.7 * ph)
    + 0.04 * cos(6.0 * w + 2.1 * ph));
  float twist = s * (0.45 * sin(2.0 * w + 0.6 * ph) + 0.25 * cos(3.0 * w + 1.9 * ph));
  float cross = s * (0.40 * cos(w + 2.4 * ph) + 0.20 * sin(4.0 * w - 0.4 * ph));
  return vec3(along, twist, cross);
}

float atlasWindBendVal(float z, float span, float amp) {
  if (z <= 0.0) return 0.0;
  float sp = max(1e-4, span);
  if (z <= sp) {
    float u = z / sp;
    return amp * 0.5 * u * u * (3.0 - u);
  }
  return amp * (1.0 + 1.5 * (z - sp) / sp);
}

float atlasWindBendDeriv(float z, float span, float amp) {
  if (z <= 0.0) return 0.0;
  float sp = max(1e-4, span);
  if (z <= sp) {
    float u = z / sp;
    return (amp / sp) * 1.5 * u * (2.0 - u);
  }
  return 1.5 * (amp / sp);
}

float atlasWindTwistVal(float z, float span, float twistAmp) {
  if (z <= 0.0) return 0.0;
  float sp = max(1e-4, span);
  if (z >= sp) return twistAmp;
  float u = z / sp;
  return twistAmp * u * u * (3.0 - 2.0 * u);
}

float atlasWindTwistDeriv(float z, float span, float twistAmp) {
  if (z <= 0.0 || z >= span) return 0.0;
  float sp = max(1e-4, span);
  float u = z / sp;
  return (twistAmp / sp) * 6.0 * u * (1.0 - u);
}

vec3 atlasWindDeform(vec3 p, vec3 anchor, mat3 frame, float span, vec2 pose) {
  vec3 q = atlasTranspose3(frame) * (p - anchor);
  float theta = atlasWindTwistVal(q.z, span, pose.y);
  float c = cos(theta);
  float s = sin(theta);
  vec2 rotXY = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec3 Q = vec3(rotXY.x + atlasWindBendVal(q.z, span, pose.x), rotXY.y, q.z);
  return anchor + frame * Q;
}

vec3 atlasWindRestPoint(vec3 moved, vec3 anchor, mat3 frame, float span, vec2 pose) {
  vec3 Q = atlasTranspose3(frame) * (moved - anchor);
  float theta = atlasWindTwistVal(Q.z, span, pose.y);
  float c = cos(theta);
  float s = sin(theta);
  vec2 unbent = vec2(Q.x - atlasWindBendVal(Q.z, span, pose.x), Q.y);
  vec2 restXY = vec2(c * unbent.x + s * unbent.y, -s * unbent.x + c * unbent.y);
  return anchor + frame * vec3(restXY, Q.z);
}

vec3 atlasWindDeformNormal(vec3 p, vec3 n, vec3 anchor, mat3 frame, float span, vec2 pose) {
  mat3 ft = atlasTranspose3(frame);
  vec3 q = ft * (p - anchor);
  vec3 nl = ft * n;
  float theta = atlasWindTwistVal(q.z, span, pose.y);
  float dtheta = atlasWindTwistDeriv(q.z, span, pose.y);
  float dbend = atlasWindBendDeriv(q.z, span, pose.x);
  float c = cos(theta);
  float s = sin(theta);
  vec2 u = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float a = -dtheta * u.y + dbend;
  float b = dtheta * u.x;
  vec2 wxy = vec2(c * nl.x - s * nl.y, s * nl.x + c * nl.y);
  float wz = nl.z - (wxy.x * a + wxy.y * b);
  vec3 outN = frame * vec3(wxy, wz);
  float len = length(outN);
  return len > 1e-6 ? outN / len : n;
}
`;

export const SURFACE_GLSL = /* glsl */ `
float atlasSurfHash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 atlasSurfHash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float atlasSurfHash13(vec3 q) {
  q = fract(q * 0.1031);
  q += dot(q, q.zyx + 31.32);
  return fract((q.x + q.y) * q.z);
}

vec3 atlasSurfHash33(vec3 q) {
  q = fract(q * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yxx) * q.zyx);
}

float atlasSurfNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(atlasSurfHash13(i), atlasSurfHash13(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(atlasSurfHash13(i + vec3(0.0, 1.0, 0.0)), atlasSurfHash13(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(atlasSurfHash13(i + vec3(0.0, 0.0, 1.0)), atlasSurfHash13(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(atlasSurfHash13(i + vec3(0.0, 1.0, 1.0)), atlasSurfHash13(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

// Exact-border 2D Voronoi returning vec3(borderDist, f1, cellId).
vec3 atlasVoronoi2(vec2 x, float jitter) {
  vec2 n = floor(x);
  vec2 f = x - n;
  vec2 mg = vec2(0.0);
  vec2 mr = vec2(0.0);
  float md = 8.0;
  float jAmp = clamp(jitter, 0.0, 1.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 r = g + 0.5 + jAmp * (atlasSurfHash22(n + g) - 0.5) - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }
  float me = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      if (i == 0 && j == 0) continue;
      vec2 g = mg + vec2(float(i), float(j));
      vec2 r = g + 0.5 + jAmp * (atlasSurfHash22(n + g) - 0.5) - f;
      vec2 dr = r - mr;
      float dr2 = dot(dr, dr);
      if (dr2 > 1e-5) {
        me = min(me, 0.5 * (dot(r, r) - md) * inversesqrt(dr2));
      }
    }
  }
  return vec3(max(0.0, me), sqrt(md), atlasSurfHash12(n + mg));
}

// Exact-border 3D Voronoi returning vec3(borderDist, f1, cellId).
vec3 atlasVoronoi3(vec3 x, float jitter) {
  vec3 n = floor(x);
  vec3 f = x - n;
  vec3 mg = vec3(0.0);
  vec3 mr = vec3(0.0);
  float md = 12.0;
  float jAmp = clamp(jitter, 0.0, 1.0);
  for (int k = -1; k <= 1; k++) {
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec3 g = vec3(float(i), float(j), float(k));
        vec3 r = g + 0.5 + jAmp * (atlasSurfHash33(n + g) - 0.5) - f;
        float d = dot(r, r);
        if (d < md) {
          md = d;
          mr = r;
          mg = g;
        }
      }
    }
  }
  float me = 12.0;
  for (int k = -1; k <= 1; k++) {
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        if (i == 0 && j == 0 && k == 0) continue;
        vec3 g = mg + vec3(float(i), float(j), float(k));
        vec3 r = g + 0.5 + jAmp * (atlasSurfHash33(n + g) - 0.5) - f;
        vec3 dr = r - mr;
        float dr2 = dot(dr, dr);
        if (dr2 > 1e-5) {
          me = min(me, 0.5 * (dot(r, r) - md) * inversesqrt(dr2));
        }
      }
    }
  }
  return vec3(max(0.0, me), sqrt(md), atlasSurfHash13(n + mg));
}

// Procedural surface evaluators returning vec4(height01, maskOrBand01, roughDelta, cellId).
vec4 atlasSurfStrata(vec3 p, float scale, float warp) {
  vec3 q = p * scale;
  float fold = atlasSurfNoise3(q * 0.45) * 1.6 + 0.35 * sin(q.x * 0.7 + q.z * 0.5);
  float yBed = q.y + warp * 2.2 * (fold - 0.5);
  float band = 0.5 + 0.5 * sin(yBed * 3.14159265);
  float ledge = smoothstep(0.35, 0.65, fract(yBed));
  float h = clamp(0.65 * ledge + 0.35 * band, 0.0, 1.0);
  return vec4(h, band, 0.14 * (0.5 - ledge), fract(floor(yBed) * 0.37));
}

vec4 atlasSurfKnurl(vec3 p, float scale, float depth) {
  vec3 q = p * scale;
  float ang = atan(q.z, q.x);
  float u = ang * 3.8197186 + q.y * 1.0;
  float v = ang * 3.8197186 - q.y * 1.0;
  float p1 = abs(fract(u) - 0.5) * 2.0;
  float p2 = abs(fract(v) - 0.5) * 2.0;
  float diamond = min(p1, p2);
  float h = clamp(mix(1.0, diamond, clamp(depth, 0.0, 1.0)), 0.0, 1.0);
  float mask = smoothstep(0.28, 0.62, diamond);
  return vec4(h, mask, 0.25 * (1.0 - mask), 0.5);
}

vec4 atlasSurfTerrazzo(vec3 p, float scale, float jitter) {
  vec3 v = atlasVoronoi3(p * scale, jitter);
  float chip = smoothstep(0.06, 0.14, v.x) * step(0.42, v.z);
  float h = mix(0.38, 0.85, chip);
  return vec4(h, chip, mix(0.18, -0.15, chip), v.z);
}

vec4 atlasSurfGyroid(vec3 p, float scale, float wall) {
  vec3 q = p * scale;
  float g = sin(q.x) * cos(q.y) + sin(q.y) * cos(q.z) + sin(q.z) * cos(q.x);
  float band = 1.0 - smoothstep(0.0, max(0.08, wall), abs(g));
  float h = clamp(0.5 + 0.33 * g, 0.0, 1.0);
  return vec4(h, band, 0.20 * (1.0 - band), 0.5 + 0.2 * sign(g));
}

vec4 atlasSurfEndgrain(vec3 p, float scale, float ringFreq) {
  vec3 q = p * scale;
  float r = length(q.xz);
  float ang = atan(q.z, q.x);
  float wobble = atlasSurfNoise3(q * vec3(1.2, 0.4, 1.2)) * 0.22;
  float ring = 0.5 + 0.5 * sin((r + wobble) * max(1.0, ringFreq) * 6.2831853);
  float ray = 0.5 + 0.5 * sin(ang * 28.0 + atlasSurfNoise3(q * 2.0) * 1.4);
  float h = clamp(0.76 * ring + 0.24 * ray, 0.0, 1.0);
  return vec4(h, ring, 0.16 * (1.0 - ring), fract(floor((r + wobble) * ringFreq) * 0.29));
}

vec4 atlasSurfFracture(vec3 p, float scale, float jitter) {
  vec3 v = atlasVoronoi3(p * scale, jitter);
  float bevel = smoothstep(0.0, 0.18, v.x);
  float facet = 0.35 + 0.65 * v.z;
  float h = clamp(facet * bevel, 0.0, 1.0);
  return vec4(h, bevel, 0.22 * (1.0 - bevel), v.z);
}

vec4 atlasEvalSurface(int kind, vec3 p, float scale, float warp) {
  if (kind == 0) return atlasSurfStrata(p, scale, warp);
  if (kind == 1) return atlasSurfKnurl(p, scale, 0.92);
  if (kind == 2) return atlasSurfTerrazzo(p, scale, 0.85);
  if (kind == 3) return atlasSurfGyroid(p, scale, 0.42);
  if (kind == 4) return atlasSurfEndgrain(p, scale, 2.5);
  return atlasSurfFracture(p, scale, 0.88);
}
`;

export const OPTICS_GLSL = /* glsl */ `
float atlasFresnelDielectric(float cosI, float n1, float n2) {
  float c = clamp(abs(cosI), 0.0, 1.0);
  float eta = n1 / max(1e-4, n2);
  float sin2T = eta * eta * max(0.0, 1.0 - c * c);
  if (sin2T >= 1.0) return 1.0;
  float cosT = sqrt(1.0 - sin2T);
  float rs = (n1 * c - n2 * cosT) / max(1e-6, n1 * c + n2 * cosT);
  float rp = (n2 * c - n1 * cosT) / max(1e-6, n2 * c + n1 * cosT);
  return 0.5 * (rs * rs + rp * rp);
}

vec3 atlasBeerTransmittance(vec3 sigmaT, float dist) {
  return exp(-max(sigmaT, vec3(0.0)) * max(0.0, dist));
}

float atlasRayleighPhase(float cosTheta) {
  return 0.05968310366 * (1.0 + cosTheta * cosTheta);
}

float atlasHGPhase(float cosTheta, float g) {
  float gg = clamp(g, -0.98, 0.98);
  float g2 = gg * gg;
  float denom = max(1e-4, 1.0 + g2 - 2.0 * gg * cosTheta);
  return 0.07957747155 * (1.0 - g2) / (denom * sqrt(denom));
}

// Wyman-Sloan-Shirley (JCGT 2013) analytic CIE 1931 XYZ color matching functions.
vec3 atlasCie1931XYZ(float nm) {
  float t1 = (nm - 442.0) * (nm < 442.0 ? 0.0624 : 0.0374);
  float t2 = (nm - 599.8) * (nm < 599.8 ? 0.0264 : 0.0323);
  float t3 = (nm - 501.1) * (nm < 501.1 ? 0.0490 : 0.0382);
  float X = 0.362 * exp(-0.5 * t1 * t1) + 1.056 * exp(-0.5 * t2 * t2) - 0.065 * exp(-0.5 * t3 * t3);

  float u1 = (nm - 568.8) * (nm < 568.8 ? 0.0213 : 0.0247);
  float u2 = (nm - 530.9) * (nm < 530.9 ? 0.0613 : 0.0322);
  float Y = 0.821 * exp(-0.5 * u1 * u1) + 0.286 * exp(-0.5 * u2 * u2);

  float v1 = (nm - 437.0) * (nm < 437.0 ? 0.0845 : 0.0278);
  float v2 = (nm - 459.0) * (nm < 459.0 ? 0.0385 : 0.0725);
  float Z = 1.217 * exp(-0.5 * v1 * v1) + 0.681 * exp(-0.5 * v2 * v2);
  return max(vec3(X, Y, Z), vec3(0.0));
}

vec3 atlasXYZToLinearSRGB(vec3 xyz) {
  vec3 c = vec3(
    dot(xyz, vec3(3.2406, -1.5372, -0.4986)),
    dot(xyz, vec3(-0.9689, 1.8758, 0.0415)),
    dot(xyz, vec3(0.0557, -0.2040, 1.0570))
  );
  return max(c, vec3(0.0));
}

// 16-bin spectral two-beam Airy reflectance for a free soap film in air with sinc coherence damping.
vec3 atlasThinFilmAiry(float thicknessNm, float ior, float cosThetaI) {
  float cI = clamp(abs(cosThetaI), 0.0, 1.0);
  float n = max(1.01, ior);
  float sin2T = (1.0 - cI * cI) / (n * n);
  float cT = sqrt(max(0.0, 1.0 - sin2T));
  float rs = (cI - n * cT) / max(1e-6, cI + n * cT);
  float rp = (n * cI - cT) / max(1e-6, n * cI + cT);
  float R12 = 0.5 * (rs * rs + rp * rp);
  float opd = 2.0 * n * max(0.0, thicknessNm) * cT;
  float binWidth = 20.0;
  vec3 sum = vec3(0.0);
  vec3 normSum = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float nm = 400.0 + float(i) * binWidth;
    float delta = 6.2831853 * opd / nm;
    float dDelta = 6.2831853 * opd * binWidth / (nm * nm);
    float coh = dDelta > 1e-4 ? sin(0.5 * dDelta) / (0.5 * dDelta) : 1.0;
    float cosTerm = coh * cos(delta);
    // Exact two-beam free-film Airy interference: R = 2*R12*(1 - cos(delta)) / (1 + R12^2 - 2*R12*cos(delta))
    float R = clamp((2.0 * R12 * (1.0 - cosTerm)) / max(1e-5, 1.0 + R12 * R12 - 2.0 * R12 * cosTerm), 0.0, 1.0);
    vec3 w = atlasXYZToLinearSRGB(atlasCie1931XYZ(nm));
    sum += R * w;
    normSum += w;
  }
  return clamp(sum / max(normSum, vec3(1e-4)), 0.0, 1.0);
}
`;

export const CAUSTIC_SPLAT_VERT = /* glsl */ `
uniform float uSize;
uniform float uMapSize;
uniform float uFocalLength;
uniform float uIor;
uniform float uAperture;
uniform float uMode;
uniform float uPhase;
uniform float uIntensity;
uniform vec3 uLightDir;
varying vec3 vFlux;

float cFresnel(float cosI, float n1, float n2) {
  float c = clamp(abs(cosI), 0.0, 1.0);
  float eta = n1 / max(1e-4, n2);
  float s2 = eta * eta * max(0.0, 1.0 - c * c);
  if (s2 >= 1.0) return 1.0;
  float cT = sqrt(1.0 - s2);
  float rs = (n1 * c - n2 * cT) / max(1e-6, n1 * c + n2 * cT);
  float rp = (n2 * c - n1 * cT) / max(1e-6, n2 * c + n1 * cT);
  return 0.5 * (rs * rs + rp * rp);
}

void main() {
  // position.xy holds normalized [-1, 1] grid coordinates; position.z encodes spectral band [0, 1, 2]
  vec2 uv = position.xy * uAperture;
  float band = position.z;
  float r = length(uv);
  float inside = step(r, uAperture);

  vec3 dIn = normalize(uLightDir);
  if (dIn.y > -0.15) dIn = normalize(vec3(dIn.x, -0.5, dIn.z));

  float hElem = 0.85;
  vec3 nSurf = vec3(0.0, 1.0, 0.0);
  float ior = uIor;
  vec3 bandTint = vec3(0.3333);

  if (uMode < 0.5) {
    // Lens / Fresnel concentrator mode with spherical caustic envelope
    float rNorm = r / max(0.05, uAperture);
    float k = (2.35 + 1.15 * rNorm * rNorm) / max(0.25, uFocalLength);
    nSurf = normalize(vec3(uv.x * k, 1.0, uv.y * k));
    ior = uIor + (band - 1.0) * 0.035;
    bandTint = band < 0.5 ? vec3(1.0, 0.28, 0.14) : (band < 1.5 ? vec3(0.25, 0.95, 0.30) : vec3(0.18, 0.42, 1.0));
  } else if (uMode < 1.5) {
    // Capillary ripple dish mode
    float waveK = 14.0;
    float dH = 0.11 * cos(r * waveK - uPhase) * exp(-r * 0.8);
    vec2 grad = r > 1e-4 ? (uv / r) * dH : vec2(0.0);
    nSurf = normalize(vec3(-grad.x, 1.0, -grad.y));
    bandTint = vec3(0.34, 0.34, 0.32);
  } else {
    // Dispersive prism mode
    float slope = 0.42;
    nSurf = normalize(vec3(slope * sign(uv.x + 1e-4), 1.0, 0.0));
    ior = uIor + (band - 1.0) * 0.06;
    bandTint = band < 0.5 ? vec3(1.0, 0.2, 0.1) : (band < 1.5 ? vec3(0.2, 0.9, 0.25) : vec3(0.15, 0.35, 1.0));
  }

  float cosI = max(0.05, dot(-dIn, nSurf));
  float refl = cFresnel(cosI, 1.0, ior);
  vec3 dOut = refract(dIn, nSurf, 1.0 / max(1.01, ior));
  if (length(dOut) < 1e-4 || dOut.y >= -0.05) {
    dOut = dIn;
    inside = 0.0;
  }

  float tHit = hElem / max(0.08, -dOut.y);
  vec2 hitXZ = uv + dOut.xz * tHit;
  vec2 ndc = hitXZ / (0.5 * uSize);

  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = max(1.5, uMapSize * 0.011);
  vFlux = inside * (1.0 - refl) * uIntensity * bandTint * 0.012;
}
`;

export const CAUSTIC_SPLAT_FRAG = /* glsl */ `
varying vec3 vFlux;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d) * 4.0;
  if (r2 > 1.0) discard;
  float kernel = (1.0 - r2);
  kernel *= kernel;
  gl_FragColor = vec4(vFlux * kernel, 1.0);
}
`;

export const CAUSTIC_PLATE_FRAG = /* glsl */ `
uniform sampler2D tCaustic;
uniform vec3 uTint;
uniform float uExposure;
varying vec2 vUv;
void main() {
  vec3 flux = texture2D(tCaustic, vUv).rgb * uExposure;
  vec2 e = smoothstep(vec2(0.0), vec2(0.12), vUv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vUv);
  float mask = e.x * e.y;
  vec3 mapped = 1.0 - exp(-flux * 2.4);
  float lum = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
  float alpha = clamp(lum * 0.78 * mask, 0.0, 0.85);
  if (alpha < 0.004) discard;
  vec3 col = mix(uTint, mapped / max(lum, 1e-3) * uTint, 0.65);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;
