// Pure-leaf registry of the 6 recurring per-textbook Spine Machines ("Exploding Dots" principle).
// Zero DOM, zero Three.js, deterministic pure state evaluations + independent invariant checks.
import { stepSpineModel } from './spine-machine.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const SPINE_PRESETS = Object.freeze({
  maths_dots_and_boxes: {
    id: 'maths_dots_and_boxes',
    title: 'Dots-and-Boxes Machine',
    defaultParams: { inputDots: 13, base: 10, scaleFactor: 1 },
    regimeShiftNote: 'Base switches or inverse machine factor flips — value total must still match!',
    controls: [
      { key: 'inputDots', label: 'Start dots', min: 1, max: 36, step: 1 },
      { key: 'base', label: 'Explosion rule (1 ← k)', min: 2, max: 10, step: 1 },
      { key: 'scaleFactor', label: 'Multiplier', min: 1, max: 4, step: 1 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Base Ratio Explosion', ruleSummary: 'Every k dots in one box explode into 1 dot in the box to the left.' },
      { chapterOrdinal: 2, title: 'Antidots & Zero Pairs', ruleSummary: 'Dot + Antidot cancel cleanly to 0 while keeping both sides balanced.' },
      { chapterOrdinal: 3, title: 'x-Machine Polynomials', ruleSummary: 'Replacing base 10 with x turns box digits into algebraic terms.' },
      { chapterOrdinal: 4, title: 'Symmetry Partition', ruleSummary: 'Splitting box counts across equal groups preserves the total.' },
      { chapterOrdinal: 5, title: 'Linear Shift Step', ruleSummary: 'Each unit step along x adds a constant delta to the lowest box.' },
      { chapterOrdinal: 6, title: 'Frequency Buckets', ruleSummary: 'Probabilities track dot counts in each branch bucket over total dots.' },
    ],
    evaluate(p, chapterOrdinal, regimeShift) {
      const k = clamp(Math.round(p.base ?? 10), 2, 10);
      const mult = clamp(Math.round(p.scaleFactor ?? 1), 1, 4);
      const effK = regimeShift ? 2 : k;
      const total = Math.max(0, Math.round((p.inputDots ?? 13) * mult));
      const neededPlaces = total > 0 ? Math.floor(Math.log(total) / Math.log(effK)) + 1 : 4;
      const placeCount = Math.max(4, neededPlaces);
      let rem = total;
      const places = new Array(placeCount).fill(0);
      for (let i = placeCount - 1; i >= 0; i--) {
        places[i] = rem % effK;
        rem = Math.floor(rem / effK);
      }
      const labels = places.map((_, i) => {
        const exp = placeCount - 1 - i;
        if (chapterOrdinal === 3) {
          if (exp === 0) return '1';
          if (exp === 1) return 'x';
          if (exp === 2) return 'x²';
          if (exp === 3) return 'x³';
          return `x^${exp}`;
        }
        if (exp === 0) return '1';
        if (exp === 1) return `${effK}`;
        if (exp === 2) return `${effK}²`;
        if (exp === 3) return `${effK}³`;
        return `${effK}^${exp}`;
      });
      const roles = places.map((_, i) => (i === placeCount - 1 ? 'moves' : i === 0 ? 'given' : 'stays'));
      const cells = places.map((d, i) => ({ label: labels[i], dots: d, value: String(d), role: roles[i] }));
      const repr = places.join('·');
      const conservedSum = places.reduce((acc, d, i) => acc + d * effK ** (placeCount - 1 - i), 0);
      return {
        total,
        baseUsed: effK,
        digits: places,
        cells,
        summary: `${total} dots in 1 ← ${effK} machine = [${repr}]`,
        invariantText: `Total dots conserved: ${conservedSum} = ${total}`,
      };
    },
  },

  maths_area_ratio_grid: {
    id: 'maths_area_ratio_grid',
    title: 'Area & Ratio Tile Grid',
    defaultParams: { widthA: 3, heightB: 4, deltaC: 2 },
    regimeShiftNote: 'Fixed area constraint locks total tiles while side lengths shift inversely.',
    controls: [
      { key: 'widthA', label: 'Width (a)', min: 1, max: 10, step: 1 },
      { key: 'heightB', label: 'Height (b)', min: 1, max: 10, step: 1 },
      { key: 'deltaC', label: 'Extension (c)', min: 0, max: 6, step: 1 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Proportional Scaling', ruleSummary: 'Scaling width by k scales area by k when height stays fixed.' },
      { chapterOrdinal: 2, title: 'Bar-Model Equivalence', ruleSummary: 'Equal-area strips map directly to unknown-part equations.' },
      { chapterOrdinal: 3, title: 'Distributive Tiles', ruleSummary: 'a(b + c) splits cleanly into ab + ac sub-rectangles.' },
      { chapterOrdinal: 4, title: 'Angle-Preserving Cut', ruleSummary: 'Shear and cut-and-paste preserve exact grid area.' },
      { chapterOrdinal: 5, title: 'Rise-over-Run Triangle', ruleSummary: 'Grid step ratio (rise / run) stays constant along a straight line.' },
      { chapterOrdinal: 6, title: 'Bayes Unit Square', ruleSummary: 'Prior × Likelihood slices a unit square into exact joint areas.' },
    ],
    evaluate(p, _ch, regimeShift) {
      const a = clamp(Number(p.widthA ?? 3), 1, 10);
      const b = clamp(Number(p.heightB ?? 4), 1, 10);
      const c = clamp(Number(p.deltaC ?? 2), 0, 6);
      const mainArea = a * b;
      const extArea = a * c;
      const total = regimeShift ? 24 : mainArea + extArea;
      const effHeight = +(total / a).toFixed(1);
      const maxA = 60;
      return {
        total,
        mainArea,
        extArea,
        bars: [
          { label: 'Core (a × b)', fraction: mainArea / maxA, valueText: `${mainArea}`, role: 'stays' },
          { label: 'Extension (a × c)', fraction: extArea / maxA, valueText: `${extArea}`, role: 'moves' },
          { label: 'Total Area', fraction: total / (regimeShift ? 24 : 100), valueText: `${total}`, role: 'given' },
        ],
        summary: regimeShift
          ? `Locked total 24: ${a} × ${effHeight} = 24`
          : `${a} × (${b} + ${c}) = ${mainArea} + ${extArea} = ${mainArea + extArea}`,
        invariantText: regimeShift
          ? 'Locked total area 24: widening a forces height to shrink proportionally'
          : `Area identity: ${a}(${b} + ${c}) = ${mainArea} + ${extArea}`,
      };
    },
  },

  physics_track_energy_ledger: {
    id: 'physics_track_energy_ledger',
    title: 'Track & Energy Ledger',
    defaultParams: { mass: 2, pushForce: 6, heightOrV: 3, friction: 0 },
    regimeShiftNote: 'Dissipative drag / non-ohmic heating enters — track total energy stays conserved!',
    controls: [
      { key: 'mass', label: 'Mass (kg)', min: 1, max: 8, step: 0.5 },
      { key: 'pushForce', label: 'Applied Force (N)', min: 0, max: 12, step: 1 },
      { key: 'heightOrV', label: 'Height / Speed', min: 0, max: 10, step: 0.5 },
      { key: 'friction', label: 'Loss / Drag', min: 0, max: 4, step: 0.5 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Slope vs. Area Trace', ruleSummary: 'Slope of x–t is velocity; area under v–t is displacement.' },
      { chapterOrdinal: 2, title: 'Net Force Acceleration', ruleSummary: 'Acceleration follows F_net / m, not applied force alone.' },
      { chapterOrdinal: 3, title: 'KE + PE + Thermal Ledger', ruleSummary: 'Mechanical work transfers into KE, PE, or thermal dissipation—never vanishes.' },
      { chapterOrdinal: 4, title: 'System Momentum Balance', ruleSummary: 'Internal collisions trade impulse while total vector momentum holds.' },
      { chapterOrdinal: 5, title: 'Loop Potential Ledger', ruleSummary: 'Battery EMF rise equals sum of resistor drops around the closed loop.' },
      { chapterOrdinal: 6, title: 'Least-Time Optical Path', ruleSummary: 'Snell bending trades distance for speed to minimize travel time.' },
    ],
    evaluate(p, _ch, regimeShift) {
      const m = Math.max(0.5, Number(p.mass ?? 2));
      const f = Number(p.pushForce ?? 6);
      const hv = Math.max(0, Number(p.heightOrV ?? 3));
      const drag = regimeShift ? Math.max(Number(p.friction ?? 0), 1.5) : Number(p.friction ?? 0);
      const accel = Math.max(0, (f - drag) / m);
      const ke = 0.5 * m * hv * hv;
      const loss = drag * 4;
      const total = ke + loss + m * 2;
      const scaleMax = Math.max(total, 120);
      return {
        accel: +accel.toFixed(2),
        ke: +ke.toFixed(1),
        loss: +loss.toFixed(1),
        total: +total.toFixed(1),
        bars: [
          { label: 'Kinetic / Active', fraction: ke / scaleMax, valueText: `${ke.toFixed(1)} J`, role: 'moves' },
          { label: 'Thermal / Loss', fraction: loss / scaleMax, valueText: `${loss.toFixed(1)} J`, role: 'given' },
          { label: 'Total Conserved', fraction: total / scaleMax, valueText: `${total.toFixed(1)} J`, role: 'stays' },
        ],
        summary: `a_net = ${accel.toFixed(2)} m/s² · Active = ${ke.toFixed(1)} J · Loss = ${loss.toFixed(1)} J`,
        invariantText: `Total energy ledger closed: ${(ke + loss + m * 2).toFixed(1)} J`,
      };
    },
  },

  chem_particle_energy_chamber: {
    id: 'chem_particle_energy_chamber',
    title: 'Particle & Energy Chamber',
    defaultParams: { reactantA: 6, reactantB: 4, tempK: 320, catalyst: 0 },
    regimeShiftNote: 'Temperature/pressure shock shifts equilibrium yield — atom count never changes!',
    controls: [
      { key: 'reactantA', label: 'Particles A', min: 1, max: 12, step: 1 },
      { key: 'reactantB', label: 'Particles B', min: 1, max: 12, step: 1 },
      { key: 'tempK', label: 'Temperature (K)', min: 250, max: 500, step: 10 },
      { key: 'catalyst', label: 'Catalyst', min: 0, max: 1, step: 1 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Valence Shell Budget', ruleSummary: 'Outer-shell electrons determine bonding capacity without changing nuclear charge.' },
      { chapterOrdinal: 2, title: 'Kinetic Wall Collisions', ruleSummary: 'Gas pressure rises with particle speed and collision frequency.' },
      { chapterOrdinal: 3, title: 'Limiting Reagent Conservation', ruleSummary: 'The scarcer reactant caps product molecules; excess atoms remain counted.' },
      { chapterOrdinal: 4, title: 'Activation Barrier Crossing', ruleSummary: 'A catalyst lowers activation energy E_a without shifting ΔH.' },
      { chapterOrdinal: 5, title: 'Dynamic Equilibrium Rates', ruleSummary: 'At equilibrium, forward and reverse rates match while concentrations settle.' },
      { chapterOrdinal: 6, title: 'Proton-Transfer Buffer', ruleSummary: 'Added acid/base shifts conjugate pair ratio while total species hold.' },
    ],
    evaluate(p, _ch, regimeShift) {
      const a = Math.max(0, Math.round(p.reactantA ?? 6));
      const b = Math.max(0, Math.round(p.reactantB ?? 4));
      const T = Number(p.tempK ?? 320);
      const cat = Number(p.catalyst ?? 0) > 0.5;
      const effT = regimeShift ? Math.max(T, 420) : T;
      const pairs = Math.min(a, b);
      const leftover = Math.abs(a - b);
      const ea = cat ? 28 : 48;
      const rateFrac = clamp((effT - 200) / (ea * 7), 0.05, 1);
      return {
        pairs,
        leftover,
        ea,
        rateFrac: +rateFrac.toFixed(3),
        bars: [
          { label: 'Paired Product', fraction: pairs / 12, valueText: `${pairs} mol`, role: 'stays' },
          { label: 'Unpaired Excess', fraction: leftover / 12, valueText: `${leftover} mol`, role: 'given' },
          { label: `Rate (T=${effT} K)`, fraction: rateFrac, valueText: `E_a ${ea} kJ`, role: 'moves' },
        ],
        summary: `Product = ${pairs} · Leftover = ${leftover} · T = ${effT} K · E_a = ${ea} kJ/mol`,
        invariantText: `Atoms conserved: ${a} A + ${b} B = ${pairs} AB + ${leftover} excess`,
      };
    },
  },

  bio_membrane_flux_chamber: {
    id: 'bio_membrane_flux_chamber',
    title: 'Membrane & Signal Flux Chamber',
    defaultParams: { gradient: 6, channels: 4, inhibitor: 0 },
    regimeShiftNote: 'Competitive inhibitor or osmotic shock alters flux capacity without changing gradient direction.',
    controls: [
      { key: 'gradient', label: 'Outside − Inside Gradient', min: -10, max: 12, step: 1 },
      { key: 'channels', label: 'Active Channels / Enzymes', min: 1, max: 10, step: 1 },
      { key: 'inhibitor', label: 'Inhibitor Load', min: 0, max: 5, step: 1 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Surface-Area Exchange', ruleSummary: 'Flux across a leaf or cell scales with open pore area and gradient.' },
      { chapterOrdinal: 2, title: 'Passive vs. Active Gradient', ruleSummary: 'Passive transport moves down the gradient; pumping uphill costs ATP.' },
      { chapterOrdinal: 3, title: 'Enzyme / Carrier Saturation', ruleSummary: 'Rate plateaus once every active site or protein carrier is occupied.' },
      { chapterOrdinal: 4, title: 'Proton-Gradient ATP Flux', ruleSummary: 'Chemiosmotic proton flow through ATP synthase turns gradient into ATP.' },
      { chapterOrdinal: 5, title: 'Template-Driven Synthesis', ruleSummary: 'Information flows DNA → mRNA → polypeptide via base-pair rules.' },
      { chapterOrdinal: 6, title: 'Ecosystem Trophic Flow', ruleSummary: 'Roughly 10% of energy transfers up each trophic link; the rest dissipates.' },
    ],
    evaluate(p, _ch, regimeShift) {
      const grad = Number(p.gradient ?? 6);
      const ch = Math.max(1, Number(p.channels ?? 4));
      const inh = regimeShift ? Math.max(Number(p.inhibitor ?? 0), 2) : Number(p.inhibitor ?? 0);
      const freeSites = Math.max(0.5, ch - inh * 0.6);
      const vMax = freeSites * 2.5;
      const flux = (Math.abs(grad) / (Math.abs(grad) + 3)) * vMax * (grad >= 0 ? 1 : -1);
      return {
        flux: +flux.toFixed(2),
        vMax: +vMax.toFixed(2),
        bars: [
          { label: 'Driving Gradient', fraction: clamp(Math.abs(grad) / 12, 0, 1), valueText: `${grad}`, role: 'moves' },
          { label: 'Open Sites', fraction: clamp(freeSites / 10, 0, 1), valueText: `${freeSites.toFixed(1)}`, role: 'given' },
          { label: 'Net Flux', fraction: clamp(Math.abs(flux) / 25, 0, 1), valueText: `${flux.toFixed(1)} u/s`, role: 'stays' },
        ],
        summary: `Net flux = ${flux.toFixed(1)} u/s (saturation cap ${vMax.toFixed(1)})`,
        invariantText: 'Flux plateaus at active-site saturation even if gradient keeps rising',
      };
    },
  },

  casebook_evidence_weight_board: {
    id: 'casebook_evidence_weight_board',
    title: 'Evidence & Base-Rate Balance Board',
    defaultParams: { priorPct: 20, likelihoodRatio: 4, independence: 1 },
    regimeShiftNote: 'Base rate drops 10x or duplicate source correlation collapses independence!',
    controls: [
      { key: 'priorPct', label: 'Base Rate (%)', min: 1, max: 80, step: 1 },
      { key: 'likelihoodRatio', label: 'Diagnostic LR', min: 1, max: 12, step: 1 },
      { key: 'independence', label: 'Independent Sources', min: 1, max: 4, step: 1 },
    ],
    chapterRules: [
      { chapterOrdinal: 1, title: 'Denominator Check', ruleSummary: 'Never compare numerators without checking the underlying population denominator.' },
      { chapterOrdinal: 2, title: 'Falsifying Counterexample', ruleSummary: 'One valid counter-datum breaks a universal claim immediately.' },
      { chapterOrdinal: 3, title: 'Source Independence', ruleSummary: 'Echoed copies of one origin carry weight 1, not N.' },
      { chapterOrdinal: 4, title: 'Confounder Control', ruleSummary: 'Compare rival hypotheses across the subgroup where mechanisms diverge.' },
      { chapterOrdinal: 5, title: 'Bayesian Base-Rate Update', ruleSummary: 'Posterior odds = Prior odds × Diagnostic likelihood ratio.' },
      { chapterOrdinal: 6, title: 'Incentive & Selection Audit', ruleSummary: 'Separate true skill signal from selection bias or fee-driven incentives.' },
      { chapterOrdinal: 7, title: 'Tail-Risk Boundary', ruleSummary: 'Absence of failure in mild conditions never proves safety at cold extremes.' },
      { chapterOrdinal: 8, title: 'Independent Corroboration', ruleSummary: 'Verify custodian receipts outside the operator’s own self-report.' },
      { chapterOrdinal: 9, title: 'Integrative Verdict', ruleSummary: 'Weigh base rates, provenance, confounders, and falsifying boundaries together.' },
    ],
    evaluate(p, _ch, regimeShift) {
      const priorRaw = clamp(Number(p.priorPct ?? 20), 1, 95);
      const prior = regimeShift ? Math.min(priorRaw / 100, 0.02) : priorRaw / 100;
      const lr = Math.max(1, Number(p.likelihoodRatio ?? 4));
      const indep = clamp(Math.round(p.independence ?? 1), 1, 4);
      const priorOdds = prior / (1 - prior);
      const postOdds = priorOdds * Math.pow(lr, indep === 1 ? 1 : 1 + 0.5 * (indep - 1));
      const posterior = postOdds / (1 + postOdds);
      return {
        priorPct: +(prior * 100).toFixed(1),
        posteriorPct: +(posterior * 100).toFixed(1),
        bars: [
          { label: 'Prior Base Rate', fraction: prior, valueText: `${(prior * 100).toFixed(1)}%`, role: 'given' },
          { label: 'Diagnostic Pull', fraction: clamp(lr / 12, 0, 1), valueText: `×${lr}`, role: 'moves' },
          { label: 'Posterior Weight', fraction: posterior, valueText: `${(posterior * 100).toFixed(1)}%`, role: 'stays' },
        ],
        summary: `Prior ${(prior * 100).toFixed(1)}% → Posterior ${(posterior * 100).toFixed(1)}%`,
        invariantText: 'Bayes odds rule: Posterior odds = Prior odds × Diagnostic weight',
      };
    },
  },
});

export function getSpinePreset(id) {
  return SPINE_PRESETS[id] || null;
}

export function verifySpinePresets() {
  const issues = [];
  for (const [id, preset] of Object.entries(SPINE_PRESETS)) {
    if (!preset || preset.id !== id) issues.push(`Preset id mismatch for ${id}`);
    const s1 = stepSpineModel(preset, preset.defaultParams, 1, false);
    const sShift = stepSpineModel(preset, preset.defaultParams, 1, true);
    if (!s1 || !s1.summary) issues.push(`Preset ${id} produced empty summary`);
    if (s1.summary === sShift.summary) {
      issues.push(`Preset ${id} regime shift summary unchanged from baseline`);
    }
    if (id === 'maths_dots_and_boxes') {
      const checkDots = stepSpineModel(preset, { inputDots: 36, base: 10, scaleFactor: 1 }, 1, true);
      const checkSum = checkDots.digits.reduce((acc, d, i) => acc + d * checkDots.baseUsed ** (checkDots.digits.length - 1 - i), 0);
      if (checkSum !== checkDots.total) issues.push(`maths_dots_and_boxes base-2 conservation failed: ${checkSum} != ${checkDots.total}`);
      const idempotentCheck = stepSpineModel(preset, { inputDots: 13, base: 2, scaleFactor: 2 }, 1, true);
      if (idempotentCheck.baseUsed !== 2) issues.push(`maths_dots_and_boxes regimeShift flipped base away from 2: ${idempotentCheck.baseUsed}`);
    }
    if (id === 'chem_particle_energy_chamber') {
      const a = preset.defaultParams.reactantA;
      const b = preset.defaultParams.reactantB;
      if (s1.pairs * 2 + s1.leftover !== a + b) issues.push('chem_particle_energy_chamber atom conservation failed');
    }
    if (id === 'casebook_evidence_weight_board') {
      if (!(sShift.posteriorPct < s1.posteriorPct)) issues.push('casebook_evidence_weight_board regime shift failed to drop posterior when base rate dropped');
    }
  }
  return { ok: issues.length === 0, count: Object.keys(SPINE_PRESETS).length, issues };
}
