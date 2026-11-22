# UI Craft, Optical Alignment & Motion Engineering Ideas (`@saxster/atlas`)

Synthesis of 8 external UI craft, motion, design-engineering, and linting sources incorporated into `@saxster/atlas`:

| Source | Key Patterns Adopted in `@saxster/atlas` |
| --- | --- |
| **uizze** (`uizze.com`) | GPU-composited `clip-path` pill indicator (`wireModeBar` / `.mode-pill`), transform/opacity `.step.next::after` pulse ring, interactive `?inspect` Guides toggle & `.dot-tip` chapter dot tooltips. |
| **ThinkUI** (`thinkui.xyz`) | 10-rule zero-dep static UI/anti-slop linter (`cli/ui-lint.mjs`, `atlas ui-lint`), bounded 3-round Stop-hook finish gate with expiring waivers & `.skip`/`.only` anti-gaming detector (`cli/gate.mjs`). |
| **Taste Skill** (`Leonxlnx/taste`) | Least-recently-used Creator Voice dealer without recent repeats (`dealVoice` / `atlas boot --deal --register`), stress-mode & `Intl.PluralRules` QA lab (`examples/ink-ui/#stress-lab`), clean showcase chrome. |
| **Emil Design Engineering** (`emilkowalski/skills`) | Critically damped default spring (`240ms`, zero bounce overshoot) + 5 named `SPRING_PRESETS` & duration/bounce spring solver (`springFromDurationBounce`), `overscroll-behavior: contain`, `@media (hover: hover) and (pointer: fine)` touch hover gates, discrete `@starting-style` popovers, and swipe-velocity momentum polish. |
| **Vercel Web Design Guidelines** (`vercel-labs/agent-skills`) | `viewport-fit=cover` + `<meta name="theme-color">`, `color-scheme` sync in `applyVoice`, skip-to-content landmarks, explicit `width`/`height` + `fetchpriority`/`loading` on shelf cards, `translate="no"` on formulas, `:focus-visible` outlines, tap-target spacing (`auditTapTargetsOnPage`) & `320px` narrow viewport checks (`auditNarrow320OnPage`), plus `transitionVoice`. |
| **Frontend Design** (`anthropics/skills`) | De-cliché showcase cleanup (SVG emblem over header emoji, sentence-case meta copy, clean primary CTAs), restraint playbooks (`--intent polish|distill|audit`), and intentional negative space. |
| **Blacknest Motion** (`blacknest.dev/motion/`) | Fast keyboard grid snap (`140ms` track / `.is-key-nav`), `holdToConfirm` / `bindHoldToConfirm`, rolling odometer `rollDigits` / `updateRollDigits`, `previewRail` / `bindPreviewRail`, plus `slopeChart`, `waffleChart`, and `brushChart`. |
| **Gridlines** (`pritamux/gridlines`) | Optical ink-edge separation vs raw CSS box bounds (`engine/gridlines-probe.js`, `computeOpticalBox`, `analyzeGridContainer`), automated multi-viewport alignment audit (`cli/gridlines.mjs`, `atlas gridlines`, `atlas critic --gridlines`), and `?inspect` Guides overlay. |

## Discovery, Perf & MCP Extensions

- **Discovery manifests (`tools/site.mjs`):** `catalog.json` (`atlas.catalog.v1`) and `.well-known/skills/index.json` (`atlas.skills-index.v1` with SHA-256 digests over repo-local discovery artifacts).
- **Evidence-first MCP (`cli/mcp.mjs`):** `atlas_corpus_stats`, `atlas_ui_lint`, `atlas://catalog.json`, and `hasModel` / `hasChecks` / `kits` provenance fields on `atlas_list_examples`.
- **Budgeted Perf Gate (`cli/perf.mjs`):** Median-of-3 Puppeteer measurement (`FCP`, `CLS`, `longTaskMs`, `FPS`, `scriptBytes`) with host CPU load guard (`loadRatio > 0.50` marks CPU-sensitive checks advisory while keeping layout/CLS hard).
