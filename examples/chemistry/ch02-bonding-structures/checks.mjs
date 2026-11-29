import { checks } from '@saxster/atlas/checks.js';
import { morseBondPotential, naclBornHaber, bondPolarityState } from './model.js';

const C = checks();

const eq = morseBondPotential(74);
const compressed = morseBondPotential(45);
const separated = morseBondPotential(230);
C.check('H2 bond energy minimum is -436 kJ/mol at 74 pm', Math.abs(eq.energyKj - (-436)) < 1e-6);
C.check('Compressing below 74 pm raises potential energy sharply', compressed.energyKj > eq.energyKj);
C.check('Pulling atoms far apart approaches 0 kJ/mol', separated.energyKj > -45);

const bh = naclBornHaber(3);
C.check('Full NaCl Born-Haber cycle closes at -640 kJ/mol', bh.levelKj === -640);
C.check('Rock-salt NaCl has 6:6 octahedral coordination', bh.coordination === 6);

const h2oDipole = bondPolarityState(1.24, 'bent');
const co2Dipole = bondPolarityState(0.89, 'linear-sym');
C.check('Bent H2O has a non-zero net molecular dipole', h2oDipole.netDipoleDebye > 1.5);
C.check('Symmetric linear CO2 has zero net dipole despite polar bonds', co2Dipole.netDipoleDebye === 0);

C.report();
