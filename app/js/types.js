// SPDX-License-Identifier: AGPL-3.0-only
// The shape of the plan: every key on the one plan object (store.js), what it holds and who changes it.
// This file has no code that runs. It is read three ways:
//   1. by people: this is the dictionary. PLAN.md is made from it (node tools/app_plan.mjs) and adds, for each key,
//      the files that write it and the files that read it;
//   2. by the editor: a math file that starts with "// @ts-check" and names a function's plan as {Plan} gets a wavy
//      line under a key that is not here (a typo), with no build step (jsconfig.json);
//   3. by a test: app/test/plan.dict.test.js fails when the code writes a key that is not in this file.
// To add a key: add its line here, then run node tools/app_plan.mjs.

/**
 * One debt on the Owe list.
 * @typedef {object} Debt
 * @property {string} id Made when the row is added.
 * @property {string} kind One of DEBT_KINDS in math/core/rules.js: card, student, car, mortgage, personal, payday, medical, bnpl, family, other.
 * @property {number} [bal] What is owed today.
 * @property {number} [rate] The interest rate, as a share (0.24 is 24%).
 * @property {number} [min] The payment each month.
 * @property {string} [inst] The bank or company.
 * @property {string} [name] A nickname ("Sapphire").
 * @property {boolean} [pif] A card paid in full each month: it is not a debt to pay off.
 * @property {number} [fee] A card's yearly fee.
 * @property {boolean} [fed] A student loan: true federal, false private. Not set: federal unless the lender is private.
 * @property {string} [own] In a couple: 'me', 'partner' or 'both'.
 * @property {number} [limit] A card's credit limit.
 * @property {boolean} [rough] The balance is a guess.
 * @property {boolean} [promo] A 0% promo rate is on.
 * @property {string} [promoEnd] The month the promo ends ('2027-03').
 * @property {number} [after] The rate after the promo ends (afterRate in math/core/picture.js).
 * @property {string} [at] The day the balance last changed (store.js sets it).
 * @property {string} [status] One of STATUSES in math/core/rules.js. 'paid' and 'closed' take it out of every number.
 * @property {boolean} [biz] It belongs to the business: shown apart, left out of the personal numbers.
 * @property {string} [payer] A business debt only. 'me': the person pays it for now, so its minimum is in their month.
 * @property {string} [role] The job a card does, one of JOBS.card in math/core/rules.js: 'main', 'bills' or 'backup'.
 * @property {Record<string, string>} [st] How sure each number is: 'rough', 'close', 'exact' or 'skip', by field.
 */

/**
 * One account on the Have list.
 * @typedef {object} Account
 * @property {string} id Made when the row is added.
 * @property {string} kind One of ACCOUNT_KINDS in math/core/rules.js: checking, savings, hysa, cashhome, k401, ira, roth,
 *   hsa, brokerage, crypto, home, otheracct.
 * @property {number} [bal] What is in it today.
 * @property {string} [inst] The bank or company.
 * @property {string} [name] A nickname.
 * @property {number} [apy] What savings earn a year, as a share (0.04).
 * @property {number} [apyPromo] A higher starting rate, and
 * @property {string} [apyEnd] the month it ends.
 * @property {number} [bonus] A sign-up bonus still to earn, and
 * @property {string} [bonusBy] the day to earn it by.
 * @property {number} [mfee] A monthly fee, and
 * @property {number} [minbal] the balance that waives it.
 * @property {boolean} [rough] The balance is a guess.
 * @property {string} [at] The day the balance last changed (store.js sets it).
 * @property {string} [own] In a couple: 'me', 'partner' or 'both'.
 * @property {string} [status] One of STATUSES in math/core/rules.js. 'closed' takes it out; 'locked' is cash you cannot reach.
 * @property {string} [role] The job the account does, one of JOBS in math/core/rules.js (where pay lands, the bills, the cushion).
 * @property {boolean} [biz] It belongs to the business: shown apart, left out of the personal numbers.
 * @property {Record<string, string>} [st] How sure each number is, by field.
 */

/**
 * The choices on the "After work stops" screen.
 * @typedef {object} Later
 * @property {string} [way] How the money is taken: 'steady', 'guard' (guardrails) or 'flex' (ease after a down year).
 * @property {number} [draw] The share of the pile taken in the first year (0.04).
 * @property {number} [stocks] The share in stocks (0.75).
 * @property {number} [claim] The age Social Security starts: 62, 67 or 70.
 * @property {number} [stop] The age work stops, when one was tapped in place of the age the plan gets there.
 * @property {string} [scene] Social Security's future: 'full', 'cut' or 'none'.
 * @property {number} [health] Health insurance a month before 65.
 * @property {number} [part] Part-time pay a month after work stops.
 * @property {number} [fat] Fat FI, as a multiple of today's spending (1.5 and up).
 * @property {boolean} [partCover] "My part-time work would cover my health insurance": Barista FI leaves out your own cover before 65.
 */

/**
 * A month learned from bank and card files. Totals only: no rows and no names.
 * @typedef {object} Month
 * @property {Record<string, number>} g Spending by group (spend_home, spend_food, spend_move, spend_bills, spend_fun).
 * @property {number} pay Paychecks in the month.
 * @property {number} debt Card and loan payments (left out of spending).
 * @property {number} left Transfers and the rest left out of spending.
 * @property {number} rows How many rows the files had for the month.
 * @property {number} [days] How many days of the month the files cover.
 * @property {string} [to] The last day of the month the files reach ('2026-12-09').
 */

/**
 * One source of income besides the main paycheck: unemployment, a gig, family help, school money.
 * @typedef {object} Source
 * @property {string} id
 * @property {string} kind 'job', 'gig', 'biz', 'unemp', 'family', 'school' or 'other' (math/core/income.js).
 * @property {number} [amt] The amount, after taxes, each time it comes.
 * @property {string} [per] How often it comes: 'week', 'two_weeks', 'month' or 'year'. Month when missing.
 * @property {string} [until] The month it ends ('2027-06'), kept when an end is picked.
 * @property {string} [goes] Temporary money, where it goes: 'debt', 'efund', 'goal', 'invest' or 'spend' (math/core/income.js).
 * @property {string} [ends] How long it keeps coming: 'm1', 'm3', 'm6', 'm12', 'unsure', or 'on' for no end in sight.
 * @property {boolean} [varies] It changes from month to month: amt is a typical month.
 * @property {string} [who] Whose it is: 'me' or 'partner'. Me when missing.
 * @property {string} [taxed] Is tax taken out: 'yes', 'no' or 'unsure'.
 * @property {string} [sub] School money: 'stipend', 'grant', 'workstudy' or 'assist'.
 * @property {boolean} [direct] School money that pays tuition directly, so it never lands as cash.
 * @property {string} [name] What the person calls it.
 * @property {Record<string, string>} [st] How sure each number is, by field.
 */

/**
 * The plan. One object, saved on every change (store.js): in the browser at once, to the account a second later.
 * @typedef {object} Plan
 * @property {number} v The version of this shape. 1.
 * @property {Record<string, any>} a The answers, by question id (data/questions.json). PLAN.md lists each one.
 * @property {Record<string, string>} st How sure each typed answer is, by question id: 'rough', 'close', 'exact', 'skip'.
 * @property {Debt[]} debts What you owe.
 * @property {Account[]} accounts What you have.
 * @property {Source[]} sources What comes in besides the main paycheck: one line for each source (math/core/income.js).
 * @property {Record<string, string>} done The things to do that were marked, by id: 'done', 'na' (not for me) or 'later' (not now).
 * @property {{at: string, move: string, how: string}[]} log Each time a move was marked, in order.
 * @property {string|null} started When the first question was answered (a date and time).
 * @property {string} [at] When the plan last changed (a date and time). store.js sets it on every change.
 * @property {Record<string, string>} [when] The day each answer last changed, by question id. For the audit.
 * @property {string[]} [days] Every day an answer or a balance was given or changed (store.js). For the days count.
 * @property {boolean} [revealed] The plan has been shown once: the menu is open from then on.
 * @property {string} [way] How the questions are asked: 'three' for the three passes (data.passes). Left out: the usual way.
 * @property {string} [guessed] The three passes: what the person guessed is left each month, before they saw it (math/today/passes.js).
 * @property {Record<string, string>} [saw] The graph at the end of a part of the questions, by part: the day it was shown.
 * @property {string} [mode] Which benchmarks the ratios use: 'traditional' or 'fire'.
 * @property {{v: number, at: string}[]} [feels] Each answer to "How do you feel about money?", 1 to 5, with its date.
 * @property {object[]} [history] A snapshot at each check-in: the date and the main numbers then.
 * @property {{ wants?: Record<string, string>, rank?: string[], view?: string, ways?: Record<string, string>,
 *   real?: boolean, tags?: Record<string, string>, pace?: Record<string, string> }} [life]
 *   The life view: when the person wants each milestone (by id: 'asap', 'y1', 'y2', 'y5', 'age:40' or a month like
 *   '2028-06'), the goals in rank order, the view last picked, and the way to each stop picked on the map or on its goal
 *   card (by the id of a goal or a life change: 'lean', 'usual' or 'comfortable'; usual when left out);
 *   real: the life line shows Real life; tags: what each goal does for the person, by goal id ('adds' or 'frees');
 *   pace: how fast a price goes up, by goal id or spending group: 'slow' or 'fast', usual when left out (math/plan/rises.js).
 * @property {Record<string, string>} [filled] What someone else entered (a coach, or a file started for the person), by
 *   question id or "debts:<id>": 'ask' until the person says it is right, then 'yes'.
 * @property {{id: string, name: string, email?: string}[]} [people] The people on the plan beyond the person and a partner.
 * @property {{token?: string, on?: boolean, show: Record<string, boolean>}} [link] The share link: on or off, and what
 *   the read-only copy also shows (amounts, accounts, owed).
 * @property {{by: string, what: string|null, at: string}} [last] Who made the last change, for the other person on the file.
 * @property {string} [stop] The last question answered (its id): how far the person got. No value.
 * @property {{id: string, item?: string|null, text: string, stage: number, by: string, wait?: {why: string, back?: string}}[]} [todos]
 *   To-dos the person or their coach added: a ready-made one (item, from data/setup.json) or their own words, the
 *   stage it is at, who added it, and what it is waiting on with a day to check back.
 * @property {{n: number, kind?: string, at: string, done: Record<string, boolean>}} [session] The session checklist
 *   both people see: which session, its kind (math/people/coach.js SHAPES), the day it started, what was ticked by hand.
 * @property {{n: number, kind: string, at: string, ended: string, did: number, of: number}[]} [sessions] The sessions
 *   that ended: which, its kind, the days it started and ended, and how much of its checklist got done.
 * @property {{id: string, what: string, v: number, per: string, at: string, est?: boolean}[]} [found] Money found
 *   (math/money/found.js): what it was, the dollars, 'once' or a 'year', the day, and whether the figure is an estimate.
 * @property {number} [fee] What the coaching cost, set by the coach: the money found is shown next to it.
 * @property {string} [finished] The day the coach marked the work finished (math/people/stage.js).
 * @property {{id: string, at: string, amt: number, from: string, to: string, g?: string, ev?: string, open?: string[]}[]} [flows]
 *   The money log: each move, from where to where (an account or debt id, 'in' for money coming in, 'out' for money spent, with the
 *   spending group it was for in g, and in open the places that had no amount yet). Newest first.
 * @property {Record<string, {from: string, to: string, amt: number}[]>} [covers] This month's covers ('2026-12'): money
 *   moved from one spending group's amount to another's, for this month only (math/today/safe.js).
 * @property {Record<string, string>} [gather] What to gather: the person's own tick on a line, by item id: 'have' or 'na'.
 * @property {Record<string, string>} [ticks] Deck cards ticked "I did this", by deck and card id, with the day.
 * @property {Record<string, number>} [quotes] The person's own number in place of a typical one on a deck card.
 * @property {{at: string, text: string}[]} [recaps] The recaps a coach sent after a call (End call), the last 20.
 * @property {({w: Record<string, number>, stretches: object[]}|null)[]} [scen] Sim 1, 2 and 3: what each tries on top
 *   of Main (slider choices and life changes). Main is the plan itself.
 * @property {string} [yearly] The year of the last yearly review ("Still true?" for every premise, and the new limits).
 * @property {object[]} [stretches] Changes ahead added from a simulator (a raise, a move, a child): what changes and when.
 * @property {{realReturn?: number, withdrawal?: number}} [assume] The person's own return and withdrawal rates.
 * @property {Record<string, string>} [skills] The skills done, by skill id, with the day.
 * @property {Record<string, any>} [sims] The last choices in each simulator (by its id) and on a deck card (deck and card id).
 * @property {Record<string, {save?: number, better?: string}>} [reflect] The four monthly questions, by month ('2026-12'):
 *   what you would like to keep next month, and the one thing to do differently (math/whatif/habits.js).
 * @property {string} [gsheet] The id of the Google Sheet this plan was sent to, in your own Drive (screens/me/gsheet.js).
 * @property {{at: string, days: string[]}} [careful] A careful month: the day it started and the days ticked.
 * @property {Record<string, string>} [needs] Spending groups moved by tap: 'need' or 'want', by group. A group not here is
 *   what `values.groups` says of it, else the 50/30/20 guide (isNeed in math/core/rules.js).
 * @property {Record<string, {answers: object, title: string}>} [quiz] Each finished quiz, by quiz id.
 * @property {Later} [later] The choices on "After work stops".
 * @property {{id: string, kind: string, cost: number, when: string, repeat?: number, name?: string}[]} [goals] Goals
 *   beyond the first one (name: its own name, when the travel agent suggested it). when: 'y1', 'y2', 'y3' or 'y5'
 *   (years from now), 'age:70' (at that age), or with no date 'before' or 'after' work stops. repeat: for a goal
 *   after work stops, how many years in a row it is spent (1 when left out).
 * @property {Record<string, Month>} [months] What bank files showed, by month ('2026-11'). At most 24.
 * @property {Record<string, {g: string, m: Record<string, number>}>} [seen] DEVICE ONLY unless shared. What each place
 *   got each month, by place name. Not saved to the account unless sharePlaces is on.
 * @property {Record<string, string>} [places] DEVICE ONLY unless shared. The group the person picked for a place.
 * @property {{amount: number, every: string|null}} [paySeen] The paycheck the files showed.
 * @property {string} [learnedAt] When a file was last added.
 * @property {Record<string, number>} [joy] Joy taps, 1 to 5, by spending group or 'place:name' (those stay on the device).
 * @property {{pairs?: Record<string, string>, groups?: Record<string, string>, goals?: Record<string, {price?: string,
 *   date?: string}>, ideal?: string[], trim?: number, done?: boolean, no?: string[]}} [values] What matters to you: the
 *   area picked in each pair ('home|fun': 'home'), each spending group as 'fixed', 'trim' or 'drop', each goal firm or
 *   flexible on price and on date, the picks for the ideal life, the person's own trim share, done once they tapped
 *   Done, and no: the travel agent's suggestions marked "Not for me" (ids of data/suggest.json).
 * @property {Record<string, string>} [curve] The step each line sits on, by group or 'place:name': 'survival',
 *   'comforts', 'luxuries' or 'past'.
 * @property {boolean} [share] Share the plan with the coach. On unless turned off.
 * @property {boolean} [sharePlaces] Also save the names of places to the account. Off unless turned on.
 * @property {string} [pageName] The name printed at the top of the one-page plan.
 * @property {any} [pay] One paycheck, as the paycheck page holds it: gross, every, varies (the pay changes, so gross
 *   is a usual paycheck), w4 { step2, step3, a, b, c }, pretax and after (each line of one paycheck), stub (the
 *   lines of the real stub, to compare), and st (how sure each number is).
 * @property {any} [taxx] What the tax view knows beyond the answers: ira and hsaDirect (paid in by hand), tuition
 *   and tuitionEarly, benefits, pension and withdrawals (a year, once retired), benchmark (the marketplace plan for
 *   a year), withheld (box 2 of a W-2), left (paychecks still to come), earlier (this job so far this year) and
 *   prior (a job left this year), and st.
 * @property {{values: Record<string, {v: number|string, from: string, sure: boolean, line?: string}>, seen: string[]}} [docs]
 *   Bring your documents: each value a document gave, by field (v: a number or a short pick, from: the kind of
 *   document, sure: the person said it is right, line: the id of the card, loan or account it belongs to), and the
 *   kinds of document seen. Never the file, its name or its text.
 */

export {};
