import { checks, near } from '@saxster/atlas/checks.js';
import { fuzzParamSamples } from '@saxster/atlas/motion.js';
import { auditStoryGraph, createStory } from '@saxster/atlas/story.js';
import { PARAM_SCHEMA, rcStateAt, tauSeconds } from './model.js';
import { COMPILED_STORY } from './story.ink.js';

const C = checks();

// 1. Audit Ink story graph for unreachable knots, dangling diverts, dead ends, # set bounds, and page/asm refs
const audit = auditStoryGraph(COMPILED_STORY, {
  paramSchema: PARAM_SCHEMA,
  pages: ['overview', 'resistor', 'capacitor'],
  assemblies: ['circuit', 'resistor', 'capacitor'],
});
C.check('story graph has zero unreachable knots, dangling diverts, dead ends, invalid # set params or # cam/# lit refs',
  audit.ok,
  `unreachable=${audit.unreachable.length} dangling=${audit.danglingDiverts.length} deadEnds=${audit.deadEnds.length} paramErr=${audit.paramErrors.length} tagErr=${audit.tagErrors.length}`);

// 2. Verify story playback reaches END cleanly and sets circuit params
{
  const st = createStory(COMPILED_STORY);
  const b0 = st.continue();
  const b1 = st.choose(1); // guess_slow -> # set R=4
  const b2 = st.choose(1); // wrap_up -> END
  C.check('story path sets R=4 and reaches END cleanly',
    b0.choices.length === 3 && b1.stageOps.set.R === 4 && b2.ended === true);
}

// 3. Fuzz all paramSchema combinations against analytical Vc(tau) = V * (1 - e^-1)
{
  const samples = fuzzParamSamples(PARAM_SCHEMA, 7, 10);
  const ok = samples.every(p => {
    const tau = tauSeconds(p);
    const s = rcStateAt(tau, p);
    return near(s.vc, p.V * (1 - Math.exp(-1)), 1e-9);
  });
  C.check('fuzzed paramSchema samples satisfy Vc(tau) = V * (1 - 1/e)', ok);
}

C.report();
