import { checks } from '@saxster/atlas/checks.js';
import { znCuTransferLedger, electrochemicalCellState, faradayElectrolysis } from './model.js';

const C = checks();

const led = znCuTransferLedger(3, 6, 6);
C.check('3 Zn -> Zn2+ events transfer 6 electrons to 3 Cu2+', led.electronsMoved === 6);
C.check('Total Zn atoms/ions conserved', led.znStrip + led.znIons === 6);
C.check('Total Cu atoms/ions conserved', led.cuIons + led.cuPlated === 6);

const galv = electrochemicalCellState(0.0);
const elec = electrochemicalCellState(1.60);
C.check('Standard Zn/Cu Daniell cell voltage is +1.10 V', Math.abs(galv.eCellStd - 1.10) < 1e-6);
C.check('External voltage > 1.10 V reverses cell into electrolytic mode', galv.netDrivingV > 0 && elec.netDrivingV < 0);

const far = faradayElectrolysis(2.0, 15, 2, 63.55);
C.check('Faraday law computes moles of electrons and plated Cu mass', far.molesElectrons > 0.018 && far.massGrams > 0.5);

C.report();
