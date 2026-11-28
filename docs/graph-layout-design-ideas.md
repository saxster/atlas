# Design & Engineering Evaluation: `anvaka/graph-drawing-libraries` → `@saxster/atlas`

- **Status:** `implemented` (pure-Node selftests, ESM import-closure checks, `svg-lint --strict-draft`, `ui-lint`, `npm run site`, `npm run check`, and headless Chrome E2E verification)
- **Evaluated Source:** All 22 JavaScript graph drawing & layout libraries cataloged at [`anvaka.github.io/graph-drawing-libraries/#/all`](https://anvaka.github.io/graph-drawing-libraries/#/all) (`antvis/G6`, `anvaka/VivaGraphJS`, `apache/echarts`, `cosmosgl/graph`, `cytoscape/cytoscape.js`, `d3/d3-force`, `dagrejs/dagre`, `dhotson/springy`, `ecomfe/echarts-gl`, `fkling/JSNetworkX`, `GraphAlchemist/Alchemy`, `jacomyal/sigma.js`, `kieler/elkjs`, `mdaines/viz-js`, `memgraph/orb`, `microsoft/msagljs`, `samizdatco/arbor`, `strathausen/dracula`, `tgdwyer/WebCola`, `vasturiano/3d-force-graph`, `vasturiano/force-graph`, `visjs/vis-network`)

---

## 1. Architectural Filter (Adopt Pattern vs. Optional Adapter vs. Borrow Idioms vs. Skip)

`@saxster/atlas` enforces pure-model verification (`model.js` + `checks.mjs`), stateless `?render` `window.seek(t)` captures, zero required runtime dependencies beyond `three`, permissive licensing in `engine/`, and full visual ownership across Atlas's 3D paper-and-ink stage (`stage.js`/`render.js`/`prims.js`), 2D orthographic drafting (`draft_kit.js`), 2.5D isometric ink (`iso_kit.js`), and 2D SVG charts (`chart.js`).

| Repository | License | Benchmark `ok` | Disposition | Atlas Seam & Implementation |
| --- | --- | ---: | --- | --- |
| **`tgdwyer/WebCola`** | MIT | 5,720 | **Adopt Pattern** | Pure VPSC active-set separation/alignment projection + AABB overlap removal (`resolveOverlap`) in `engine/graph.js` so labeled teaching nodes never collide (`cli/labels.mjs`, `cli/clip.mjs`). |
| **`dagrejs/dagre`** | MIT | 2,640 | **Adopt Pattern** | Pure Sugiyama layered DAG layout (`layoutLayered`: deterministic cycle breaking, longest-path/tight ranking, virtual dummy nodes, barycenter + swap crossing reduction, perimeter-clipped `polyline`/`ortho`/`spline` routing) in `engine/graph.js`. |
| **`d3/d3-force`** | ISC | 299,997 | **Adopt Pattern** | Pure deterministic seeded 2D/3D velocity-Verlet force layout (`layoutForce`, `?render`-safe `layoutForceAt`) using `engine/rng.js`, phyllotaxis/Fibonacci seeding, degree-weighted link bias, and Barnes-Hut quadtree/octree for `N > 120` in `engine/graph.js`. |
| **`kieler/elkjs`** | EPL-2.0 | 8,640 | **Optional Adapter** | Dynamic CDN import (`loadElk`, `layoutWithElk`, `layoutAuto`) in `adapters/graph-layout.js` for compound graphs, N/S/E/W ports, and orthogonal routing (never vendored into MIT `engine/`; offline fallback to `engine/graph.js`). |
| **`microsoft/msagljs`** | MIT | 19,521 | **Optional Adapter** | Dynamic CDN import (`loadMsagl`, `layoutWithMsagl`, `layoutAuto`) in `adapters/graph-layout.js` for MSAGL Sugiyama & spline edge routing with automatic offline fallback. |
| **`vasturiano/3d-force-graph`** | MIT | 149,869 | **Borrow Idioms** | Native paper-and-ink 3D curved link arcs, directional `flowBeads`, and 1-hop neighborhood `focus()` (`TONE.faint` / `E.setIsolate({ mode: 'wash' })`) in `engine/prims.js` (`graph3D`). |
| **`fkling/JSNetworkX`** | BSD-3 | 25,751 | **Borrow Scope** | Zero-dep pure graph-theory queries (`toposort`, iterative Tarjan `findCycles`, `connectedComponents`, Dijkstra `shortestPath`, `criticalPath`, `neighborhood`, `graphMetrics` with PageRank & Brandes betweenness) in `engine/graph.js` + `storyToGraph` in `engine/story.js`. |
| **`mdaines/viz-js`** | MIT | 8,640 | **Skip (Runtime)** | Multi-MB Graphviz WASM unnecessary when `layoutLayered` + optional `adapters/graph-layout.js` cover layered/compound layouts. |
| **`cosmosgl/graph`** / **`cytoscape/cytoscape.js`** | MIT | 479k / 5.7k | **Skip (Scale/Scope)** | GPU hairball exploration (100k+ nodes) and full canvas graph workbenches sit outside 5–200 node pedagogical figures. |
| **`antvis/G6`**, **`apache/echarts`**, **`ecomfe/echarts-gl`**, **`jacomyal/sigma.js`**, **`visjs/vis-network`**, **`memgraph/orb`**, **`vasturiano/force-graph`**, **`anvaka/VivaGraphJS`** | MIT / Apache-2.0 / BSD-3 | 43k–479k | **Skip (Renderer)** | Bundled Canvas/WebGL/SVG renderers own their own camera/DOM loops and conflict with Atlas's 5 art mediums, WCAG voices, and `?render` determinism. |
| **`GraphAlchemist/Alchemy`** | AGPL-3.0 | 59,997 | **Skip (License)** | AGPL-3.0 violates Atlas's `CLAUDE.md` no-GPL/AGPL rule; unmaintained since 2024. |
| **`samizdatco/arbor`**, **`dhotson/springy`**, **`strathausen/dracula`** | MIT | 3.8k–479k | **Skip (Legacy)** | Legacy jQuery / Raphael / toy force layouts superseded by `engine/graph.js`. |

---

## 2. Live Bridges & Showcases

1. **Four Existing Renderer Bridges:**
   - `draftGraph()` in `engine/draft_kit.js` (`--strict-draft` compliant 2D orthographic schematics, zero extra imports)
   - `isoGraph()` in `engine/iso_kit.js` + `graphToIsoSpec()` in `engine/graph.js` (2.5D static/dynamic isometric split with projected `isoPt` wires & `isoPacketFlow`)
   - `graphChart()` in `engine/chart.js` (2D SVG node-link diagrams with `calloutPlate` edge masks & `.gr-*` theme styles)
   - `graph3D()` in `engine/prims.js` (3D paper-and-ink node meshes, curved link tubes, `flowBeads`, and 1-hop `focus()`)
2. **Interactive Concept & Thread Map (`examples/concepts/build.mjs` + `concepts.css` + `engine/search.js`):** Build-time deterministic `layoutForce(..., { seed: 42, preventOverlap: true })` over all `THREADS`, `CONCEPTS`, and `XREFS`, synced live with search & coverage filters via the `'atlas:concept-filter'` custom event.
3. **Model-First Pilot Figure (`examples/systems/dag-scheduler/`):** Explorer figure teaching topological sort, critical-path slack, and Tarjan cycle detection via pure `model.js` + brute-force `checks.mjs` + in-place 3D `graph3D` + synchronized 2D `graphChart`.
