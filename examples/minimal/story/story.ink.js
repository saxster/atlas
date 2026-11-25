// Minimal Ink-subset branching Socratic story script for RC circuit intuition.
import { parseInk } from '@saxster/atlas/story.js';

export const STORY_SOURCE = `
VAR triedFast = false

=== intro ===
# cam: overview
# lit: circuit
# set: R=2
# set: C=2
# sfx: step
A 6 V battery charges a capacitor through a resistor. Right now R = 2 kΩ and C = 2 mF, giving time constant τ = R·C = 4 s.
What happens to the charging time constant τ if we double the resistor R from 2 kΩ to 4 kΩ?
* [It halves (2 s)] -> guess_fast
* [It doubles (8 s)] -> guess_slow
* [It stays 4 s] -> guess_same

=== guess_fast ===
~ triedFast = true
# cam: resistor
# lit: resistor
# set: R=4
# sfx: alert
# check: rc_tau=help
Look at the red resistor glow: doubling R cuts the initial current I = V / R in half, so charge trickles onto the plates more slowly!
* [Aha — less current means τ = R·C doubles to 8 s] -> verify_tau

=== guess_same ===
# cam: resistor
# lit: resistor
# set: R=4
# sfx: alert
# check: rc_tau=help
If R doubles, Ohm's law forces less current to flow into the capacitor at every moment, so the capacitor takes longer to reach 63.2% of 6 V.
* [Test R = 4 kΩ on the 3D circuit] -> verify_tau

=== guess_slow ===
# cam: capacitor
# lit: capacitor
# set: R=4
# sfx: confirm
# check: rc_tau=own
Spot on! Doubling R halves the current, so τ = R·C doubles from 4 s to 8 s.
+ [Explore halving C to 1 mF instead] -> compare_cap
* [Finish diagnosis] -> wrap_up

=== verify_tau ===
# cam: capacitor
# lit: capacitor
# set: R=4
# sfx: confirm
# check: rc_tau=own
With R = 4 kΩ and C = 2 mF, τ is now 8 s. At t = τ, Vc reaches 63.2% of 6 V (3.79 V).
+ [What if we shrink C to 1 mF?] -> compare_cap
* [Wrap up] -> wrap_up

=== compare_cap ===
# cam: overview
# lit: capacitor
# set: R=4
# set: C=1
# sfx: step
Halving capacitance to C = 1 mF means half as much charge is needed to reach 6 V, bringing τ = R·C back to 4 s!
* [Finish diagnosis] -> wrap_up

=== wrap_up ===
# cam: overview
# lit: none
# sfx: coin
Summary complete: τ = R·C grows with resistance (harder to push charge) and with capacitance (more charge capacity to fill).
-> END
`;

export const COMPILED_STORY = parseInk(STORY_SOURCE);
