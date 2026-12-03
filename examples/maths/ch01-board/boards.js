// Chapter 1 worked-example Byrne boards (content aligned to kym_maths/source/book/ch01.py & CONTENT_BRIEF.md).
import { lerp, clamp01, ease } from '@saxster/atlas/motion.js';
import { directedExampleModel, factorTreeModel, hcfLcmPair } from './model.js';

const D = directedExampleModel({ a: -4, b: 6, c: -3, trapStart: -3, trapDelta: -4 });
const T = factorTreeModel(84);
const P = hcfLcmPair(12, 20);

const INK = 'var(--ab-ink, #1d2422)';
const MUTED = 'var(--ab-muted, #5d6c66)';
const FAINT = 'var(--ab-faint, rgba(29,36,34,0.18))';
const GIVEN = 'var(--ab-given, #1d5b8c)';
const MOVES = 'var(--ab-moves, #c83e37)';
const STAYS = 'var(--ab-stays-fill, #e5ad16)';
const PROVEN = 'var(--ab-proven, #1e7a50)';
const SURF = 'var(--ab-surface, #fbfaf5)';
const fmtSigned = n => (n < 0 ? `−${Math.abs(n)}` : String(n));

function renderDirectedDiagram(pose) {
  const idx = pose.stepIndex;
  const u = pose.eased;
  const W = 440;
  const H = 260;
  const cy = 152;
  const ox = 220; // x = 0 on number line

  // Step 4 is the "Watch out" contrast: -3 - 4 = -7 on a zoomed -10..+10 number line
  if (idx === 4) {
    const scale = 18;
    const xOf = v => ox + v * scale;
    const xStart = xOf(D.trapStart);
    const xCur = lerp(xStart, xOf(D.trapResult), u);
    const ticks = [-10, -7, -5, -3, 0, 5, 10].map(v => {
      const x = xOf(v);
      const emph = v === D.trapStart || v === D.trapResult || v === 0;
      return `<line x1="${x}" y1="${cy - (emph ? 8 : 5)}" x2="${x}" y2="${cy + (emph ? 8 : 5)}" stroke="${emph ? INK : MUTED}" stroke-width="${emph ? 2 : 1.2}"/>` +
        `<text x="${x}" y="${cy + 24}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="${emph ? 700 : 500}" fill="${v === D.trapResult ? MOVES : (v === D.trapStart ? GIVEN : MUTED)}">${v > 0 ? `+${v}` : v}</text>`;
    }).join('');

    const hopArcs = [0, 1, 2, 3].map(h => {
      const p = clamp01(u * 4 - h);
      if (p <= 0) return '';
      const ax = xOf(D.trapStart - h);
      const bx = xOf(D.trapStart - h - 1);
      const mx = (ax + bx) / 2;
      return `<path d="M ${ax.toFixed(1)} ${cy - 8} Q ${mx.toFixed(1)} ${cy - 34} ${bx.toFixed(1)} ${cy - 8}" fill="none" stroke="${MOVES}" stroke-width="2" opacity="${(0.35 + 0.65 * p).toFixed(2)}"/>`;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Number line showing -3 minus 4 walking 4 steps left to -7">
      <text x="18" y="26" font-family="ui-monospace, monospace" font-size="11" font-weight="600" letter-spacing="1" fill="${MUTED}">SUBTRACTING: WALK LEFT (NO ABOUT-TURN)</text>
      <rect x="18" y="38" width="404" height="44" rx="8" fill="none" stroke="${STAYS}" stroke-width="1.5" stroke-dasharray="5 3"/>
      <text x="220" y="64" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="${INK}">Start at −3, walk 4 left → <tspan font-weight="700" fill="${MOVES}">−7</tspan> (never +7)</text>
      <line x1="28" y1="${cy}" x2="412" y2="${cy}" stroke="${INK}" stroke-width="2"/>
      ${ticks}
      ${hopArcs}
      <circle cx="${xStart.toFixed(1)}" cy="${cy}" r="5.5" fill="${GIVEN}" stroke="${SURF}" stroke-width="1.5"/>
      <circle cx="${xCur.toFixed(1)}" cy="${cy}" r="7" fill="${MOVES}" stroke="${INK}" stroke-width="1.5"/>
      <text x="${xCur.toFixed(1)}" y="${cy - 42}" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${MOVES}">${u > 0.85 ? '−7' : 'walking left…'}</text>
    </svg>`;
  }

  // Steps 0..3: Size first (4 -> 24 -> 8), then two 180-degree about-turns (0° -> 180° -> 360° -> +8)
  const scale = 6.8; // fits -26..+26 comfortably inside 440px
  const xOf = v => ox + v * scale;

  let lengthUnits = D.magA;
  let angleDeg = 0;
  let banner = `Start with size ${D.magA}`;
  let arc1 = 0;
  let arc2 = 0;

  if (idx === 0) {
    lengthUnits = lerp(D.magA, D.magProduct, u);
    banner = `Step 1 · Multiply the sizes: ${D.magA} × ${D.magB} = ${D.magProduct}`;
  } else if (idx === 1) {
    lengthUnits = lerp(D.magProduct, D.magFinal, u);
    banner = `Step 2 · Divide the sizes: ${D.magProduct} ÷ ${D.magC} = ${D.magFinal}`;
  } else if (idx === 2) {
    lengthUnits = D.magFinal;
    // First half: 0 -> 180°, second half: 180 -> 360°
    const firstTurn = ease(clamp01(u * 2));
    const secondTurn = ease(clamp01((u - 0.5) * 2));
    angleDeg = 180 * firstTurn + 180 * secondTurn;
    arc1 = firstTurn;
    arc2 = secondTurn;
    banner = u < 0.5
      ? `Turn 1 of 2: first minus flips arrow to −${D.magFinal}`
      : `Turn 2 of 2: second minus flips arrow back to +${D.magFinal}`;
  } else if (idx === 3) {
    lengthUnits = D.magFinal;
    angleDeg = D.totalTurnDeg;
    arc1 = 1;
    arc2 = 1;
    banner = `Finished facing forward: size ${D.magFinal}, direction + → +${D.result}`;
  }

  const rad = (angleDeg * Math.PI) / 180;
  const rPx = lengthUnits * scale;
  const tipX = ox + Math.cos(rad) * rPx;
  const tipY = cy - Math.sin(rad) * rPx;

  // Arrowhead geometry aligned to angle
  const headLen = 11;
  const hx1 = tipX - headLen * Math.cos(rad - 0.42);
  const hy1 = tipY + headLen * Math.sin(rad - 0.42);
  const hx2 = tipX - headLen * Math.cos(rad + 0.42);
  const hy2 = tipY + headLen * Math.sin(rad + 0.42);

  const ticks = [-24, -16, -8, 0, 8, 16, 24].map(v => {
    const x = xOf(v);
    const emph = v === 0 || v === D.result || (idx <= 1 && v === D.magProduct);
    return `<line x1="${x.toFixed(1)}" y1="${cy - (emph ? 8 : 5)}" x2="${x.toFixed(1)}" y2="${cy + (emph ? 8 : 5)}" stroke="${emph ? INK : MUTED}" stroke-width="${emph ? 2 : 1.2}"/>` +
      `<text x="${x.toFixed(1)}" y="${cy + 24}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="${emph ? 700 : 500}" fill="${v === D.result && idx >= 2 ? PROVEN : MUTED}" style="paint-order:stroke;stroke:${SURF};stroke-width:5px;stroke-linejoin:round">${v > 0 ? `+${v}` : fmtSigned(v)}</text>`;
  }).join('');

  // Semi-circular turn arcs showing each 180° flip around 0
  const turnR = D.magFinal * scale;
  const arcTop = arc1 > 0.02
    ? `<path d="M ${(ox + turnR).toFixed(1)} ${cy} A ${turnR.toFixed(1)} ${turnR.toFixed(1)} 0 0 0 ${(ox + turnR * Math.cos(Math.PI * arc1)).toFixed(1)} ${(cy - turnR * Math.sin(Math.PI * arc1)).toFixed(1)}" fill="none" stroke="${MOVES}" stroke-width="2.2" stroke-dasharray="5 3"/>`
    : '';
  const arcBot = arc2 > 0.02
    ? `<path d="M ${(ox - turnR).toFixed(1)} ${cy} A ${turnR.toFixed(1)} ${turnR.toFixed(1)} 0 0 0 ${(ox + turnR * Math.cos(Math.PI + Math.PI * arc2)).toFixed(1)} ${(cy - turnR * Math.sin(Math.PI + Math.PI * arc2)).toFixed(1)}" fill="none" stroke="${MOVES}" stroke-width="2.2" stroke-dasharray="5 3"/>`
    : '';

  const arrowColor = idx === 3 ? PROVEN : (idx === 2 ? MOVES : GIVEN);
  const sizeBadge = `Size stays ${Math.round(lengthUnits)}`;

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Number line animation for (-4) times 6 divided by (-3)">
    <text x="18" y="24" font-family="ui-monospace, monospace" font-size="11" font-weight="600" letter-spacing="0.8" fill="${MUTED}">${banner}</text>
    <rect x="18" y="34" width="134" height="24" rx="12" fill="none" stroke="${STAYS}" stroke-width="1.5"/>
    <text x="85" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="${INK}">${sizeBadge}</text>
    <rect x="162" y="34" width="126" height="24" rx="12" fill="none" stroke="${MOVES}" stroke-width="1.5"/>
    <text x="225" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="${MOVES}">Turn: ${Math.round(angleDeg)}°</text>
    <line x1="24" y1="${cy}" x2="416" y2="${cy}" stroke="${FAINT}" stroke-width="1.5"/>
    <line x1="24" y1="${cy}" x2="416" y2="${cy}" stroke="${INK}" stroke-width="1.8"/>
    ${ticks}
    ${arcTop}
    ${arcBot}
    ${arc1 > 0.6 ? `<text x="${ox}" y="${cy - turnR - 10}" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="600" fill="${MOVES}">1st about-turn (−)</text>` : ''}
    ${arc2 > 0.6 ? `<text x="${ox}" y="${cy + turnR + 36}" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="600" fill="${MOVES}">2nd about-turn (−)</text>` : ''}
    <line x1="${ox}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="${arrowColor}" stroke-width="4" stroke-linecap="round"/>
    <polygon points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${hx1.toFixed(1)},${hy1.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}" fill="${arrowColor}"/>
    <circle cx="${ox}" cy="${cy}" r="5" fill="${INK}"/>
  </svg>`;
}

function renderPrimeTreeDiagram(pose) {
  const idx = pose.stepIndex;
  const u = pose.eased;
  const W = 440;
  const H = 278;

  // Coordinates for 84 -> (2, 42) -> (2, 21) -> (3, 7)
  const nodes = {
    n84: { x: 180, y: 58, val: T.n, prime: false },
    p2a: { x: 108, y: 120, val: T.splits[0].left, prime: true },
    n42: { x: 252, y: 120, val: T.splits[0].right, prime: false },
    p2b: { x: 184, y: 184, val: T.splits[1].left, prime: true },
    n21: { x: 320, y: 184, val: T.splits[1].right, prime: false },
    p3:  { x: 262, y: 244, val: T.splits[2].left, prime: true },
    p7:  { x: 378, y: 244, val: T.splits[2].right, prime: true },
  };

  const edge = (a, b, p) => {
    if (p <= 0.01) return '';
    const x2 = lerp(a.x, b.x, p);
    const y2 = lerp(a.y, b.y, p);
    return `<line x1="${a.x}" y1="${a.y}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" stroke-width="2"/>`;
  };

  const nodeEl = (nd, vis, highlight = false) => {
    if (vis <= 0.01) return '';
    const r = nd.prime ? 19 : 21;
    const stroke = nd.prime ? PROVEN : (highlight ? MOVES : GIVEN);
    const fill = nd.prime ? SURF : SURF;
    const ring = nd.prime
      ? `<circle cx="${nd.x}" cy="${nd.y}" r="${r + 4}" fill="none" stroke="${PROVEN}" stroke-width="1.4" stroke-dasharray="3 2" opacity="${vis.toFixed(2)}"/>`
      : '';
    return `<g opacity="${vis.toFixed(2)}">
      ${ring}
      <circle cx="${nd.x}" cy="${nd.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${highlight ? 2.8 : 2.2}"/>
      <text x="${nd.x}" y="${nd.y + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="700" fill="${nd.prime ? PROVEN : INK}">${nd.val}</text>
    </g>`;
  };

  const s1 = idx === 0 ? u : 1;
  const s2 = idx < 1 ? 0 : (idx === 1 ? u : 1);
  const s3 = idx < 2 ? 0 : (idx === 2 ? u : 1);

  // Step 4: Show HCF & LCM of 12 and 20 side-by-side in the right margin / overlay
  if (idx === 4) {
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Prime ingredients of 12 and 20 showing HCF 4 and LCM 60">
      <text x="18" y="24" font-family="ui-monospace, monospace" font-size="11" font-weight="600" letter-spacing="0.8" fill="${MUTED}">USING PRIME INGREDIENTS FOR HCF &amp; LCM</text>
      <text x="24" y="64" font-family="Georgia, serif" font-size="16" font-weight="700" fill="${GIVEN}">12 = 2 × 2 × 3</text>
      <text x="24" y="92" font-family="Georgia, serif" font-size="16" font-weight="700" fill="${GIVEN}">20 = 2 × 2 × 5</text>
      <circle cx="158" cy="176" r="64" fill="none" stroke="${GIVEN}" stroke-width="2.2"/>
      <circle cx="236" cy="176" r="64" fill="none" stroke="${MOVES}" stroke-width="2.2"/>
      <text x="122" y="182" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${GIVEN}">3</text>
      <text x="197" y="172" text-anchor="middle" font-family="Georgia, serif" font-size="19" font-weight="700" fill="${PROVEN}">2, 2</text>
      <text x="197" y="194" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${PROVEN}">HCF = ${P.hcf}</text>
      <text x="272" y="182" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${MOVES}">5</text>
      <rect x="322" y="128" width="104" height="94" rx="8" fill="${SURF}" stroke="${STAYS}" stroke-width="1.8" opacity="${(0.3 + 0.7 * u).toFixed(2)}"/>
      <text x="374" y="152" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${MUTED}">CHECK</text>
      <text x="374" y="174" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${INK}">HCF = ${P.hcf}</text>
      <text x="374" y="194" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${INK}">LCM = ${P.lcm}</text>
      <text x="374" y="213" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${PROVEN}">${P.hcf}×${P.lcm} = ${P.hcfTimesLcm}</text>
    </svg>`;
  }

  const checkBox = idx === 3
    ? `<g opacity="${u.toFixed(2)}">
        <rect x="18" y="168" width="144" height="76" rx="8" fill="${SURF}" stroke="${PROVEN}" stroke-width="1.8"/>
        <text x="90" y="190" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${PROVEN}">ALL PRIME · CHECK</text>
        <text x="90" y="212" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-weight="700" fill="${INK}">2 × 2 × 3 × 7</text>
        <text x="90" y="232" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="${MUTED}">${T.groupedCheck.a} × ${T.groupedCheck.b} = ${T.productCheck}</text>
      </g>`
    : '';

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Prime factor tree splitting 84 into 2 times 2 times 3 times 7">
    <text x="18" y="22" font-family="ui-monospace, monospace" font-size="11" font-weight="600" letter-spacing="0.8" fill="${MUTED}">FACTOR TREE FOR ${T.n} (RINGED = PRIME)</text>
    ${edge(nodes.n84, nodes.p2a, s1)}
    ${edge(nodes.n84, nodes.n42, s1)}
    ${edge(nodes.n42, nodes.p2b, s2)}
    ${edge(nodes.n42, nodes.n21, s2)}
    ${edge(nodes.n21, nodes.p3, s3)}
    ${edge(nodes.n21, nodes.p7, s3)}
    ${nodeEl(nodes.n84, 1, idx === 0)}
    ${nodeEl(nodes.p2a, s1, false)}
    ${nodeEl(nodes.n42, s1, idx === 1)}
    ${nodeEl(nodes.p2b, s2, false)}
    ${nodeEl(nodes.n21, s2, idx === 2)}
    ${nodeEl(nodes.p3, s3, false)}
    ${nodeEl(nodes.p7, s3, false)}
    ${checkBox}
  </svg>`;
}

export const CH01_BOARDS = [
  {
    id: 'ch01-directed',
    tab: '1.1 Minus times minus',
    kicker: 'Worked example · Chapter 1.1',
    title: 'Work out (−4) × 6 ÷ (−3)',
    prompt: 'Handle the {given:sizes} first, then count the {moves:about-turns}. Every minus sign turns the arrow around.',
    diagramAlt: 'Number line with a rotating arrow illustrating size scaling and 180-degree about-turns for (−4) × 6 ÷ (−3)',
    legend: [
      { role: 'given', label: 'Sizes' },
      { role: 'moves', label: 'About-turns (−)' },
      { role: 'stays', label: 'Length stays fixed' },
      { role: 'proven', label: 'Final answer' },
    ],
    sayBack: 'Multiplying or dividing by a negative number is an {moves:about-turn}, so two of them leave you facing forward.',
    renderDiagram: renderDirectedDiagram,
    steps: [
      {
        id: 'mul-size',
        label: 'Multiply the sizes first',
        math: `{given:${D.magA} × ${D.magB}} = {given:${D.magProduct}}`,
        reason: 'Ignore the minus signs for a moment and find how long the arrow gets.',
        caption: `Start with the sizes alone: {given:${D.magA} × ${D.magB} = ${D.magProduct}}. The arrow stretches to length ${D.magProduct}.`,
        duration: 2.3,
        pause: 0.9,
      },
      {
        id: 'div-size',
        label: 'Divide the sizes',
        math: `\\frac{{given:${D.magProduct}}}{{given:${D.magC}}} = {stays:${D.magFinal}}`,
        reason: `Dividing by ${D.magC} shrinks the arrow to size ${D.magFinal}. That length now stays fixed.`,
        caption: `Next divide {given:${D.magProduct}} by {given:${D.magC}}. The arrow settles at length {stays:${D.magFinal}}.`,
        duration: 2.3,
        pause: 0.9,
      },
      {
        id: 'two-turns',
        label: 'Count the minus signs (two about-turns)',
        math: `{moves:(−1) × (−1)} = {proven:+1}   ({moves:${D.totalTurnDeg}°})`,
        reason: 'There are two minus signs: one flips you to the negatives, the second flips you forward again.',
        caption: `Now apply the {moves:two minus signs}. First about-turn faces −${D.magFinal}; second about-turn faces forward again.`,
        duration: 3.0,
        pause: 1.0,
      },
      {
        id: 'final-answer',
        label: 'Combine size and direction',
        kind: 'answer',
        math: `({moves:−}{given:${D.magA}}) × {given:${D.magB}} ÷ ({moves:−}{given:${D.magC}}) = {proven:+${D.result}}`,
        reason: `Size ${D.magFinal}, facing forward: the answer is +${D.result}.`,
        caption: `Put them together: size {stays:${D.magFinal}} facing forward gives {proven:+${D.result}}.`,
        duration: 2.0,
        pause: 1.1,
      },
      {
        id: 'mistake-walk',
        label: 'The tempting mistake: −3 − 4 is not +7',
        kind: 'mistake',
        math: `{given:${fmtSigned(D.trapStart)}} {moves:− 4} = {moves:${fmtSigned(D.trapResult)}}   (not +7)`,
        reason: 'The about-turn rule is for multiplying and dividing only. When you subtract, walk left on the number line.',
        caption: `Watch out: {given:${fmtSigned(D.trapStart)}} {moves:− 4} has no multiplying. Start at −3 and walk 4 left to {moves:${fmtSigned(D.trapResult)}}.`,
        duration: 2.8,
        pause: 1.1,
      },
    ],
  },
  {
    id: 'ch01-primes',
    tab: '1.2 Prime ingredients',
    kicker: 'Worked example · Chapter 1.2',
    title: 'Write 84 as a product of prime factors',
    prompt: 'Split {given:84} step by step until every branch ends in an unbreakable {proven:prime number}.',
    diagramAlt: 'Prime factor tree breaking 84 into 2, 2, 3, and 7, followed by HCF and LCM of 12 and 20',
    legend: [
      { role: 'given', label: 'Can still split' },
      { role: 'moves', label: 'Splitting now' },
      { role: 'proven', label: 'Prime (stops here)' },
    ],
    sayBack: 'Every whole number bigger than 1 is either {proven:prime} or built from {proven:primes} in exactly one way.',
    renderDiagram: renderPrimeTreeDiagram,
    steps: [
      {
        id: 'split-84',
        label: 'Split 84 by its smallest prime',
        math: `{given:84} = {proven:2} × {moves:42}`,
        reason: '84 is even, so 2 divides it cleanly. 2 is prime; 42 can still break.',
        caption: `Pull out a {proven:2}: {given:84} breaks into {proven:2} and {moves:42}. Ring the 2 because it cannot split further.`,
        duration: 2.2,
        pause: 0.9,
      },
      {
        id: 'split-42',
        label: 'Split 42 again',
        math: `{given:42} = {proven:2} × {moves:21}`,
        reason: '42 is still even, so pull out another 2. That leaves 21.',
        caption: `42 is even too: {given:42} splits into {proven:2} and {moves:21}.`,
        duration: 2.2,
        pause: 0.9,
      },
      {
        id: 'split-21',
        label: 'Do not stop at 21 — odd is not always prime',
        math: `{given:21} = {proven:3} × {proven:7}`,
        reason: '21 is odd, but 3 × 7 = 21. Both 3 and 7 are prime, so the tree is finished.',
        caption: `Watch the odd-number trap: {given:21} still splits into {proven:3} × {proven:7}. Now every leaf is prime.`,
        duration: 2.4,
        pause: 0.9,
      },
      {
        id: 'multiply-back',
        label: 'Collect the prime leaves and check back',
        kind: 'answer',
        math: `{given:84} = {proven:2 × 2 × 3 × 7} = {proven:2^2 × 3 × 7}`,
        reason: `Check by multiplying back: ${T.groupedCheck.a} × ${T.groupedCheck.b} = ${T.productCheck}.`,
        caption: `Read all ringed leaves: {proven:2 × 2 × 3 × 7}. Quick check: ${T.groupedCheck.a} × ${T.groupedCheck.b} = {proven:${T.productCheck}}.`,
        duration: 2.2,
        pause: 1.0,
      },
      {
        id: 'hcf-lcm-bridge',
        label: 'Why this matters: HCF & LCM of 12 and 20',
        kind: 'step',
        math: `{proven:HCF} × {stays:LCM} = {proven:${P.hcf}} × {stays:${P.lcm}} = {given:${P.product}} = 12 × 20`,
        reason: 'Shared primes (2 × 2 = 4) give the HCF; all primes in the Venn circles (3 × 2 × 2 × 5 = 60) give the LCM.',
        caption: `Prime lists unlock HCF and LCM: 12 and 20 share {proven:2 × 2 = ${P.hcf}}, and together cover {stays:${P.lcm}}.`,
        duration: 2.8,
        pause: 1.1,
      },
    ],
  },
];
