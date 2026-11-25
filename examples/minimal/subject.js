// The minimal examples: one small figure per grammar, built from the building blocks (engine/prims.js). `atlas new`
// copies them as the starting point for a new figure, so each stays short and working.
import { XREFS } from '../xrefs.js';

export const SUBJECT = {
  id: 'minimal',
  name: 'Minimal examples',
  blurb: 'one small figure per grammar, built from the building blocks',
  chapters: ['book'],
  figures: ['machine', 'explorer', 'sandbox', 'teardown', 'blueprint', 'workbench', 'story'],
  hero: 'Eight figures, about fifty lines each.',
  tagline: 'A book, a machine, an explorer, a sandbox, a mechanical teardown, a 2D-to-3D blueprint, a course workbench, and a branching story, each built from the building blocks',
  // contents-page cards (tools/site.mjs); page: the book page, at: the tour time tools/cards.mjs draws the picture from
  cards: {
    book: { section: 'Book', title: 'The derivative is the slope', sub: 'a tangent sliding along a cubic', pages: 3, page: 1,
      alt: 'The curve y = x³/3 − x on axes, with a red tangent line touching it and run and rise arrows showing its slope' },
    machine: { section: 'Machine', title: 'Half-lives', sub: '200 nuclei, halving each step', grammar: 'machine', at: 9,
      alt: 'A grid of 200 beads on a table, some red and still radioactive, the rest grey and sunk, in front of a graph of the count halving' },
    explorer: { section: 'Explorer', title: 'How far does it fly?', sub: 'launch angle and range', grammar: 'explorer', at: 2.6,
      alt: 'A ball’s arc over the ground on distance and height axes, with its velocity arrow' },
    sandbox: { section: 'Sandbox', title: 'Sculpt the electric field', sub: 'place and drag charges in 3D', grammar: 'sandbox', at: 2.5,
      alt: 'Positive and negative charges on a 2D grid with electric field arrows and a draggable probe' },
    teardown: { section: 'Teardown', title: 'Four-stroke teardown', sub: 'slider-crank, 2:1 gears, valve spring and cutaways', grammar: 'machine', at: 5.5,
      alt: 'A single-cylinder four-stroke mechanism with a cutaway block, slider-crank linkage, 14:28 camshaft spur gear pair, and helical valve spring' },
    blueprint: { section: 'Blueprint', title: 'From 2D blueprint to 3D solar room', sub: 'log-FOV plan sheet, watertight pochè walls and solar overhang', grammar: 'machine', at: 5.2,
      alt: 'A 2D architectural floorplan cut at 1.20 metres with black pochè walls and dimension chains rising into a 3D passive-solar room' },
    workbench: { section: 'Workbench', title: 'Big-O growth steps', sub: '3-column isometric workbench, synchronized pseudocode and live step diffs', grammar: 'workbench', at: 7.5,
      alt: 'Four growing isometric platforms of hatched coral blocks comparing constant, logarithmic, linear and quadratic step counts' },
    story: { section: 'Story', title: 'Why Does Doubling R Double τ?', sub: 'branching Ink script with stage #tags and mastery tracking', grammar: 'story', at: 2.0,
      alt: 'An interactive RC circuit board synchronized with branching Socratic choices and live Vc(t) curve' },
  },
  links: [],
  source: 'https://github.com/saxster/atlas',
  xrefs: XREFS,
};
