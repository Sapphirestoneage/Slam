// SPDX-License-Identifier: AGPL-3.0-only
// From a household to the FIRE sheet tab's input (js/sheet/fire.js). The numbers are the lifetime plan's own
// (lifeInputOf, the same input the Whole life screen runs), so the sheet and the screen start from one place. The
// withdrawals "from the app" are one run of js/math/lifetime.js with the way to take money out that the plan already
// has (assumptions.lifeStrategy): a way added to STRATEGIES later flows in here with no change. Pure: no DOM.
import { lifeInputOf, lifeSettingsOf, freedomOf, DEFAULTS } from './inputs.js';
import { lifetime, STRATEGIES } from '../math/lifetime.js';
import { lcEases } from '../math/lifechange.js';
import { pensionOf, pensionYear, pensionOn } from '../math/pension.js';
import { replay, shuffle } from '../math/stress.js';

// The age work stops on the sheet, and where it comes from, in words. A picked age is the person's own. Otherwise it is
// the Lifetime plan's own answer: the first age market history would have carried, or with no history data the first on
// a steady market. Only when neither works is 65 used, and the sheet says it is a starting guess.
export function fireStopOf(x, ref, hist, s, { retired = false, typed = null, fallback = 65 } = {}) {
  if (retired) return { age: x.age, note: 'Your age today: there is no pay from work on file, so the sheet starts after work.' };
  // Plan, Goals holds spending steady, so its age is this one only when the plan does too.
  const goals = (x.strategy?.id ?? 'fixed') === 'fixed' ? ', the age Plan, Goals shows' : '';
  const { smooth, safe } = freedomOf(x, ref, hist, s, false), own = safe.age != null ? `on market history it is ${safe.age}, and on a steady market ${smooth.age}` : smooth.age != null ? `on a steady market it is ${smooth.age}` : null;
  if (s.retireAge != null) return { age: Math.max(x.age, Math.round(s.retireAge)), note: `The age you picked on your Lifetime plan.${own ? ` The plan's own answer: ${own}.` : ''}` };
  if (typed != null) return { age: Math.max(x.age, Math.round(typed)), note: `The age you typed in the app.${own ? ` Your Lifetime plan's own answer: ${own}.` : ''}` };
  if (safe.age != null) return { age: safe.age, note: `Your Lifetime plan's age: it held in ${Math.round(safe.replay.success * 100)}% of market history. On a steady market it is ${smooth.age}${goals}.` };
  if (smooth.age != null) return { age: smooth.age, note: `Your Lifetime plan's age on a steady market${goals}.${hist ? ' No age up to 80 held often enough in market history.' : ''}` };
  return { age: Math.max(x.age, fallback), note: `A starting guess, not worked out: on these numbers no stopping age up to 80 makes the money last to ${x.planAge}. Change it to try one.` };
}

// c: the workbook's context (js/sheet/context.js). hist: data/history-returns.json when the caller has it (the
// replay of market history and the random markets are left out without it).
export function fireInputOf(c, { hist = null } = {}) {
  const { doc, ref, m, now } = c, mx = m.inputs, needs = [];
  if (mx.age == null) needs.push('your birth year');
  if (mx.spending == null) needs.push('what you spend');
  const held = (mx.accounts || []).filter(q => q.group === 'investment'), left = held.filter(q => q.value == null);
  if (mx.invested == null || (held.length && left.length === held.length)) needs.push('what you have invested');
  if (needs.length) return { needs };
  const s = { ...DEFAULTS, ...lifeSettingsOf(doc) };
  let built; try { built = lifeInputOf({ m, age: mx.age, filled: doc }, doc, ref, s, { now }); } catch { return { needs: ['your pay, your spending and what you have invested'] }; }
  const a = doc.assumptions || {}, stop = fireStopOf(built.x, ref, hist, s, { retired: built.retired, typed: a.fiAge ?? a.retireAge ?? null, fallback: mx.retireAge }), stopAge = stop.age, x = { ...built.x, retireAge: stopAge };
  const method = STRATEGIES.find(t => t.id === s.strategy) ?? { id: s.strategy, name: String(s.strategy) };
  let run = null; try { run = lifetime(x, ref); } catch { run = null; }
  const carried = [];
  if (hist && run) {
    try {
      const rp = replay(x, ref, hist, { stocks: s.stocks }), sh = shuffle(x, ref, hist, { stocks: s.stocks });
      if (rp.success != null) carried.push({ label: `Past stretches of market history where the money lasted (${rp.from} to ${rp.to})`, value: rp.success, fmt: 'pct', note: 'From the app: your plan replayed from every start year on record. A spreadsheet cannot replay them, so this is a value.' });
      carried.push({ label: `Random markets where the money lasted (${sh.runs.toLocaleString('en-US')} runs)`, value: sh.success, fmt: 'pct', note: 'From the app: the same years of history in a random order. A spreadsheet cannot do this, so this is a value.' });
    } catch { /* the plan could not be replayed: the rows are left out */ }
  }
  // Everything that comes in after work stops, each from its own age: your benefit, a partner's, rent, a pension. When
  // the reduced benefit is picked, both benefits are shown at the reduced share, the careful way for a one-line sheet.
  const share = x.ssCut?.payable ?? 1, cut = share < 1 ? `, at ${Math.round(share * 100)}%` : '', P = x.partner, theirs = P ? (typeof P.ss.yearly === 'function' ? P.ss.yearly(stopAge) : P.ss.yearly ?? 0) * share : 0, more = [];
  if (theirs > 0) more.push({ label: `Your partner's Social Security a year (today's dollars${cut})`, amount: theirs, age: Math.max(stopAge, x.age + P.ss.claimAge - P.age) });
  for (const b of x.blocks.filter(q => q.id === 'rent')) more.push({ label: 'Rent you collect a year', amount: b.income, age: stopAge });
  const pen = pensionOf(a, a.inflation ?? ref.presets?.inflation?.default ?? 0), penFrom = Math.max(x.age, Math.ceil(pen.startAge ?? ref.defaults?.retireAge ?? 65));
  if (pensionOn(pen) && penFrom <= x.planAge) more.push({ label: `Your pension a year (${pen.rises || !(pen.inflation > 0) ? 'today\'s dollars' : `what it buys by ${x.planAge}, as it does not rise with prices`})`, amount: pensionYear({ ...pen, startAge: penFrom }, pen.rises ? penFrom : x.planAge), age: Math.max(stopAge, penFrom) });
  return {
    stopNote: `${stop.note}${left.length ? ` ${left.map(q => q.name).join(', ')}: no balance yet, so not counted.` : ''}`, more,
    year: now.getFullYear(), age: mx.age, stopAge, lastAge: x.planAge,
    income: x.work.income || null, incomeLabel: 'Income a year, before tax', spending: mx.spending * 12, spendingAfter: x.spendingAfter,
    invested: x.start.taxable + x.start.pretax + x.start.roth,
    contributions: [{ label: 'taxed later (401(k), traditional IRA)', amount: x.work.saving.pretax }, { label: 'Roth', amount: x.work.saving.roth }, { label: 'taxable', amount: x.work.saving.taxable }],
    realReturn: x.realReturn, safeRate: mx.withdrawalRate, other: x.ss.yearly(stopAge) * share, otherAge: Math.max(stopAge, x.ss.claimAge), otherLabel: `Your Social Security a year (today's dollars${cut})`,
    method: { id: method.id, name: method.name }, rate: s.rate,
    app: run ? { from: 'app', note: `The app's lifetime plan counts income tax, the three kinds of account (taxed later, Roth, taxable), health cost and your way to take money out (${method.name}).${lcEases(x) == null ? '' : ` It also lets spending ease from age ${lcEases(x)}, which this sheet does not, so from then on the app takes out less.`}`, years: run.years.map(y => ({ age: y.age, withdrawal: y.phase === 'free' ? y.withdraw : null, balance: y.total })) } : null,
    carried,
    back: 'This tab is for trying numbers. To bring a change back into SLAM, change it on its own tab (You, Money in, Money out, Own and owe): the import reads those.',
  };
}
