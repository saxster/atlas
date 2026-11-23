# Design & UX Evaluation: Dilum Sanjaya (*Algo Lab* & *Designed to Scale*) → `@saxster/atlas`

- **Status:** `implemented` (two new WCAG-audited Creator Voices + dark themes, deepened `iso_kit.js` 2.5D primitives, deepened `prose.js` pedagogical helpers, new `workbench` grammar `engine/workbench.js` + `engine/workbench.css`, minimal template, two verified `systems` lessons, Node selftests, and Chrome E2E verification)
- **Primary Sources:**
  - `https://byte-sized-algorithms.vercel.app/` (*Algo Lab* by Dilum Sanjaya — editorial risograph isometric print blocks, coral hatching, lit-object dark mode, synchronized pseudocode, state tables)
  - `https://designed-to-scale.vercel.app/` (*System Design / Designed to Scale* by Dilum Sanjaya — warm monospaced technical notebook, espresso dark mode, pastel gradient nodes, inline node telemetry, packet streams, `WHAT CHANGED` diffs, progressive `YOU'LL LEARN`, 3-column fixed workbench)

---

## 1. Architectural Filter (Adopt vs. Adapt vs. Skip)

`@saxster/atlas` already leads on pure checked mathematical models (`model.js` + `checks.mjs`), stateless `?render` `window.seek(t)` video/still tours, live inline `scrub()`/`paramChip()` manipulation, `moments.js` evidence outcomes, IDF+graph `⌘K` search, and zero-dependency ES modules. Evaluating Dilum's presentation layer against Atlas invariants yielded one unified 7th grammar (`workbench`) and deepened existing modules without inventing parallel stacks:

| Pattern / Idea | Disposition | `@saxster/atlas` Seam & Implementation |
|---|---|---|
| **2 New Visual Voices (`iso-print` & `system-notebook`) + Dark Theme Support** | **Adapt** | Added `iso-print` (editorial coral/obsidian + diagonal hatching + lit-object dark stage) and `system-notebook` (warm mono UI, offset hard shadows, pastel gradients, warm espresso `#211e1a` dark mode) to `engine/voices.json` + `engine/atlas.css`, WCAG AA verified in light & dark modes. |
| **3-Column Fixed-Viewport Course Workbench Shell** | **Adopt (7th Grammar)** | New `engine/workbench.js` + `engine/workbench.css` (`examples/minimal/workbench/`): collapsible module tree + `localStorage` progress, center stage with top-left KPI HUD + `Replay`/`Pause` + pan/zoom + bottom horizontal stepper (`scroll-padding-inline` prevents label edge clipping), right pedagogical rail, mobile drawer + sticky bottom bar, and `?embed` / `?present` / `?inspect` / `?render` support. |
| **2.5D Isometric Stage Upgrades** | **Adopt** | Deepened leaf module `engine/iso_kit.js`: radial-masked clipped `isoGrid`, `isoHatchDefs`, `isoGradientDefs`, enhanced `isoBox`, `isoNode` (icon/label vertical clearance), `isoBadge`, `isoNodeMeter`, `isoWire`, and stateless `t`-pure `isoPacketFlow`. |
| **`WHAT CHANGED` Step Diffs, Beat Pills, Callouts, Checklists & State Tables** | **Adopt & Upgrade** | Fixed `.tk-diffs-body` / `.tk-diff-row` CSS in `engine/prose.js` and added pure `diffStepState` (auto-computing `+`/`−`/`~` diffs from `model.js` step snapshots), `beatBadge`, `calloutBox`, `learnChecklist` (upgrading `seen` → `own` via `engine/moments.js` + real `Practice` answers), and `stateTable`. |
| **Stepped `machine.js` Keyboard & Diff Enhancements** | **Adopt** | Additive `step.diff` / `figure.diffFields` support plus `R` (replay) and `ArrowLeft`/`ArrowRight` shortcuts in `engine/machine.js`. |
| **Scripted non-interactive numbers / React runtime / `"coming soon"` stubs / verbatim art/copy cloning** | **Skip** | Replaced static walkthroughs with checked `model.js` math + live `scrub()`/`paramChip()` overrides, kept 0-dep vanilla ES modules, shipped real `Practice` checks, and used original Atlas tokens & content. |
