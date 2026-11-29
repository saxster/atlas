// The physics atlas: its chapters in order and the links its pages carry. Read by the book (main.js passes it to
// startBook), by tools/ and by equations/build.mjs, so a new chapter is added here once.
import { XREFS } from '../xrefs.js';

export const SUBJECT = {
  id: 'physics',
  name: 'Atlas of Physics',
  chapters: ['kinematics', 'newton', 'circular', 'energy', 'momentum', 'oscillations', 'rotation', 'fluids',
    'electrostatics', 'gauss', 'potential', 'capacitors', 'circuits', 'magnetism', 'induction'],
  figures: ['optics-bench', 'dc-motor', 'sensor-bench', 'contact-sandbox', 'wave-optics'],
  // extra links in each chapter's top bar, relative to the chapter's directory
  links: [{ label: 'Equations', href: '../equations/', cls: 'eqlink' }],
  source: 'https://github.com/nathanliow/atlas-of-physics',
  xrefs: XREFS,   // "Compare" notes between pages, across subjects (examples/xrefs.js)
  cover: 'oscillations',   // its picture on the root shelf
  cards: {
    kinematics: { title: 'Kinematics', sub: 'motion, frames and calculus' },
    newton: { title: 'Newton’s laws', sub: 'what changes motion' },
    circular: { title: 'Circular motion', sub: 'circles, ellipses, escape' },
    energy: { title: 'Work and energy', sub: 'from work to well' },
    momentum: { title: 'Momentum', sub: 'mass in motion' },
    oscillations: { title: 'Oscillations', sub: 'back and forth, and back again', alt: 'A block on a spring drawing its own cosine on a paper strip' },
    rotation: { title: 'Rotation', sub: 'turning, torque, angular momentum' },
    fluids: { title: 'Fluids', sub: 'pressure, buoyancy and flow' },
    electrostatics: { title: 'Electrostatics', sub: 'charges, fields, superposition' },
    gauss: { title: 'Gauss’s law', sub: 'flux and enclosed charge' },
    potential: { title: 'Electric potential', sub: 'energy per unit charge' },
    capacitors: { title: 'Capacitors', sub: 'charge held apart' },
    circuits: { title: 'Capacitors & circuits', sub: 'potential as height' },
    magnetism: { title: 'Magnetic fields', sub: 'made by moving charge' },
    induction: { title: 'Induction', sub: 'changing flux, induced current' },
    'optics-bench': { section: 'Optics · 2D Blueprint to 3D', title: 'From 2D ray diagram to 3D optical bench', sub: 'thin-lens principal rays, 270° lens revolution and magnification', grammar: 'machine', at: 5.5,
      alt: 'A 2D principal-ray diagram that revolves into a 3D cutaway biconvex glass lens and brass barrel' },
    'dc-motor': { section: 'Electromagnetism · Sketchbook Explorer', title: 'The split-ring trick', sub: 'why a brushed DC motor flips its own current every half-turn instead of trapping at 90°', grammar: 'explorer', at: 1.8,
      alt: 'A watercolor-and-graphite DC motor with sliding N/S stator magnets, equal-flux magnetic field lines, copper coil current cones, and a split-ring commutator' },
    'sensor-bench': { section: 'Waves & Instrumentation · Sketchbook Explorer', title: 'The hot-air echo illusion', sub: 'why an ultrasonic rangefinder under-reads distance when the air warms up', grammar: 'explorer', at: 2.2,
      alt: 'An ultrasonic transducer, ink-outlined acoustic pulse ring, draggable reflector paddle, air-column flame, and live 3D OLED timing display' },
    'contact-sandbox': { section: 'Mechanics · Rigid-Body Contact Explorer', title: 'Contact & Impulse Sandbox', sub: 'how normal impulses, Coulomb friction, and restitution reshape multi-body collisions', grammar: 'explorer', at: 0.90,
      alt: 'A tilted ramp with sliding blocks, rolling sphere, and live normal and friction contact-force arrows' },
    'wave-optics': { section: 'Optics · Sketchbook Explorer', title: 'Wave Optics & Interference Bench', sub: 'Airy thin-film color, Plateau soap-bubble septa, Fresnel caustics, and photoelastic fringes', grammar: 'explorer', at: 2.2,
      alt: 'An optical bench with a soap film, Plateau double bubble, knurled Fresnel lens, table caustics, photoelastic beam, and swaying silk ribbon' },
  },
  contents: false,   // physics/index.html is made by hand: its sections follow the AP courses
};
