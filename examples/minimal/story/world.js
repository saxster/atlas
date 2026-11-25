// 3D RC Circuit scene for the minimal `story` grammar: battery, resistor, capacitor plates, and charge meter.
import * as THREE from 'three';
import { part, box, cyl, arrow, setArrow } from '@saxster/atlas/parts.js';
import { axes, curve } from '@saxster/atlas/prims.js';
import * as M from './model.js';

export function buildWorld(E) {
  const { scene, asm } = E;
  const root = new THREE.Group();
  scene.add(root);

  part(root, box(5.4, 0.14, 3.0), { tone: 'lo', pal: 'board', pos: [0, -0.1, 0], name: 'Circuit board' });

  const circuit = asm('circuit', root, { title: 'RC Loop', sub: 'battery, resistor, and parallel-plate capacitor' });
  const resistor = asm('resistor', root, { title: 'Resistor R', sub: 'limits current I = (V − Vc) / R' });
  const capacitor = asm('capacitor', root, { title: 'Capacitor C', sub: 'stores charge Q = C·Vc' });

  // Battery & traces
  part(circuit, cyl(0.22, 0.72, 24), { pal: 'ink', tone: 'hi', pos: [-1.8, 0.36, 0], name: 'Battery' });
  part(circuit, box(3.6, 0.04, 0.08), { pal: 'dark', tone: 'mid', pos: [0, 0.02, -0.9], name: 'Top rail' });
  part(circuit, box(3.6, 0.04, 0.08), { pal: 'dark', tone: 'mid', pos: [0, 0.02, 0.9], name: 'Return rail' });

  // Resistor block (scaled slightly with R)
  const resBody = part(resistor, box(0.95, 0.34, 0.34), { pal: 'red', tone: 'hi', pos: [-0.2, 0.2, -0.9], name: 'Resistor body' });

  // Parallel capacitor plates + glow charge bar
  const plateL = part(capacitor, box(0.08, 0.78, 0.88), { pal: 'blue', tone: 'hi', pos: [1.55, 0.42, 0], name: 'Plate +' });
  const plateR = part(capacitor, box(0.08, 0.78, 0.88), { pal: 'blue', tone: 'mid', pos: [1.85, 0.42, 0], name: 'Plate −' });
  const chargeCol = part(capacitor, box(0.18, 0.7, 0.56), { pal: 'ochre', tone: 'hi', pos: [1.7, 0.38, 0], name: 'Stored charge' });

  const curArrow = arrow(circuit, 'blue', { r: 0.024, head: 0.14, headR: 0.07, name: 'Current I' });

  const A = axes(root, { x: [0, 12], y: [0, 12], size: [2.6, 1.4], at: [-1.3, 0.12, 0.25], ticks: 3, grid: true, names: { x: 't (s)', y: 'Vc (V)' } });
  const vcCurve = curve(circuit, u => [u * 12, 0], { t: [0, 1], axes: A, radius: 0.014, color: 'red', name: 'Vc(t)' });

  function update(state) {
    const rScale = 0.75 + (state.R / 10) * 0.65;
    resBody.scale.set(rScale, 1, 1);
    const gap = Math.max(0.12, 0.42 - (state.C / 10) * 0.26);
    plateL.position.x = 1.7 - gap * 0.5;
    plateR.position.x = 1.7 + gap * 0.5;
    const fill = Math.max(0.04, state.vc / Math.max(1, state.V));
    chargeCol.scale.set(1, fill, 1);
    chargeCol.position.y = 0.04 + fill * 0.35;

    const iLen = Math.min(1.1, Math.max(0.05, state.currentMa * 0.22));
    setArrow(curArrow, new THREE.Vector3(-1.3, 0.14, -0.9), new THREE.Vector3(iLen, 0, 0));

    vcCurve.update(u => {
      const t = u * 12;
      return [t, M.rcStateAt(t, state).vc];
    });
  }

  return { update, labels: [...A.labels] };
}
