import { checks } from '@saxster/atlas/checks.js';
import { alkaneHomologueState, degreeOfUnsaturation, isomerComparisonC2H6O } from './model.js';

const C = checks();

const c1 = alkaneHomologueState(1);
const c6 = alkaneHomologueState(6);
C.check('Methane has 2(1)+2 = 4 H atoms', c1.hCount === 4);
C.check('Hexane has 2(6)+2 = 14 H atoms', c6.hCount === 14);
C.check('Alkane boiling point rises with chain length due to stronger London dispersion attractions', c6.bpC > c1.bpC);

const etheneIhd = degreeOfUnsaturation(2, 4);
const ethyneIhd = degreeOfUnsaturation(2, 2);
C.check('C2H4 has 1 degree of unsaturation (1 C=C pi bond)', etheneIhd.ihd === 1);
C.check('C2H2 has 2 degrees of unsaturation (triple bond)', ethyneIhd.ihd === 2);

const iso = isomerComparisonC2H6O();
C.check('Intermolecular O-H...O hydrogen bonding raises ethanol boiling point >100 C above dimethyl ether', iso.deltaBpC > 100);

C.report();
