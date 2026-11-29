# GLSL Studies Architectural Evaluation & Clean-Room Design Notes

Evaluation of `https://github.com/gokayfem/glsl-studies` (307 GLSL ES 3.00 / WebGL2 studies) for `@saxster/atlas`.

## Licensing Boundary

`gokayfem/glsl-studies` ships **no repository `LICENSE` file** (`license: null` on GitHub). Under `@saxster/atlas`'s strict MIT policy (`CLAUDE.md`), **zero shader code was copied** from that repository. Every new shader chunk and mathematical solver was authored clean-room from published equations and standard open-source algorithms (Wyman–Sloan–Shirley 2013 JCGT CIE-1931 fit, Born & Wolf Airy thin-film reflectance, Beer–Lambert transmittance, Henyey–Greenstein & Rayleigh phase functions, Worley/Voronoi perpendicular-bisector distance, Euler–Bernoulli cantilever Jacobian, Jensen photon-splat irradiance, and David Hoskins' MIT float hash already used in `engine/render.js`).

## Architectural Fit & Adopted Capabilities

Most of `glsl-studies` (~260 standalone raymarchers for fur, terrain, leaves, minerals, textiles, liquids, and animals) does not fit Atlas's Three.js mesh + normal/depth-pass compositor (`engine/render.js`), where assemblies require picking, section cuts/poché, exploded views, and deterministic `window.seek(t)`. The six high-leverage capabilities adapted cleanly into Atlas are:

1. **Print & Tactile Paper Mediums (`engine/shader_chunks.js`, `engine/render.js`):**
   - Cold-press pulp tooth and 2×2-cell cellulose micro-fibre relief (`dFdx`/`dFdy`) calibrated in linear light space before `OutputPass`.
   - Graphite-on-paper-tooth edge modulation and Beer–Lambert watercolor edge pooling in `'pencil-wash'`.
   - Area-calibrated cosine CMYK halftone rosettes (`cos(2πx) + cos(2πy)`), subtractive Beer–Lambert overprinting, and quirk-scaled plate misregistration in `'risograph'` against themed `uPaper`.
   - Strictly austere `'bland'` (`uQuirk <= 0.12`), transparent-background preservation (`uTransparent`), and quiet `'wash'` isolation (`normalRT.a > 1.5`).

2. **Stateless Periodic Wind (`engine/solvers.js`, `engine/cad_kit.js`):**
   - Exact `3 * period` periodic multi-harmonic gusts (`windSample`, `windVelocity`), cantilever bend + axial twist (`windDeform`), closed-form exact inverse (`windRestPoint`), and analytic inverse-transpose Jacobian normals (`windDeformNormal`).
   - `windAware` + `attachWind` handle both `THREE.ShaderMaterial` (`shadeMat`) and PBR materials, mark `_ownMat = true` to protect shared uniform references, and create a per-mesh `userData.normalMat` so ink silhouettes deform in lockstep.

3. **Composable Procedural Surfaces (`engine/cad_kit.js`):**
   - `proceduralSurface` + `surfaceMat` (`strata`, `knurl`, `terrazzo`, `gyroid`, `endgrain`, `fracture` + exact-border Voronoi) for both `shadeMat` and PBR materials, paired with matching deterministic CPU `procTex` generators.

4. **Spectral, Wave-Optics & Scattering Solvers (`engine/solvers.js`):**
   - `cie1931XYZ`, `xyzToLinearSRGB`, `wavelengthToLinearSRGB`, `fresnelDielectric`, `thinFilmReflectance` (Airy + `sinc` coherence damping), `soapBubbleSeptum` (Laplace–Young 120° Plateau junction), `diffractionGrating`, `diffractionSpectrum`, `photoelasticStressColor`, `birefringenceSplit`, `traceGrinRay` (RK4 eikonal), `fresnelLensProfile` (ready for `revolveSection`), `beerLambert`, `rayleighPhase`, `henyeyGreensteinPhase`.

5. **On-Demand Photon-Splat Table Caustics (`engine/cad_kit.js`):**
   - `createCausticReceiver` splats refracted RGB photon packets into a `256×256` `HalfFloatType` (with `UnsignedByteType` fallback) receiver map only when optical parameters change, restoring renderer state cleanly and disposing via `userData._dispose`.

6. **Headless GPU Shader Assertions (`cli/gpu-checks.mjs`, `tools/gpuchecktest.mjs`, `npx atlas gpu-check`):**
   - Compiles the production GLSL chunks in WebGL2 `#version 300 es`, checks numerical invariants across 64×32 unblended `RGBA8` readbacks (`(255,255,255,255)`), and enforces a `#define ATLAS_NEG_CONTROL 1` negative control for every suite.
