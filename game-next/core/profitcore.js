/* ============================================================================
   SLAM the Game: core/profitcore.js
   PURPOSE     The profit engine of a one-person business: the people who ask, the room in a month and
               the price give the profit; what holds it back; what a little more of each adds; how many
               could say no at a higher price; how many it takes to cover a month. The tab "Profit" of
               "Working for yourself" (features/profit.js) uses it.
   INPUT       Numbers. No profile, no screen.
   OUTPUT      PROFIT_KEYS, profitOf, profitMore, profitSlack, profitUnitsFor.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/math/profit.js of the main SLAM app. To
               change a rule, change the source, then run: node tools/game_profit_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
// The profit engine of a one-person business (M8G, "A profit engine for a one-person business: leads, capacity, price").
// Three things you can move give the month's profit. No imports, numbers in and out, so the game loads the same code
// (tools/game_profit_build.mjs writes game/core/profitcore.js from this file).
//
//   leads       how many ask in a month (someone who comes back counts each time), times the share who say yes: how
//               many want in
//   room        how many you can really do in a month
//   price       what one pays, less what one costs you: what one brings in
//
//   you do      the smaller of the two: how many want in, and your room
//   the profit  you do x what one brings in, less the costs of the month that come with no clients too
//
// Empty is not zero: a number nobody gave gives no answer made from 0. Each result says what is still missing.

const profitHas = x => x !== null && x !== undefined && x !== '' && !Number.isNaN(Number(x));
const profitPos = x => (profitHas(x) && Number(x) >= 0 ? Number(x) : null);

// The names of the six numbers, in the order the engine needs them.
const PROFIT_KEYS = ['asks', 'yes', 'room', 'price', 'cost', 'fixed'];

/* The month. asks: how many ask in a month. yes: the share of them who say yes (0 to 1). room: how many you can really
   do in a month. price: what one pays. cost: what one costs you. fixed: what the business costs in a month with no
   clients too. Optional: hours (the hours one takes, all of them), off (weeks a year with no work), share (the share of
   the profit set aside for tax).
   want: how many want in. served: how many you do. open: spots with nobody in them. away: people you turn away.
   holds: what holds the profit back, 'asks' (more people would add to it), 'room' (more room would) or 'both' (they are
   even). before: the profit before the monthly costs. profit: after them, null while they are not known.
   full: the profit with every spot taken. even: how many pay for the monthly costs, evenAsks: the people who ask for that. */
function profitOf(o) {
  const p = o || {}, asks = profitPos(p.asks), yes = profitPos(p.yes), room = profitPos(p.room), price = profitPos(p.price), cost = profitPos(p.cost), fixed = profitPos(p.fixed);
  const missing = PROFIT_KEYS.filter((k, i) => [asks, yes, room, price, cost, fixed][i] == null);
  const each = price != null && cost != null ? price - cost : null;
  const rate = yes == null ? null : Math.min(1, yes), want = asks != null && rate != null ? asks * rate : null;
  const served = want != null && room != null ? Math.min(want, room) : null;
  const sum = n => (n == null || each == null ? null : n * each), less = x => (x == null || fixed == null ? null : x - fixed);
  const before = sum(served), profit = less(before), full = less(sum(room));
  const hours = profitPos(p.hours), off = profitHas(p.off) ? Math.min(52, Math.max(0, Number(p.off))) : null, share = profitHas(p.share) ? Number(p.share) : null;
  const even = each != null && each > 0 && fixed != null ? fixed / each : null;
  return {
    ready: profit != null, missing, each, want, room, served,
    open: served == null ? null : room - served, away: served == null ? null : want - served,
    holds: served == null ? null : Math.abs(want - room) < 1e-9 ? 'both' : want < room ? 'asks' : 'room',
    moneyIn: served == null || price == null ? null : served * price, costs: served == null || cost == null ? null : served * cost,
    fixed, before, profit, fullBefore: sum(room), full,
    even, evenAsks: even != null && rate > 0 ? even / rate : null,
    perHour: profit != null && hours > 0 && served > 0 ? profit / (served * hours) : null,
    keep: profit != null && share != null && share >= 0 && share < 1 ? (profit > 0 ? profit * (1 - share) : profit) : null,
    // weeks with no work bring nothing in, and the monthly costs go on
    year: before != null && fixed != null && off != null ? (before * 12 * (52 - off)) / 52 - fixed * 12 : null,
  };
}

/* What a little more of each lever adds to the month's profit, one at a time, with the others as they are. by: 0.1 is 10%.
   Rows, the biggest first: 'asks' (that many more people want in), 'room', 'price' (the same people say yes), 'costs'
   (one and the month both cost that much less). ready: false while the profit is not known. */
function profitMore(o, by = 0.1) {
  const p = o || {}, now = profitOf(p);
  if (!now.ready) return { ready: false, by, rows: [] };
  const add = x => profitOf({ ...p, ...x }).profit - now.profit;
  const rows = [
    { k: 'asks', add: add({ asks: p.asks * (1 + by) }) },
    { k: 'room', add: add({ room: p.room * (1 + by) }) },
    { k: 'price', add: add({ price: p.price * (1 + by) }) },
    { k: 'costs', add: add({ cost: p.cost * (1 - by), fixed: p.fixed * (1 - by) }) },
  ];
  return { ready: true, by, rows: rows.sort((a, b) => b.add - a.add) };
}

/* The other side of a higher price: some people say no. need: how many must still say yes at the higher price for the
   same profit. leave: how many of those who want in now could say no. at: the higher price. null while a number is
   missing, or when one does not bring in anything now. */
function profitSlack(o, by = 0.1) {
  const now = profitOf(o);
  if (now.served == null || !(now.each > 0) || !(now.served > 0)) return null;
  const at = Number(o.price) * (1 + by), need = (now.served * now.each) / (at - Number(o.cost));
  return { by, at, need, leave: now.want - need, share: (now.want - need) / now.want };
}

/* How many it takes to bring in one amount in a month. month: the profit the month needs, before tax. units: how many,
   the monthly costs paid too (fixed null: the monthly costs are not in it). asks: the people who ask for that many.
   fits: your room holds them. short: how many more than now. null when one does not bring in anything. */
function profitUnitsFor(o) {
  const p = o || {}, month = profitPos(p.month), price = profitPos(p.price), cost = profitPos(p.cost), yes = profitPos(p.yes), room = profitPos(p.room), fixed = profitPos(p.fixed);
  if (month == null || price == null || cost == null || !(price - cost > 0)) return null;
  const units = (month + (fixed || 0)) / (price - cost), now = profitOf(p);
  return { units, withFixed: fixed != null, asks: yes > 0 ? units / Math.min(1, yes) : null, fits: room == null ? null : units <= room + 1e-9,
    short: now.served == null ? null : Math.max(0, units - now.served) };
}
