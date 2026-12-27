// SPDX-License-Identifier: AGPL-3.0-only
// THE SWITCH for the three parts of Plan, Goals that were drawn from the year-by-year projection (js/math/projection.js,
// M9P): what each Social Security answer changes (spec F222), what a pension changes (F209), and the Life simulator
// (F233, with an inheritance as one of its events, F210). It is OFF (Dec 27 2026).
//
// Why: the house rule in test/audit.test.js ("one engine: no screen reads the unshown projection engine"). M9P is math
// no screen may show until it agrees with the lifetime engine to the dollar (tools/audit); a screen that read it would
// project a second way. The three parts were wired to it in SLAM-APP-ALL-1 and the full `npm test` caught it.
//
// What is off: only the three drawn parts. The answers themselves are still asked and kept (the Social Security pick,
// the pension boxes), the math and its tests stay (js/math/projection.js, pension.js, lifesim.js), and the events a
// person already tried in the Life simulator stay in their file (settings.lifeSim).
//
// To turn it on, one of two things has to be true first, and neither is a change to this file alone:
//   (A) the three parts are moved onto an engine screens may read: the lifetime engine (js/math/lifetime.js, which
//       has a Social Security claim, scenario blocks with a start age, an end age, a cost and an income, and the
//       earliest age work can stop), or the FI date M53 with a move (fiMoveOf in js/math/fi.js); or
//   (B) tools/audit checks M9P against the lifetime engine to the dollar, and the guard in test/audit.test.js is
//       changed in the same commit to name the screens allowed.
// `engine` is then the set of functions the parts call: { ssChoices, ssChoiceWords, pensionChange,
// pensionChangeWords, project }. No screen file imports the projection: whoever turns this on hands the engine in.
export const PLAN_PROJECTION = { on: false, engine: null };
export const planEngine = () => (PLAN_PROJECTION.on && PLAN_PROJECTION.engine ? PLAN_PROJECTION.engine : null);
