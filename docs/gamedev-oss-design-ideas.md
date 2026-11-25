# Design & Engineering Evaluation: Open-Source Game-Dev Stack → `@saxster/atlas`

- **Status:** `implemented` (pure-Node selftests, ESM import-closure checks, `ui-lint`, `npm run site`, `npm run check`, and headless Chrome verification)
- **Evaluated Sources:** `Godot`, `Coding-Solo/godot-mcp`, `Phaser`, `Bevy`, `Babylon.js`, `Rapier`, `Jolt Physics`, `matter.js`, `Pixelorama`, `Blockbench`, `LDtk`, `Howler.js`, `jsfxr`, `inkle/ink`, `Colyseus`, `Nakama`

---

## 1. Architectural Filter (Adopt vs. Adapt vs. Borrow vs. Skip)

`@saxster/atlas` enforces strict pure-model verification (`model.js` + `checks.mjs`), stateless `?render` `window.seek(t)` captures, zero required runtime dependencies beyond `three`, and mechanical ESM import-closure auditing (`tools/style.mjs`). Each game-dev repository was filtered against those invariants:

| Repository | Disposition | Atlas Seam & Implementation |
| --- | --- | --- |
| **`jsfxr`** | **Adopt Pattern** | Pure deterministic PCM synth `engine/sfx.js` (`synthSfxSamples`, `encodeWav`, `SFX_PRESETS`, `resolveVoiceSfx`) + per-voice SFX palettes in `engine/voices.json`, shared across live WebAudio (`engine/sound.js`) and offline MP4 scoring (`cli/score.mjs`). |
| **`Howler.js`** | **Borrow Patterns** | `createSoundEngine()` & `playSpatial()` in `engine/sound.js`: `DynamicsCompressorNode` limiter, voice-stealing polyphony cap, tab-visibility auto-ducking, first-gesture unlock, and camera-relative 3D spatial pan/rolloff (zero dependency). |
| **`Godot` + `Phaser` + `Bevy` + `Babylon.js`** | **Borrow Patterns** | Godot `createSignalBus()` (`S.on/emit`) & `defineParamSchema`/`validateParams`/`fuzzParamSamples`; Phaser stateless `timeline()`; Bevy `createFixedStepper`/`stepFixed`; Babylon `autoFrameCamera()` (`engine/framing.js`) + live Scene Tree & `Auto-Fit` inside `engine/review.js` `?inspect`. |
| **`Coding-Solo/godot-mcp`** | **Adapt Pattern** | Extended `cli/mcp.mjs` (`11 → 14` tools) with `atlas_new`, `atlas_run_inspect` (live headless Chrome console/error streaming + `S.inspectSceneGraph()`), and `atlas_auto_frame` for closed-loop Gemini 4 Neon debugging. |
| **`LDtk`** | **Adapt Format** | Pure `engine/layout.js` (`normalizeLayout`, `parseLdtk`, `resolveAutoTiles`, `layoutToPlanSpec`, `layoutToIsoSpec`, `layoutToNetwork`) compiling grid/IntGrid/EntityRef specs into `cad_kit.js`, `iso_kit.js`, and `solvers.js` (`solveNetwork`). |
| **`Blockbench`** | **Adapt Pipeline** | Pure `engine/bbmodel.js` (`parseBbmodel`, `sampleBbmodelPose`) + `buildBbmodelGroup` / `applyBbmodelPose` in `engine/cad_kit.js` + `.bbmodel` support in `adapters/specimen.js` audited by `auditDeliverable()`. |
| **`matter.js` + `Jolt Physics`** | **Adapt Pattern** | Pure 2D impulse/XPBD rigid-body micro-solver in `engine/solvers.js` (`createWorld2D`, `addBody2D`, `addConstraint2D`, `stepWorld2D`, `simulateWorld2D`) with Jolt-style velocity sleeping and `?render` checkpointing, showcased in `examples/physics/contact-sandbox/`. |
| **`Rapier`** | **Adapt (On-Demand)** | Dynamic-import `adapters/physics.js` (`loadRapier`, `createCheckpointedWorld` via `takeSnapshot`/`restoreSnapshot`, `extractContactForces`, `syncPhysicsToStage`). |
| **`inkle/ink`** | **Adopt / Adapt** | 8th Grammar (`story`): pure `engine/story.js` (`parseInk`, `createStory`, `auditStoryGraph`), `engine/story-runner.js` (`startStory` wired to stage `# tags`, `moments.js`, `sound.js`), optional `adapters/ink.js` (`inkjs`), and `examples/minimal/story/`. |
| **`Colyseus`** | **Adapt (Optional)** | Pure `engine/room.js` schema-delta codec (`diffRoomPatch`, `applyRoomPatch`, `tallyPredictions`, `createLocalRoom` over `BroadcastChannel`) wired into `engine/present.js` (`?present&room=`) & `engine/explorer.js` class polls, plus optional `adapters/room.js`. |
| **`Nakama`** | **Skip (Host Boundary)** | Auth, persistent cloud saves, and matchmaking belong in host platforms; `adapters/kym-live.js` exposes clean optional `api.storage` / `api.room` hooks. |
| **`Pixelorama`** | **Skip** | Raster sprite-sheet authoring sits outside paper-and-ink vector/3D figures. |
