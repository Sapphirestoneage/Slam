// SPDX-License-Identifier: AGPL-3.0-only
// Which paycheck stands for which year. My paycheck rebuilds a stub from an employer; whether that stub is the whole
// year, one part of it, or not there at all depends on what the person does and who is on the plan. The tax view
// and the paycheck page both ask here, so they never take a different view of the same plan. Pure.
import { PERIODS } from './paycheck.js?v=b047a86d';
import { couple } from '../core/picture.js?v=b047a86d';
import { isRetired } from '../core/income.js?v=b047a86d';
/** @typedef {import('../../types.js').Plan} Plan */

// Whose year one paycheck can stand for. 'none': work for yourself and no employer, so there is no paycheck to
// rebuild. 'job': the paycheck is one part of a bigger year (a partner's pay, your own business as the main work,
// or retirement income), so it gives a stub and a W-2 and the year stays with the answers. 'whole': the paycheck is the year.
/** @param {Plan} p */
export function payScope(p) {
  const a = p.a ?? {},
    works = [].concat(a.works ?? a.work ?? []),
    own = k => ['self', 'gigs'].includes(k);
  if (!works.includes('job') && works.some(own)) return 'none';
  return couple(p) || own(a.work) || isRetired(p) ? 'job' : 'whole';
}

// One paycheck as the rebuilder takes it: what the paycheck page holds, with how often, filing status and state
// from the answers. varies: the person said the pay changes (or the plan runs on a typical month). null: no pay yet.
/** @param {Plan} p */
export function stubInput(p) {
  const a = p.a ?? {},
    pay = p.pay ?? {};
  if (!(pay.gross > 0)) return null;
  return {
    ...pay,
    every: pay.every ?? (PERIODS[a.pay_every] ? a.pay_every : undefined),
    varies: pay.varies ?? a.pay_every === 'varies',
    filing: a.filing,
    place: a.state,
    stateRate: a.state_rate ?? 0,
  };
}
