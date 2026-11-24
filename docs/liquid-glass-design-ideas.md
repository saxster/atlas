# Design & Engineering Evaluation: `bilalgursen/liquid-glass` → `@saxster/atlas`

- **Status:** `implemented` (pure-Node selftests, ESM import-closure checks, `ui-lint`, `npm run site`, `npm run check`, and headless Chrome verification)
- **Primary Source:** `https://github.com/bilalgursen/liquid-glass` (**Liquid Glass UI**, MIT, Bilal Abdullah Gürşen — WebGL2 glass controls with analytical springs, refraction maps, and zero-drift AI docs)

---

## 1. Architectural Filter (Adopt vs. Adapt vs. Skip)

`@saxster/atlas` already leads on pure checked STEM/system models (`model.js` + `checks.mjs`), stateless `?render` `window.seek(t)` video/still tours, 3D paper-and-ink shaders, WCAG-clamped single-swatch cascades (`engine/theme.js`), and 7 pedagogical grammars. We filtered `bilalgursen/liquid-glass` through Atlas's invariants (`docs/decisions.md`) and deepened existing Atlas modules:

| Pattern / Idea | Disposition | Atlas Seam & Implementation |
| --- | --- | --- |
| **Analytical closed-form `stepSpring` (with target-scaled settle thresholds)** | **Adopted** | `stepSpring(state, target, opts, dt)` in `engine/motion.js` (strictly interactive-only; stateless `spring(u)` preserved for `?render`), replacing explicit Euler in `stepExplode` (`engine/render.js`) and adding spring-object support to `stepDraggableLoad` (`engine/stage.js`). |
| **Area-preserving `areaSquash`, `leadFollowAxes`, `sizeWeightedPull`** | **Adopted** | Pure helpers in `engine/motion.js` (re-exported by `engine/stage.js`), powering `bindPullPhysics` in `engine/diegetic.js`. |
| **Shared grow-only WebGL blit pool, uniform-diff skip & `webglcontextlost` recovery** | **Adopted** | `createRenderDiff()`, `computeBlitViewport()`, `createSharedBlitPool()`, and `webglcontextlost` / `webglcontextrestored` lifecycle + `render({ skipIfClean, signature })` + `invalidate()` in `engine/render.js`, wired into `adapters/kym-live.js` 2D fallback. |
| **Modern CSS color resolution (`oklch`, `color-mix`, `var()`) + `observeThemeChanges`** | **Adopted** | `resolveCssColor()` (single reused 1×1 probe canvas + bounded static cache) and `observeThemeChanges()` in `engine/theme.js`, replacing per-call canvas allocation in `readTheme()` and expanding `adapters/kym-live.js` theme observation. |
| **Pure SDF refraction field, luminance-preserving `perceptualGlow` & 2× inspection loupe** | **Adapted** | `perceptualGlow()` (`L^(1/(1+a))`) and `computeRefractionField()` (separated geometry vs `fieldRadius` SDF) in `engine/solvers.js`; `createRefractionMap()`, `refractionFilterSvg()`, and `mountOpticalLoupe()` in `engine/diegetic.js`, wired into `?inspect` `Loupe` toggle in `engine/review.js`. |
| **Promise-driven `slideToConfirm`, `largeStep` slider keys, Space/Enter press parity & `120ms` `closeFade`** | **Adapted** | `slideToConfirm()` / `bindSlideToConfirm()`, `bindPullPhysics()`, `Shift+Arrow`/`PageUp`/`PageDown` `largeStep` + `.is-key-press` in `bindControls()`, and `.dock-inline` `@starting-style` `120ms` fade in `engine/diegetic.js` + `engine/atlas.css`, showcased in `examples/ink-ui/`. |
| **Shipped ESM import-closure validator & one-verb `"Use it for / Not for"` grammar docs** | **Adopted** | `auditImportClosure()` in `tools/style.mjs` (verifying `engine/*.js` and `adapters/*.js` have zero broken relative imports, zero `@/`/`#/` aliases, zero `node:*` imports, and pure-leaf isolation), plus dynamic counts and `buildGrammarsMd()` (`examples/grammars.md`) in `tools/site.mjs`. |
| **Refracting glass buttons/cards/menus, React/Tailwind/`@ui-sdk/*`, `dom-snapshot.ts`, `three/webgpu` TSL runtime** | **Skipped** | Conflicts with Atlas's zero-runtime-dep ES-module architecture, WCAG AA paper-and-ink contrast, and existing `colorRT`/`normalRT` 3D pipeline. |
