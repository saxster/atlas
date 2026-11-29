import { checks } from '@saxster/atlas/checks.js';
import { period2TrendState, hydrogenLineSpectrum } from './model.js';

const C = checks();

const li = period2TrendState(3);
const ne = period2TrendState(10);
C.check('Effective nuclear charge Zeff increases across Period 2 from Li to Ne', ne.zEff > li.zEff);
C.check('Atomic radius contracts across Period 2 as Zeff pulls the n=2 shell inward', ne.radiusPm < li.radiusPm);
C.check('First ionization energy generally increases across Period 2', ne.ie1Kj > li.ie1Kj);
C.check('Removing a core 1s electron from Li+ (IE2) requires a huge energy jump', li.ie2Kj > 10 * li.ie1Kj);

const hAlpha = hydrogenLineSpectrum(3, 2);
C.check('n = 3 -> 2 Balmer H-alpha transition emits ~656 nm red photon', Math.abs(hAlpha.wavelengthNm - 656.3) < 2.0);

C.report();
