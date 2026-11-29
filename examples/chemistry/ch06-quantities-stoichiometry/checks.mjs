import { checks } from '@saxster/atlas/checks.js';
import { moleSampleBridge, haberLimitingStoichiometry, reactionYieldAccount } from './model.js';

const C = checks();

const w = moleSampleBridge(2.0, 18.015);
C.check('2.0 mol of H2O has mass 36.03 g', Math.abs(w.massGrams - 36.03) < 1e-6);

const limH2 = haberLimitingStoichiometry(2.0, 3.0);
C.check('2 N2 + 3 H2 forms 2 NH3 because 3 H2 limits extent to xi = 1', limH2.nh3Formed === 2.0);
C.check('1 mol N2 remains unreacted in excess', limH2.n2Left === 1.0);
C.check('Limiting H2 is completely consumed', limH2.h2Left === 0.0);

const y = reactionYieldAccount(50.0, 80);
C.check('80% yield of 50.0 g theoretical gives 40.0 g actual', y.actualGrams === 40.0);

C.report();
