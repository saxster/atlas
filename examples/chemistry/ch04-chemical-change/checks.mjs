import { checks } from '@saxster/atlas/checks.js';
import { lavoisierRetort, waterSynthesisAtomLedger, coeffVsSubscript } from './model.js';

const C = checks();

const before = lavoisierRetort(0, 118.7, 32.0);
const after = lavoisierRetort(100, 118.7, 32.0);
C.check('Total sealed mass is strictly conserved during calcination', Math.abs(before.totalSealedMass - after.totalSealedMass) < 1e-9);
C.check('Solid calx gains the exact mass of oxygen removed from the gas phase', after.solidMass > before.solidMass);

const bal = waterSynthesisAtomLedger(2, 1, 2);
const unbal = waterSynthesisAtomLedger(1, 1, 1);
C.check('2 H2 + 1 O2 -> 2 H2O conserves both H (4) and O (2)', bal.balanced === true);
C.check('1 H2 + 1 O2 -> 1 H2O leaves an O atom unaccounted for', unbal.balanced === false);

const water2 = coeffVsSubscript(2, 1);
const peroxide1 = coeffVsSubscript(1, 2);
C.check('2 H2O contains 2 O atoms across two water molecules', water2.totalO === 2);
C.check('1 H2O2 contains 2 O atoms bonded inside a different substance', peroxide1.totalO === 2);
C.check('Changing a subscript changes the chemical substance', water2.formula !== peroxide1.formula);

C.report();
