import { checks } from '@saxster/atlas/checks.js';
import { brownianState, filtrationState, scaleBridge } from './model.js';

const C = checks();

const bCold = brownianState(275, 500);
const bHot = brownianState(350, 500);
C.check('Stokes-Einstein diffusivity increases with temperature', bHot.D > bCold.D);
C.check('RMS Brownian displacement increases with temperature', bHot.rmsUm > bCold.rmsUm);
C.check('1 um resin grain spans thousands of H2O diameters', bHot.moleculesAcrossGrain > 3000);
C.check('Temperature clamps at lower bound', brownianState(100, 500).tempK === 250);

const filt = filtrationState(200);
C.check('Suspended sand grain is retained by filter paper', filt.sandRetained === true);
C.check('Hydrated ions pass through filter paper pores', filt.ionPasses === true);
C.check('Suspended grains are orders of magnitude larger than hydrated ions', filt.selectivityRatio > 1000);

const sc = scaleBridge(-10);
C.check('10^-10 m equals 0.1 nm', Math.abs(sc.nanometers - 0.1) < 1e-9);
C.check('10^-10 m equals 100 pm', Math.abs(sc.picometers - 100) < 1e-6);

C.report();

