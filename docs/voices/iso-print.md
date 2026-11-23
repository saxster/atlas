# Voice: `iso-print` (Register 2 — Creative Atelier)

**Lineage:** Editorial risograph & isometric screenprint workbenches (*Algo Lab* algorithmic walkthroughs paired with `@saxster/atlas` pure-model verification).
**Use when:** Teaching algorithms, complexity growth, hashing rings, memory/pointer layouts, or discrete state machines where crisp 2.5D blocks, hatched shadow faces, synchronized pseudocode, and dark-stage clarity make structure pop immediately.

## Craft & Dark-Mode Rules

1. **High-contrast single accent + diagonal face hatching:** Keep shaded right faces filled with `isoHatchDefs()` (`url(#...-dense)` / `url(#...-wide)`) in `--accent` over `--wb-obj-top`, paired with obsidian (`#26282e`) left faces and paper-cream top faces (`#fbf9f5`).
2. **Lit-object preservation in dark mode (`[data-theme="dark"]`):** When switching onto `#0c0d10` / `#0f1012` dark stages, do **not** invert isometric solids into dark mud. Keep blocks lit (`--wb-obj-top: #ece8e0`, `--wb-obj-ink: #222328`) like illuminated physical models on a dark desk, and add `halo: true` on dark `isoBadge` pointers (`drop-shadow` rim `--wb-halo`) so callout wires remain legible.
3. **Vignetted isometric diamond grid:** Ground every 2.5D scene on `isoGrid()` with radial vignette masking (`<radialGradient>`) so the stage dissolves cleanly into paper without a heavy box border.
4. **Synchronized pseudocode + live model override:** Pair `codeBlock({ lineVar: 'activeLine' })` and `stateTable()` in the right rail with live inline `scrub()` / `paramChip()` controls so readers can both step through the trace and vary input size $n$ directly.

## Checkable Criteria

1. `model.js` proves all complexity counts, ring ownership, or trace steps independently in `checks.mjs`.
2. Both light (`#f7f4ee`) and dark (`#0c0d10`) modes pass `auditTheme()` (`>= 4.5:1` text, `>= 3.0:1` marks).
3. Animated flows (`isoPacketFlow`) and `viewBox` transitions are pure functions of `t` under `?render`.
