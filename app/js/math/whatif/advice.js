// SPDX-License-Identifier: AGPL-3.0-only
// The advice translator in the app: each famous money rule of the game's list (game/core/frameworks.js FW_UNLEARN,
// the one copy) read for this plan as one of six things, with one line of why. Which steps a rule fits is the
// game's own sorting (fwTranslate). Who a rule was written for, and the name of each of the six readings, is
// data/advice.json. Pure.
import { toPay, isHeavy } from '../core/picture.js?v=7736e8d6';
import { learnsToSpend } from '../retire/spendlearn.js?v=7736e8d6';
import { SECTIONS } from '../plan/map.js?v=7736e8d6';
import { factsOf, fits } from '../plan/suggest.js?v=7736e8d6';
import { waiting } from '../core/waits.js?v=7736e8d6';
import { afterWork } from '../retire/later.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// The step of the game's order for each step of the app's path (1 to 9, then 10: all done). The path's first two
// steps are both "Stop going backwards"; investing to Coast FI is "Prepay retirement"; past Coast FI the next big
// goals come first, and "Make work optional" is the plan that has its number, or has stopped work with money that
// lasts in every stretch of history on After work stops (history: data/history.json). A plan that has stopped work
// without that is read at the step its numbers put it.
const STEP = ['1', '1', '2', '3', '4', '5', '6', '6', '8', '9'],
  PATH = SECTIONS.flatMap(x => x.steps);
// The question behind each thing a rule can be about, and its name in words. While its answer is blank nobody can say
// who the rule is for ("You already own a home" to someone never asked), so the rule waits for that one answer.
const ASKS = {
  age: ['age', 'your age'],
  home: ['home', 'where you live'],
  work: ['work', 'what you do'],
  debts: ['debts', 'what you owe'],
};

// fw: { order, heads, translate } from the game's file. who: the rows of data/advice.json.
// { step, head, rows: [{ id, advice, from, who, kind, why, ask, to }], how }. Every rule gets exactly one kind. why is
// about the stage a rule was written for (at, in data/advice.json), never a fact the plan may not hold. ask and to: the
// answer a rule waits for, in words, and the question it is given on (kind "ask"), else null.
// wait: while a blank balance hides where the plan is on its path, no rule is read (a blank is never zero).
/** @param {Plan} p @param {any[]} rules */
export function readings(p, rules, who, fw, now = new Date(), history = null) {
  const heavy = toPay(p).some(isHeavy),
    mortgage = toPay(p).some(d => d.kind === 'mortgage'),
    more = { work: p.a?.work ?? null, debts: toPay(p).length > 0, heavy, mortgage, near: learnsToSpend(p) },
    facts = { ...factsOf(p, now), ...more };
  if (facts.step == null)
    return {
      wait: `Reading these rules for your plan ${facts.needs} first.`,
      step: null,
      head: null,
      rows: [],
      how: 'Each rule is read for the step of the path your plan is on. A blank amount is never counted as zero.',
    };
  const test = facts.retired && history ? afterWork(p, history, {}, now) : null,
    lasts = !!test && test.lasted === test.runs,
    step = lasts ? '9' : STEP[Math.min(facts.step, facts.retired ? 9 : 10) - 1],
    at = fw.order.indexOf(step),
    // The app's own words: "{bige}" is that step's number on the path (math/plan/map.js), "job-loss fund" its own name.
    own = text =>
      String(text ?? '')
        .replace(/\{(\w+)\}/g, (_, id) => String(PATH.indexOf(id) + 1))
        .replace(/job-loss fund/g, 'full emergency fund'),
    head = own(fw.heads[step]);
  // The answer each fact is read off, when that answer is not in yet: such a fact is not known.
  const unasked = waiting(p).includes('debt') && !facts.debts ? 'debts' : null,
    work = facts.work == null ? 'work' : null,
    blank = {
      ...{ age: facts.age == null ? 'age' : null, home: facts.home == null ? 'home' : null, work, retired: work },
      ...{ near: work ?? (facts.age == null ? 'age' : null), debts: unasked, mortgage: unasked },
    };
  const rows = rules.map(r => {
    const w = who[r.id] ?? {},
      t = fw.translate(step, [r], fw.order),
      idx = r.rightAt.map(x => fw.order.indexOf(x)),
      // A rule fits from its first step to its last, and while the plan still holds its fact (now, in advice.json).
      inside = (Math.min(...idx) <= at && at <= Math.max(...idx)) || (w.now && fits({ if: w.now }, facts)),
      // One condition the plan does not meet settles it. Else a blank one is asked for before anything is said.
      conds = Object.entries(w.if ?? {}),
      no = conds.some(([k, want]) => !blank[k] && !fits({ if: { [k]: want } }, facts)),
      [q, ask] = (!no && ASKS[conds.map(([k]) => blank[k]).find(Boolean)]) || [],
      stage = inside ? 'now' : t.before[0] ? (t.unlearn ? 'unlearn' : 'passed') : 'later',
      kind = no ? 'other' : ask ? 'ask' : stage,
      why = {
        other: w.else,
        ask: `Who this rule is for depends on ${ask}, and that is still blank.`,
        unlearn: w.unlearn ?? r.line,
        now: `Your plan is at the stage this rule was written for: ${w.at}.`,
        passed: `This rule was written for an earlier stage: ${w.at}.`,
        later: t.unlearn ? (w.unlearn ?? r.line) : `This rule was written for a later stage: ${w.at}.`,
      }[kind];
    return {
      ...{ id: r.id, advice: r.advice, from: r.from, who: w.who ?? '', kind, why: own(why) },
      ...{ ask: ask ?? null, to: ask ? `q/${q}?from=skills` : null },
    };
  });
  return {
    step,
    head,
    rows,
    how:
      `Your plan is on step ${Math.min(9, facts.step)} of its path` +
      (facts.retired
        ? `, and work has stopped. Its money ${lasts ? 'lasts' : 'does not last'} in every stretch of history tested ` +
          'on After work stops'
        : '') +
      '. In the order these rules are sorted by, that is ' +
      `\u201c${head}\u201d. A rule fits from the first step it was written for to the last: before that it is for ` +
      'later, after that it is already passed. A rule written for a life this plan does not have (who it was written for is ' +
      'SLAM\u2019s own reading) is set apart, and one that reads an answer still blank waits for it.',
  };
}
