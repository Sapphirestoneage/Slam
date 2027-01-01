// SPDX-License-Identifier: AGPL-3.0-only
// The map: the road as layers of data. Sections hold steps (done, here or ahead); a step holds its numbers, its math
// and the questions that feed it; between the steps sit the stops (goals) and the saved life changes, each where its
// date puts it. A life change that takes cash and investments down is a step back, with the month they are back.
// A stop has three ways there (RULES WAYS), each with its price and date. `moved` says what moved between two maps.
// The steps themselves are math/today/today.js pathView. Pure.
import { RULES, WAYS } from '../core/rules.js?v=3ab1b293';
import { pathView, allDone } from '../today/today.js?v=3ab1b293';
import { forecast, monthsUntil, thisMonth } from './forecast.js?v=3ab1b293';
import { everyGoal, wayOf, paidFrom } from './goalplans.js?v=3ab1b293';
import { leftOver, bigE, littleE, val } from '../core/picture.js?v=3ab1b293';
import { retirement } from '../retire/retire.js?v=3ab1b293';
import { EFFECTS } from '../whatif/sims.js?v=3ab1b293';
import { notCounted, gapFirst } from '../core/waits.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { steps as asked, answered, laterLevels } from '../../flow.js?v=3ab1b293';
import { money, pct, cap, monthYear, addMonths, months as span } from '../core/fmt.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// The four sections of the road, in order, and the steps each one holds.
const sec = (id, name, sub, steps) => ({ id, name, sub, steps: steps.split(' ') });
export const SECTIONS = [
  sec('steady', 'Steady', 'The month works and a starter emergency fund is in place', 'cover littlee match'),
  sec('clear', 'Clear', 'No high-interest debt, and a full emergency fund', 'heavy bige'),
  sec('grow', 'Grow', 'Investing until the money can carry itself', 'invest quiet coast'),
  sec('free', 'Free', 'Work is a choice', 'fi'),
];
// The top layer, from the steps alone (pathView, or the copy a share link shows): each section with how many steps
// it spans, how many are done, and whether you are in it. Counted by place: "Any job will do" and "Saving can stop" change
// places in some plans (math/today/path.js), inside one section.
export function topLayer(view) {
  const cur = view.find(s => s.state === 'now') ?? view.find(s => s.state === 'unknown') ?? null;
  let at = 0;
  return SECTIONS.map(sec => {
    const mine = view.slice(at, (at += sec.steps.length)),
      done = mine.filter(s => s.state === 'done').length,
      counted = mine.filter(s => !['skip', 'later'].includes(s.state)).length;
    // skip: none of its steps apply (someone already retired has no saving-up steps).
    const state = mine.includes(cur) ? 'here' : !counted ? 'skip' : done >= counted ? 'done' : 'ahead',
      WORD = { here: 'You are here', skip: 'Doesn\u2019t apply', done: 'Done' };
    return {
      ...sec,
      span: mine.length,
      done,
      of: mine.length,
      state,
      word: WORD[state] ?? `${done} of ${mine.length} done`,
    };
  });
}
// Which blank lines a step waits for (math/core/waits.js), so each can be opened on its own line.
const LIST_OF = { littlee: 'accounts', bige: 'accounts', heavy: 'debts' };

// The math behind a step, in one sentence, from the function that owns the number. ret(): what the four last steps
// share (math/retire/retire.js). The two whose amount goes up each year say that first. The match has none, and neither has a
// step that does not apply.
const HOWS = {
  cover: (p, now) => leftOver(thisMonth(p, now)).how,
  littlee: p =>
    `A starter emergency fund is ${money(littleE(p))}: ${money(RULES.littleE)}, or your highest deductible when ` +
    'that is less. Cash above what your main account keeps for the month counts toward it.',
  heavy: () =>
    `Debt at ${pct(RULES.heavyApr)} and up. Every debt gets its minimum, and what is left over each month goes to ` +
    'the highest rate first.',
  bige: p => bigE(p).how,
};
const howOf = (p, s, ret, now) => {
  if (s.id === 'match' || s.state === 'skip') return '';
  const own = HOWS[s.id]?.(p, now);
  if (own != null) return own;
  const { how, [`${s.id}How`]: first } = ret();
  return first ? `${first} ${how.replace(` ${first}`, '')}` : how;
};

// A date as months from now and in words, for a step: null when it has no date.
const until = (d, now) => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
function monthsOf(p, s, now) {
  const age = val(p, 'age');
  return s.when ? until(s.when, now) : s.age != null && age != null ? Math.round((s.age - age) * 12) : null;
}

// One goal as a stop on the map. by: the month its money is in place, or the date it is wanted while it has none.
const stopOf = (p, now) => g => ({
  id: g.id,
  kind: 'stop',
  name: cap(g.name),
  m: g.side === 'after' ? null : g.at,
  by: `${g.side === 'after' ? 'at' : g.at == null ? 'wanted by' : 'by'} ${g.by}`,
  side: g.side,
  tag: g.tag,
  priceSay: g.priceSay,
  // Why the price is not the one typed: what such a price does by the goal's date (math/plan/rises.js).
  rise: g.price === g.rise.today ? null : g.rise.short,
  say:
    g.side === 'after'
      ? `${money(g.price - g.help)} at ${g.by}, ${paidFrom(p, now)}`
      : g.at == null
        ? `${money(g.price)}: ${g.undated}`
        : `${money(g.price)} by ${g.by}: ${g.each}`,
});

// The saved life changes, each as a step on the map. The whole plan is run twice, with the change and without it.
// back: cash and investments together dip under where they stood the month the change began; recover: the first
// month they are back to that level (the planner's "time to recover").
const HOW = 'The whole plan run month by month, with this change and without it.';
/** @param {Plan} p @returns {any[]} */
export function lifeEvents(p, now = new Date()) {
  const list = p.stretches ?? [],
    needs = notCounted(p).needs('fi'),
    gap = gapFirst(p, now), // short each month: the money never comes back up by itself, so there is no month to name
    fc = list.length ? forecast(p, now) : null;
  return /** @type {any[]} */ (list).map(s => {
    const m = Math.max(0, monthsUntil(s.start, now)),
      base = { id: s.id, kind: 'event', name: s.title ?? 'A life change', m, from: monthYear(addMonths(now, m)) };
    if (!fc || needs || gap)
      return {
        ...base,
        wait: true,
        undated: needs ?? gap,
        say: needs
          ? `The date you recover ${needs} first.`
          : gap
            ? `The date you recover shows ${gap}.`
            : 'Shows once age, spending and what you have are in.',
        how: 'A blank amount is never counted as zero.',
      };
    const without = forecast({ ...p, stretches: list.filter(x => x !== s) }, now),
      at = Math.min(m, fc.liquid.length - 1),
      level = fc.liquid[at],
      after = fc.liquid.slice(at + 1),
      low = Math.min(level, ...after),
      lowAt = at + 1 + after.indexOf(low),
      // What the plan dips by without this change (a goal paid in cash does that on its own): only a deeper dip is
      // this change's step back.
      own = without ? without.liquid[at] - Math.min(...without.liquid.slice(at)) : 0,
      back = level - low > own + 0.5,
      upAt = back ? fc.liquid.findIndex((v, i) => i > lowAt && v >= level) : -1,
      recover = upAt > 0 ? upAt : null,
      // How far work being optional moved, in months (null: one of the two runs never gets there in view).
      late = fc.fiAt == null || without?.fiAt == null ? null : fc.fiAt - without.fiAt;
    // Already retired: no date to recover by. What matters is how long the money lasts, with and without.
    const ends = f => f?.liquid.findIndex(v => v <= 0) ?? -1,
      [to, was] = [fc, without].map(f =>
        ends(f) > 0 ? `to about ${monthYear(addMonths(now, ends(f)))}` : 'past the years in view'
      ),
      same = to === was ? ', the same as without it' : ` (without it: ${was})`;
    if (isRetired(p))
      return {
        ...base,
        wait: false,
        back: to !== was,
        lasts: `lasts ${to}`,
        say: `Your money lasts ${to}${same}.`,
        how: HOW,
      };
    const fi =
      late == null ? '' : late ? ` Work optional: ${span(Math.abs(late))} ${late > 0 ? 'later' : 'sooner'}.` : '';
    return {
      ...base,
      wait: false,
      back,
      dip: back ? Math.round(level - low) : 0,
      recover,
      recoverBy: recover == null ? null : monthYear(addMonths(now, recover)),
      late,
      say: !back
        ? own > 0.5
          ? 'Your cash and investments go down in these months with or without this change, so it has no date ' +
            `of its own to recover by.${fi}`
          : `No step back: your cash and investments do not dip under where they stand in ${base.from}.${fi}`
        : recover == null
          ? `A step back of ${money(level - low)}. Getting back to where you were is not in view yet.${fi}`
          : `A step back of ${money(level - low)}. You are back to where you were by ` +
            `${monthYear(addMonths(now, recover))}, ${span(recover - m)} after it starts.${fi}`,
      how:
        `${HOW} In ${base.from} your cash and ` +
        `investments are ${money(level)}. ` +
        (back ? `Their lowest point after that is ${money(low)}, in ${monthYear(addMonths(now, lowAt))}. ` : '') +
        'Recovered means back to that first amount, in today\u2019s dollars.',
    };
  });
}

// The map. data: data/questions.json, for the questions behind each step (left out: no questions are listed).
/** @param {Plan} p */
export function map(p, now = new Date(), data = null) {
  const view = /** @type {any[]} */ (pathView(p, now)),
    nc = notCounted(p),
    cur = view.find(s => s.state === 'now') ?? view.find(s => s.state === 'unknown') ?? null,
    every = data ? [1, ...laterLevels(data)].flatMap(l => asked(p, data, l)) : [],
    goals = everyGoal(p, now),
    between = [...goals.filter(g => g.side === 'before').map(stopOf(p, now)), ...lifeEvents(p, now)].sort(
      (a, b) => (a.m ?? Infinity) - (b.m ?? Infinity)
    );
  // The four last steps share one sum: worked out once, when first asked for.
  let said = null;
  const retHow = () => (said ??= retirement(p, now));
  const steps = view.map((s, i) => {
    const lit = s.state === 'done' ? 'done' : s === cur ? 'here' : 'ahead',
      // data.feeds: the questions whose answers feed each step. Only the ones this person is asked show.
      asks = (data?.feeds?.[s.id] ?? [])
        .map(key => every.find(x => x.key === key))
        .filter(Boolean)
        // A list with a line on it has an answer, also when nobody tapped "Done" there.
        .map(x => ({ key: x.key, ask: x.ask, answered: answered(x, p) || !!p[x.q?.list ?? x.key]?.length, at: null }));
    // A step that waits for a blank balance: each blank line is a question of its own, opened on that line. The step
    // you are on waits too when its number is not known because a line it reads is blank (state "unknown").
    const waiting = s.waits || (lit === 'here' && s.state === 'unknown'),
      blanks = waiting ? nc.lines.filter(l => !LIST_OF[s.id] || l.list === LIST_OF[s.id]) : [];
    return {
      ...s,
      no: i + 1,
      lit,
      m: lit === 'done' ? -1 : monthsOf(p, s, now),
      numbers: [
        s.have != null && s.need > 0 ? { label: 'So far', value: money(s.have) } : null,
        s.have != null && s.need > 0 ? { label: s.today ? 'Enough today' : 'Target', value: money(s.need) } : null,
        s.figure && !(s.have != null && s.need > 0) ? { label: 'Where it stands', value: s.figure } : null,
        { label: 'When', value: s.whenText || 'No date yet' },
      ].filter(Boolean),
      how: howOf(p, s, retHow, now),
      asks: [
        ...blanks.map(l => ({ key: l.list, ask: `The amount for ${l.label}`, answered: false, at: l.id })),
        ...asks,
      ],
      before: [],
    };
  });
  // Each stop and life change sits before the first step still ahead that is not known to come sooner (the step you
  // are on counts as sooner unless its own date is later). With no such step it sits before the last one, so
  // nothing dated falls off the map.
  const open = steps.filter(s => s.lit !== 'done' && !['skip', 'later', 'hold'].includes(s.state)),
    later = (s, x) =>
      s.lit === 'here' ? s.m != null && s.m > (x.m ?? Infinity) : s.m == null || s.m > (x.m ?? Infinity);
  for (const x of between) (open.find(s => later(s, x)) ?? open.at(-1) ?? steps.at(-1)).before.push(x);
  const sections = topLayer(view).map(sec => {
    const mine = steps.filter(s => sec.steps.includes(s.id));
    return { ...sec, steps: mine, stops: mine.reduce((n, s) => n + s.before.length, 0) };
  });
  return {
    sections,
    here: cur?.id ?? null,
    line: cur ? `You are on step ${view.indexOf(cur) + 1} of ${view.length}: ${cur.said ?? cur.act}.` : allDone(p, now),
    // Goals after work stops come after the last step: the retirement money pays them.
    after: goals.filter(g => g.side === 'after').map(stopOf(p, now)),
  };
}

// Three ways to a stop (RULES WAYS), each with its price and date: { rows, how }. A goal before work stops: the plan
// run with the goal at that price, for its monthly amount and date, and when the usual amount would be there. A goal
// after work stops keeps its age. A life change: the plan run with its costs at each share, for the month you
// recover. rows is empty for a change that costs nothing (a raise).
/** @param {Plan} p */
export function stopWays(p, id, now = new Date()) {
  const g = everyGoal(p, now).find(x => x.id === id),
    s = /** @type {any[]} */ (p.stretches ?? []).find(x => x.id === id),
    picked = wayOf(p, id).id,
    row = (w, more) => ({ id: w.id, name: w.name, share: w.share, note: w.say, picked: w.id === picked, ...more }),
    shares = WAYS.map(w => `${w.name} is ${pct(w.share)} of the usual price`).join(', '),
    how = `${shares}. These shares are SLAM\u2019s own guess, not a quote: the real price is the one you find.`,
    done = rows => ({ rows, how: `${how} ${rows.map(r => `${r.name}: ${r.say}`).join(' ')}` });
  if (g) {
    const at = w => {
        const q = { ...p, life: { ...p.life, ways: { ...p.life?.ways, [id]: w } } };
        return everyGoal(q, now).find(x => x.id === id);
      },
      pace = at('usual').put; // the usual monthly amount (math/plan/goalplans.js)
    return done(
      WAYS.map(w => {
        const o = at(w.id),
          price = o.price;
        if (g.side === 'after')
          return row(w, { price, by: g.by, say: `${money(price)} at ${g.by}, ${paidFrom(p, now)}.` });
        if (o.at == null) return row(w, { price, m: null, by: cap(o.undated), say: `${money(price)}: ${o.undated}.` });
        const need = Math.max(0, price - o.help - o.mine),
          monthly = o.put,
          m = o.fits && pace > 0 ? o.starts + Math.ceil(need / pace) : o.at,
          by = monthYear(addMonths(now, m)),
          // The plan keeps the goal's own date, so that date leads; the usual pace is the other way to pay for it.
          say =
            `${money(price)} by ${o.by} at ${o.each}.` +
            (monthly === pace || !o.fits ? '' : ` At ${money(pace)} a month, the usual pace, it is there ${by}.`);
        return row(w, { price, m, by, monthly, say });
      })
    );
  }
  const usual = s ? eventCost(p, s) : 0;
  if (!usual) return { rows: [], how: '' };
  return done(
    WAYS.map(w => {
      const q = { ...p, life: { ...p.life, ways: { ...p.life?.ways, [id]: w.id } } },
        e = lifeEvents(q, now).find(x => x.id === id),
        price = Math.round(usual * w.share),
        back = !e?.back ? 'No step back' : e.recoverBy ? `back by ${e.recoverBy}` : 'Not in view yet',
        by = e?.lasts || (e?.wait ? cap(e.undated ?? 'needs amounts') : back);
      return row(w, { price, m: e?.recover ?? null, by, say: `${money(price)} in its first year. ${e?.say ?? ''}` });
    })
  );
}
// What a life change costs in its first year at the usual price: what it takes once, plus what it adds each month
// for the months of that year it covers. Money it brings in is not a cost.
/** @param {Plan} p */
export const eventCost = (p, s) =>
  (EFFECTS[s.sim]?.(p, s.x) ?? []).reduce(
    (sum, e) =>
      sum +
      Math.max(0, e.once ?? 0) +
      ((e.after ?? 0) < 12
        ? Math.max(0, e.spend ?? 0) * Math.max(0, Math.min(12 - (e.after ?? 0), e.months ?? 12))
        : 0),
    0
  );

// What moved between two maps, in plain words: which step, which date, by how much. [] when nothing moved.
export function moved(before, after) {
  const flat = m => m.sections.flatMap(s => s.steps),
    was = flat(before),
    out = [],
    when = d => `${span(Math.abs(d))} ${d < 0 ? 'sooner' : 'later'}`;
  if (before.here !== after.here) out.push({ id: 'here', say: `You are here moved. ${after.line}` });
  for (const s of flat(after)) {
    const o = was.find(x => x.id === s.id),
      name = `Step ${s.no}, ${s.sub ?? s.name}`; // the plain words ("Any job will do"), the name every screen leads with
    if (!o) continue;
    if (o.lit !== s.lit && (o.lit === 'done' || s.lit === 'done'))
      out.push({ id: s.id, say: s.lit === 'done' ? `${name}: done.` : `${name}: open again.` });
    else if (o.m != null && s.m != null && o.m !== s.m && s.lit !== 'done')
      out.push({ id: s.id, m: s.m - o.m, say: `${name}: ${s.whenText}, ${when(s.m - o.m)} (it was ${o.whenText}).` });
    else if (o.whenText !== s.whenText && s.lit !== 'done')
      out.push({
        id: s.id,
        say: `${name}: now \u201c${s.whenText || 'no date'}\u201d (it was \u201c${o.whenText || 'no date'}\u201d).`,
      });
    else if (o.figure !== s.figure && s.figure && s.lit !== 'done')
      out.push({ id: s.id, say: `${name}: now ${s.figure}.` });
  }
  const stops = m => [...flat(m).flatMap(s => s.before), ...m.after];
  for (const x of stops(after)) {
    const o = stops(before).find(y => y.id === x.id);
    if (!o) out.push({ id: x.id, say: `Added to your map: ${x.name}. ${x.say}` });
    else if (o.say !== x.say) out.push({ id: x.id, say: `${x.name}: ${x.say}` });
  }
  for (const o of stops(before))
    if (!stops(after).some(x => x.id === o.id)) out.push({ id: o.id, say: `Off your map: ${o.name}.` });
  return out;
}
