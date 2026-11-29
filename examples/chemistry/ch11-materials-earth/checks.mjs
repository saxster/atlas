import { checks } from '@saxster/atlas/checks.js';
import { lithiumIonCellState, oceanCarbonateBuffer } from './model.js';

const C = checks();

const charged = lithiumIonCellState(100, 8);
const discharged = lithiumIonCellState(0, 8);
C.check('Total lithium inventory is strictly conserved during charge/discharge', charged.atGraphite + charged.atOxide === 8);
C.check('Charged Li-ion cell has higher potential than discharged cell', charged.cellVoltageV > discharged.cellVoltageV);

const preInd = oceanCarbonateBuffer(280);
const elevated = oceanCarbonateBuffer(560);
C.check('Rising atmospheric CO2 lowers ocean surface pH (ocean acidification)', elevated.pH < preInd.pH);
C.check('Added H2CO3 consumes CO3^2- to form 2 HCO3-, reducing carbonate ion availability', elevated.carbonatePct < preInd.carbonatePct);

C.report();
