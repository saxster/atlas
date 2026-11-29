import { checks } from '@saxster/atlas/checks.js';
import { bondEnthalpyLedger, arrheniusBarrier, dynamicEquilibriumState } from './model.js';

const C = checks();

const exo = bondEnthalpyLedger(1370, 1852);
C.check('2 H2 + O2 -> 2 H2O bond ledger gives Delta H = -482 kJ/mol', exo.deltaHKj === -482);

const uncat = arrheniusBarrier(75, 298, false);
const cat = arrheniusBarrier(75, 298, true);
C.check('Catalyst lowers effective activation barrier Ea', cat.effectiveEa < uncat.effectiveEa);
C.check('Lowering Ea increases reactive Boltzmann fraction and rate', cat.relativeRate > uncat.relativeRate);

const eq = dynamicEquilibriumState(1.2, 0.6, 1.0, 0.0);
C.check('At dynamic equilibrium forward rate equals reverse rate', Math.abs(eq.forwardRateEq - eq.reverseRateEq) < 1e-9);
C.check('Equilibrium concentration ratio [B]/[A] equals Keq = kf/kr', Math.abs(eq.bEq / eq.aEq - eq.Keq) < 1e-9);

C.report();
