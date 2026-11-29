import { checks } from '@saxster/atlas/checks.js';
import { rutherfordScattering, atomIdentity, chlorineIsotopeMix } from './model.js';

const C = checks();

const headOn = rutherfordScattering(2, 5.0, 79);
const distant = rutherfordScattering(180, 5.0, 79);
C.check('Small impact parameter near Au nucleus produces back-scattering (>140 deg)', headOn.thetaDeg > 140);
C.check('Large impact parameter passes nearly straight (<15 deg)', distant.thetaDeg < 15);
C.check('Smaller impact parameter reaches closer to the gold nucleus', headOn.closestApproachFm < distant.closestApproachFm);

const c14 = atomIdentity(6, 8, 6);
C.check('6 protons is always Carbon', c14.symbol === 'C');
C.check('Mass number A = Z + N = 14', c14.A === 14);
C.check('Neutral atom when protons equal electrons', c14.charge === 0);

const oxide = atomIdentity(8, 8, 10);
C.check('8 protons is Oxygen', oxide.symbol === 'O');
C.check('8 protons and 10 electrons gives -2 charge', oxide.charge === -2);
C.check('10 electrons fill shells [2, 8, 0]', JSON.stringify(oxide.shells) === JSON.stringify([2, 8, 0]));

const cl = chlorineIsotopeMix(75.76);
C.check('Natural chlorine isotope mix yields ~35.45 u', Math.abs(cl.avgMass - 35.45) < 0.02);

C.report();
