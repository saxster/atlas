import { checks } from '@saxster/atlas/checks.js';
import { waterStateAtHeat, idealGasPiston, solutionMolarity } from './model.js';

const C = checks();

const melt = waterStateAtHeat(200);
const boil = waterStateAtHeat(1500);
C.check('During melting plateau temperature remains constant at 0 C', melt.tempC === 0);
C.check('During boiling plateau temperature remains constant at 100 C', boil.tempC === 100);

const g1 = idealGasPiston(2.0, 300, 0.1);
const g2 = idealGasPiston(1.0, 300, 0.1);
C.check('Halving gas volume at constant T doubles pressure (Boyle)', Math.abs(g2.pressureAtm - 2 * g1.pressureAtm) < 1e-6);

const sol = solutionMolarity(0.5, 0.25);
C.check('0.5 mol in 0.25 L equals 2.0 M', sol.molarity === 2.0);

C.report();
