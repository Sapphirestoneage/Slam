// SPDX-License-Identifier: AGPL-3.0-only
// The plan as a spreadsheet. Lays the plan out as rows: a number the person gave is a plain value they can change,
// and a number worked out from others is a live formula on those cells, so the file keeps working after it leaves
// the app. What a spreadsheet cannot follow (the month-by-month forecast, the replay of market history, the tax
// tables) is carried as a value with a note that says so. Returns plain data for the one export engine both apps
// share (js/sheet/planbook.js): { at, fire, rows, tabs }. Pure.
import { RULES, RETIRE_SPEND, ACCOUNT_KINDS, DEBT_KINDS, GONE, needKeys, ownNeeds } from '../core/rules.js?v=3f1b98be';
import {
  val,
  both,
  takeHome,
  spending,
  minimums,
  bucket,
  realDebts,
  bareDebts,
  business,
} from '../core/picture.js?v=3f1b98be';
import { moveOut } from '../core/edges.js?v=3f1b98be';
import { healthPile } from '../retire/after.js?v=3f1b98be';
import { returnOf, drawOf } from '../retire/retire.js?v=3f1b98be';
import { forecast } from '../plan/forecast.js?v=3f1b98be';
import { needsOf } from '../retire/fi.js?v=3f1b98be';
import { ownHealth } from '../retire/later.js?v=3f1b98be';
import { taxes } from '../tax/tax.js?v=3f1b98be';
import { learned, GROUPS } from '../money/actual.js?v=3f1b98be';
import { joy } from '../money/joy.js?v=3f1b98be';
import { itemName } from '../../flow.js?v=3f1b98be';
import { labelOf } from '../core/flow.js?v=3f1b98be';
import { isRetired } from '../core/income.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

const METHOD = { steady: ['fixed_real', 'The same every year'], guard: ['guardrails', 'Guardrails'] };

// test: the result of afterWork (js/math/retire/later.js) when the screen has it, for the rows about life after work.
/** @param {Plan} p */
export function book(p, { test = null } = {}, now = new Date()) {
  const rows = [],
    at = {};
  // The header is row 1 of the tab, so the row just added is at rows.length + 1. Values sit in column C.
  // id names the row in the file's last column, so a changed sheet finds its way back (math/people/bookin.js). to says
  // where a changed number goes in the plan; a row with no to is never brought in. shape: how it reads there.
  const add = (key, row) => {
    rows.push(key ? { id: key, ...row } : row);
    if (key) at[key] = `C${rows.length + 1}`;
  };
  const section = name => add(null, { section: name }),
    input = (key, label, v, note, to, more) => add(key, { label, v: v ?? 0, note, to, ...more }),
    carried = (key, label, v, note) => add(key, { label, v, carried: true, note }),
    calc = (key, label, f, v, words, note) => add(key, { label, f: `=${f}`, v, words, note }),
    range = keys => (keys.length ? `SUM(${at[keys[0]]}:${at[keys.at(-1)]})` : '0');

  // ---- A month of money
  const a = p.a ?? {},
    home = takeHome(p).v ?? 0,
    spend = spending(p).v ?? 0,
    owed = minimums(p).v ?? 0,
    ret = both(p, 'retire_monthly'),
    match = both(p, 'match_amt'),
    left = home - spend - owed;
  section('A month of money');
  input('home', 'Take-home pay', home);
  for (const [k, name] of GROUPS) input(k, name, val(p, k), undefined, `a:${k}`);
  input('yearly', 'Costs that come once or twice a year (a year of them)', val(p, 'yearly'), undefined, 'a:yearly');
  calc(
    'spend',
    'Spending a month',
    `${range(GROUPS.map(g => g[0]))}+ROUND(${at.yearly}/12,0)`,
    spend - (a.adj_out ?? 0),
    'The five groups, plus a twelfth of the yearly costs'
  );
  input('owed', 'Debt payments a month', owed, 'The minimums of the debts below.');
  calc(
    'left',
    'Left over a month',
    `${at.home}-${at.spend}-${at.owed}`,
    left,
    'Take-home less spending less debt payments'
  );
  // With two people these two rows hold both, so only one person's number comes back from a sheet.
  const one = k => (val(p, `p_${k}`) && p.a?.couple === 'yes' ? undefined : `a:${k}`);
  input('ret', 'Retirement, taken from pay', ret, undefined, one('retire_monthly'));
  input('match', 'Employer match', match, undefined, one('match_amt'));
  calc(
    'rate',
    'Savings rate',
    `(${at.ret}+${at.match}+MAX(0,${at.left}))/(${at.home}+${at.ret}+${at.match})`,
    home + ret + match > 0 ? (ret + match + Math.max(0, left)) / (home + ret + match) : 0,
    'What is saved, out of take-home plus what goes to retirement'
  );

  // ---- What you own and owe
  const live = list => (p[list] ?? []).filter(x => !x.biz && !GONE.includes(x.status)),
    accounts = live('accounts'),
    // A line with no amount is in the file too, as a cell to type in: its note says it is not counted yet.
    blank = 'No amount yet: not counted until you type it here',
    debts = [...realDebts(p), ...bareDebts(p)],
    own = accounts.reduce((n, x) => n + (x.bal ?? 0), 0),
    owe = debts.reduce((n, d) => n + (d.bal ?? 0), 0),
    biz = business(p);
  section('What you own');
  const line = (list, x) => ({ id: `${list}.${x.id}` });
  accounts.forEach((x, i) =>
    input(
      `acct${i}`,
      itemName(x, ACCOUNT_KINDS),
      x.bal ?? 0,
      x.bal == null ? blank : ACCOUNT_KINDS[x.kind]?.name,
      `accounts:${x.id}:bal`,
      line('accounts', x)
    )
  );
  calc('own', 'All you own', range(accounts.map((_, i) => `acct${i}`)), own, 'The accounts above, added up');
  section('What you owe');
  debts.forEach((d, i) =>
    input(
      `debt${i}`,
      labelOf(d),
      d.bal,
      d.bal == null ? blank : DEBT_KINDS[d.kind]?.name,
      `debts:${d.id}:bal`,
      line('debts', d)
    )
  );
  calc('owe', 'All you owe', range(debts.map((_, i) => `debt${i}`)), owe, 'The debts above, added up');
  if (biz.any)
    carried('biz', 'Your business, what it has less what it owes', biz.net, 'From the business lines in the app.');
  calc(
    'worth',
    'Net worth',
    `${at.own}-${at.owe}${biz.any ? `+${at.biz}` : ''}`,
    own - owe + (biz.any ? biz.net : 0),
    'Own less owe'
  );

  // ---- When work is optional
  const age = val(p, 'age') ?? 0,
    stop = val(p, 'retire_age') ?? RULES.retireAge,
    factor = RETIRE_SPEND[a.ret_spend] ?? 1,
    draw = drawOf(p),
    grow = returnOf(p),
    invested = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
    moving = moveOut(p)?.more ?? 0, // a place of your own, for someone about to move out
    after = (spend + moving) * 12 * factor,
    fat = Math.max(RULES.fatFi, p.later?.fat ?? RULES.fatFi),
    n = Math.max(0, stop - age) * 12,
    g = (1 + grow / 12) ** n,
    fc = forecast(p, now);
  section('When work is optional');
  input('age', 'Your age', age, undefined, 'a:age', { shape: 'age' });
  input('stop', 'The age you would like work to be optional', stop, undefined, 'a:retire_age', { shape: 'age' });
  input('factor', 'Spending after work stops, as a share of now', factor);
  input(
    'draw',
    'The share of your investments you take each year',
    draw,
    '4% is the classic rule.',
    'assume:withdrawal',
    { shape: 'rate' }
  );
  input('grow', 'Growth a year, after inflation', grow, undefined, 'assume:realReturn', { shape: 'rate' });
  input('fat', 'Fat FI, as a share of what you spend now', fat, undefined, 'later:fat', { shape: 'share' });
  carried('invested', 'Invested now', invested, 'Your retirement and investing accounts above.');
  if (moving)
    carried('moveout', 'A place of your own adds this a month', moving, 'Its cost, less what you chip in now.');
  calc(
    'after',
    'Spending a year after work stops',
    `${moving ? `(${at.spend}+${at.moveout})` : at.spend}*12*${at.factor}`,
    after,
    'A year of spending, times the share'
  );
  // The FI number is two parts: everyday life, and health and insurance for the age the plan gets you there
  // (math/retire/after.js). Both are formulas; the age itself comes from the app, which works it out month by month.
  const hp = fc?.hp ?? healthPile(p, { draw, grow, at: Math.max(age, RULES.medicareAge) }),
    fi = draw ? Math.max(0, after / draw + hp.v) : 0,
    M = RULES.medicareAge,
    gap = hp.ages.some(a => a !== hp.at) ? (val(p, 'p_age') ?? age) - age : 0;
  carried(
    'planage',
    'The age your plan gets you there',
    hp.at,
    'Worked out month by month in the app: the first month what is invested covers the FI number for stopping then.'
  );
  carried(
    'medyear',
    `Health and insurance a year from ${M}, each person`,
    hp.people ? (hp.full * draw) / hp.people : 0,
    'Medicare premiums and out of pocket: typical numbers, or yours.'
  );
  carried(
    'coveryear',
    `Your own cover a year before ${M}, on average, marked down for the years it waits`,
    hp.months ? hp.bridge / (hp.months / 12) : 0,
    'The benchmark plan where you live, or the price you picked. Nothing when you already buy your own.'
  );
  if (gap) carried('gap', 'Your partner\u2019s age less yours', gap, 'The younger of you reaches Medicare later.');
  calc(
    'fihealth',
    'The part of the FI number for health and insurance',
    // Nobody is left out but a retired person already on Medicare: those costs are in their spending.
    hp.ages
      .map(a => `${at.medyear}/${at.draw}/(1+${at.grow})^MAX(0,${M}-${at.planage}${a === hp.at ? '' : `-${at.gap}`})+`)
      .join('') + `${at.coveryear}*MAX(0,${M}-${at.planage}${gap ? `-MIN(0,${at.gap})` : ''})`,
    hp.health,
    `From ${M}: a year of it over the share you take, marked down for the years it grows until ${M}. ` +
      `Before ${M}: your own cover, each year marked down for the years it waits`
  );
  // Money that comes for life (Social Security typed in, or what a retired person gets now) takes its own pile off.
  carried(
    'lifeinc',
    'What money that comes for life takes off the FI number',
    hp.income,
    'A year of it over the share you take, marked down for the years until it starts. Worked out in the app.'
  );
  calc(
    'fi',
    'FI number',
    `MAX(0,${at.after}/${at.draw}+${at.fihealth}-${at.lifeinc})`,
    fi,
    'A year of everyday spending divided by the share you take, plus health and insurance, less money that comes for life'
  );
  const WAY = 'Share of the way there';
  if (fi) calc('way', WAY, `${at.invested}/${at.fi}`, invested / fi, 'Invested now over the FI number');
  else carried('way', WAY, 1, 'Money that comes for life covers it.');
  // Lean and Fat FI each carry the health part for the age that kind gets there (Eli, answer to 683). The app works
  // that age out year by year, so the two health parts are carried.
  const rent = moving && needKeys(p).includes('spend_home') ? `+${at.moveout}` : '',
    needSum = ['0', ...needKeys(p).map(k => at[k])].slice(ownNeeds(p) ? 0 : 1).join('+'),
    leanDay = draw ? (needsOf(p) * 12 * factor) / draw : 0,
    fatDay = draw ? (after / draw) * fat : 0,
    healthOf = everyday => (fc && draw ? ownHealth(p, fc, everyday).health : hp.v),
    carriedNote =
      'Worked out year by year in the app, for the age your plan gets to this kind of FI, less money that comes for life.';
  carried('leanhealth', 'Health and insurance in the Lean FI number', healthOf(leanDay), carriedNote);
  carried('fathealth', 'Health and insurance in the Fat FI number', healthOf(fatDay), carriedNote);
  calc(
    'lean',
    'Lean FI number',
    `MAX(0,(${needSum}${rent})*12*${at.factor}/${at.draw}+${at.leanhealth})`,
    Math.max(0, leanDay + healthOf(leanDay)),
    `${ownNeeds(p) ? 'The groups you tapped as needs' : 'Home, food, getting around and bills'} only, ` +
      'plus health and insurance for the age Lean FI is reached'
  );
  calc(
    'fatfi',
    'Fat FI number',
    `MAX(0,${at.after}/${at.draw}*${at.fat}+${at.fathealth})`,
    Math.max(0, fatDay + healthOf(fatDay)),
    'The everyday part times the Fat FI share, plus health and insurance for the age Fat FI is reached'
  );
  calc(
    'pace',
    'Invested at that age, at today’s pace',
    `FV(${at.grow}/12,MAX(0,${at.stop}-${at.age})*12,-(${at.ret}+${at.match}),-${at.invested})`,
    grow ? invested * g + ((ret + match) * (g - 1)) / (grow / 12) : invested + (ret + match) * n,
    'What you have, plus what goes to retirement each month, growing month by month'
  );
  if (fc?.fiAge != null && !isRetired(p))
    carried(
      'fiAge',
      'Work optional at about this age, on your plan',
      Math.round(fc.fiAge * 10) / 10,
      'Worked out month by month in the app: left-over money follows your path and freed debt payments join in. ' +
        'A spreadsheet cannot follow that, so this is a value.'
    );

  // ---- Taxes
  const t = taxes(p);
  if (t) {
    const note = 'From the tax tables in the app.';
    section('Taxes for the year');
    add('gross', {
      label: `${t.word === 'pay' ? 'Pay' : 'Income'} before tax${t.estimated ? ' (estimated from take-home)' : ''}`,
      v: t.gross,
      carried: t.estimated,
    });
    carried('fed', 'Federal income tax, before credits', t.federalBefore, note);
    carried('credits', 'Credits', -(t.federalBefore - t.federal + t.stateBefore - t.state), note);
    carried('payroll', 'Social Security and Medicare', t.payroll, note);
    carried('state', 'State and city', t.stateBefore, note);
    calc('tax', 'Tax in all', `SUM(${at.fed}:${at.state})`, t.total, 'The four lines above');
    calc(
      'taxshare',
      'Tax as a share of pay',
      `${at.tax}/${at.gross}`,
      t.gross ? t.total / t.gross : 0,
      'Tax over pay before tax'
    );
  }

  // ---- After work stops
  if (test && !test.covered) {
    const note = 'From the replay of market history in the app.';
    section('After work stops');
    carried(
      'pile',
      `The pile at ${test.stop}`,
      test.start,
      'The FI number at that age: everyday life, plus health and insurance.'
    );
    carried('lasted', `Stretches of history where the money lasted to ${RULES.planToAge}`, test.lasted, note);
    carried('runs', 'Stretches tried', test.runs, note);
    calc('odds', 'Share that lasted', `${at.lasted}/${at.runs}`, test.lasted / test.runs, 'Lasted over tried');
    if (test.ss)
      carried(
        'ss',
        'Social Security a month, once it has all started',
        test.ss.v,
        'An estimate. ssa.gov has your real number.'
      );
    if (test.taxFirst != null) carried('taxout', 'Tax on what you take out, first year', test.taxFirst, note);
  }

  // ---- Joy per dollar
  const j = joy(p);
  if (j.ready) {
    section('Joy per dollar');
    for (const l of j.groups.filter(x => x.joy != null)) {
      input(`joy_${l.id}`, `${l.name}: joy, 1 to 5`, l.joy, undefined, `joy:${l.id}`, { shape: 'joy' });
      calc(
        `per_${l.id}`,
        `${l.name}: joy per $100`,
        `${at[`joy_${l.id}`]}/(${at[l.id]}/100)`,
        l.per100,
        'The joy tap over the hundreds of dollars a month'
      );
    }
  }

  // ---- Tabs of plain values
  const tabs = [];
  if (fc?.ages?.length)
    tabs.push({
      name: 'Over time',
      title: 'Your investments by age, on your plan',
      note: 'Worked out month by month in the app, in today’s dollars. Values, not formulas.',
      cols: ['Age', 'Invested'],
      table: fc.ages.map((x, i) => [x, fc.vals[i]]),
    });
  const know = learned(p);
  if (know)
    tabs.push({
      name: 'Real months',
      title: 'What your bank files show, month by month',
      note: 'Each month as the files gave it (a part of a month is a part). The first column is the year and month.',
      cols: ['Month', ...GROUPS.map(g => g[1]), 'Pay', 'Card and loan payments'],
      table: Object.entries(p.months)
        .sort(([x], [y]) => x.localeCompare(y))
        .map(([ym, m]) => [Number(ym.replace('-', '')), ...GROUPS.map(([k]) => m.g[k]), m.pay, m.debt]),
    });

  // ---- The FIRE sheet tab: one row for each year, live on its own inputs.
  const method = METHOD[p.later?.way ?? 'steady'] ?? ['flex', 'Ease off after a down year'],
    ready = age > 0 && spend > 0 && bucket(p, 'retire') != null;
  const fire = ready
    ? {
        year: now.getFullYear(),
        age,
        stopAge: Math.max(age, Math.round(fc?.fiAge ?? stop)),
        lastAge: RULES.planToAge,
        income: home * 12,
        incomeLabel: 'Take-home pay a year',
        spending: spend * 12,
        spendingAfter: after + hp.full * draw, // health and insurance from 65 is spending too
        invested,
        contributions: [
          { label: 'Retirement, from pay', amount: ret * 12 },
          { label: 'Employer match', amount: match * 12 },
          { label: 'Left over, invested', amount: Math.max(0, left) * 12 },
        ].filter(c => c.amount > 0),
        realReturn: grow,
        safeRate: draw,
        other: test?.ss ? test.ss.v * 12 : 0,
        otherAge: test?.ss ? Math.max(test.ss.from, test.stop) : stop,
        otherLabel: 'Social Security a year (an estimate)',
        method: { id: method[0], name: method[1] },
        rate: draw,
        app: null,
        carried: [],
      }
    : { needs: ['your age', 'what you spend', 'your accounts'] };
  return { at: now.toISOString(), fire, rows, tabs, cells: at };
}

// The rows as text with tabs, to paste into any spreadsheet at cell A1: section, name, value. The formulas point at
// column C by row, so the header line keeps every row where its formula expects it.
export function bookText(data) {
  const clean = v => (v == null ? '' : String(v).replace(/[\t\r\n]+/g, ' '));
  return [
    ['Section', 'Name', 'Value'],
    ...data.rows.map(r => (r.section !== undefined ? [r.section, '', ''] : ['', r.label, r.f ?? r.v])),
  ]
    .map(r => r.map(clean).join('\t'))
    .join('\n');
}
