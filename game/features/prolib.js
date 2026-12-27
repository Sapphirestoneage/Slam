/* ============================================================================
   SLAM the Game: features/prolib.js
   PURPOSE     The strategy library (run SLAM-GAME-ALL-1, order item 7): the bigger tax and account
               strategies that a planner knows, one card each: what it is, who it fits, who it does not fit,
               the rule with its figures for 2027, the steps, what to watch, and the source of each figure
               with the day it was checked. The player's own income or age stands next to the line of the
               strategy. Under the list: the strategies that wait, each with what is not checked yet.
   INPUT       The profile: the answers of Your tax view (txcYou in chains.js), c.age, c.work, c.x.gig, c.invs. The open
               sheet (W.kind): prolib, with W.id (the open strategy).
   OUTPUT      Functions: prFig, prExtra, prPlan, prExtraRule, prHolds, prBoth, prMatch, prOf, prSheet, prBook. Actions (ACT): prolib, propen, prstep. Menu: "Strategy
               library".
   DEPENDS ON  data/rules2027.js (TAX27: every figure and its source, made by tools/game_rules27_build.mjs),
               features/chains.js (txcFig, txcSource, txcYou, txcLine, txcLineWords), features/taxview.js,
               screens/planner.js (plX, plId), screens/ui.js, features/kit.js, features/book.js.
   RULES       A strategy ships only when every figure in it is a row of TAX27 with a source that was opened.
               No figure is typed in this file. A strategy with one figure that is not checked goes to
               PR_WAIT, by name, with what is missing. It explains: it moves no money, files nothing and
               gives no verdict. The groups of the list say only what the first test of a strategy reads.
   ========================================================================= */
/* One figure in words. plain: a number that is not money. An age of 59.5 is written 59½. */
function prFig(Y, id, key, plain) {
  if (id === "who") return Y.who;
  if (id === "year") return String(TAX27.year);
  const v = txcFig(id, key || Y.filing);
  if (v == null) return "(not in the rules file)";
  return plain ? String(v).replace(/\.5$/, "½") : money(v);
}
/* The extra 401(k) money that opens by age, on top of the usual limit and of the limit for the whole plan (sections
   414(v) and 415(c), as the pages of the rows say). 0 under the age, null when the age is not known. */
function prExtra(Y) {
  if (Y.age == null) return null;
  return Y.age >= txcFig("catchUpHigherFrom") && Y.age <= txcFig("catchUpHigherTo")
    ? txcFig("k401CatchUpHigher")
    : Y.age >= txcFig("catchUpAge")
      ? txcFig("k401CatchUp")
      : 0;
}
/* The three figures of one 401(k) for the player's age: own (pre-tax and Roth), all (with the employer and after-tax
   money) and the space between them, which the extra does not change. */
function prPlan(Y) {
  const x = prExtra(Y) || 0,
    own = txcFig("k401"),
    all = txcFig("planTotal");
  return { extra: x, own: own + x, all: all + x, space: all - own };
}
/* The extra by age in words, for a card that names a 401(k) limit. */
function prExtraRule(f) {
  return `From the year you turn ${f("catchUpAge", null, 1)} an extra ${f("k401CatchUp")} goes on top of both limits. At ages ${f("catchUpHigherFrom", null, 1)} to ${f("catchUpHigherTo", null, 1)} it is ${f("k401CatchUpHigher")}. Not every plan takes it.`;
}
const PR_EXTRA_ROWS = ["catchUpAge", "k401CatchUp", "catchUpHigherFrom", "catchUpHigherTo", "k401CatchUpHigher"];
/* Does the player have money of this kind (txSplit: pre, tax)? null: what is invested is not known, or not by account. */
function prHolds(c, kind) {
  if (!balKnown(c, "inv")) return null;
  if (!(c.invs || []).length) return c.inv > 0 ? null : false;
  return txSplit(c)[kind] > 0;
}
/* A first test with two parts: false when one is false, null when one is not known. */
function prBoth(a, b) {
  return a === false || b === false ? false : a == null || b == null ? null : true;
}
/* THE SAVER'S MATCH of one person: the share the government adds, in whole percent points, and the most in dollars.
   The way of Notice 2026-48 (page 18): the share goes down from the first to the last line, and what it goes down by
   is rounded down to a whole point. */
function prMatch(Y) {
  if (!Y.known) return null;
  const from = txcFig("matchFrom", Y.filing),
    to = txcFig("matchTo", Y.filing),
    rate = txcFig("matchRate"),
    /* Q&A B-3: the income of the match has the pre-tax retirement money in it */
    mine = Y.all,
    down = mine <= from ? 0 : Math.floor((rate * (mine - from)) / (to - from) + 1e-9),
    pct = mine >= to ? 0 : Math.max(0, rate - down);
  return { pct, most: Math.round((txcFig("matchUpTo") * pct) / 100) };
}
/* THE STRATEGIES. know: the rule, with figures read by f. test(Y, c): what the first test reads from the
   player's numbers: true, false, or null (not known yet). you(Y, c, f): one line with the player's own number.
   line: as in chains.js. rows: the rows of TAX27 it shows. go: [action, value, words], a tool of the game. */
const PR_LIST = [
  {
    id: "backdoor",
    name: "The backdoor Roth",
    one: "Too much income to pay into a Roth IRA? Pay into a traditional IRA with no deduction, then move it to the Roth.",
    fits: "Your income is over the Roth line, your plan at work is already in order, and you have no old pre-tax IRA money.",
    notFits:
      "You have pre-tax money in any traditional, SEP or SIMPLE IRA: each dollar you move is then part taxed. Or your income is under the line: pay into the Roth directly.",
    know: f =>
      `Paying straight into a Roth IRA fades out between ${f("rothFrom")} and ${f("rothTo")} of income, for ${f("who")}. The most that goes into all your IRAs in ${f("year")} is ${f("ira")}, and ${f("iraCatchUp")} more from the year you turn ${f("catchUpAge", null, 1)}. Moving money from a traditional IRA to a Roth has no income line.`,
    steps: [
      "Look at every IRA in your name for pre-tax money.",
      "Pay into a traditional IRA and take no deduction.",
      "Move it to the Roth IRA soon after, before it grows.",
      "File Form 8606 with your return. It shows the money was already taxed.",
    ],
    watch: "All your traditional IRAs count as one when the tax is worked out, even at different banks.",
    rows: ["rothFrom", "rothTo", "ira", "iraCatchUp", "catchUpAge"],
    line: { on: "income", from: "rothFrom", to: "rothTo" },
    test: Y => (Y.known ? Y.income >= txcFig("rothFrom", Y.filing) : null),
    go: ["acwhy", "", "See which account first"],
  },
  {
    id: "bigbackdoor",
    name: "The big backdoor Roth",
    one: "Some 401(k) plans take extra money after tax, on top of the usual limit, and let you move it to a Roth.",
    fits: "You already fill the usual 401(k) limit, your plan takes after-tax money, and it lets you move that money to a Roth while you work there.",
    notFits:
      "Your plan has no after-tax choice. Many plans do not. Or the usual limit is not full yet: that comes first.",
    know: f =>
      `In ${f("year")} your own pre-tax or Roth 401(k) money stops at ${f("k401")}. All the money into the plan, with your employer's part and after-tax money, stops at ${f("planTotal")}, or at your pay when that is less. The space between the two is what your employer's money and after-tax money share. ${prExtraRule(f)}`,
    steps: [
      'Ask the plan two questions: "Can I put in after-tax money?" and "Can I move it to Roth while I work here?"',
      "Take what your employer puts in off the space.",
      "Set the after-tax percent for what is left, if it fits your month.",
      "Move it to Roth often, so little growth is taxed.",
    ],
    watch: "After-tax is not the same as Roth. If it is never moved, its growth is taxed later.",
    rows: ["k401", "planTotal"].concat(PR_EXTRA_ROWS),
    you: Y => {
      const P = prPlan(Y);
      return `${P.extra ? `At ${Y.age}, with the extra of ${money(P.extra)}, your own money stops at ${money(P.own)} and all the money at ${money(P.all)}. ` : ""}The space over the usual limit: ${money(P.all)} less ${money(P.own)} is ${money(P.space)}, before your employer's money.`;
    },
    test: Y => (Y.known && Y.given ? Y.pre >= prPlan(Y).own : null),
    need: "what you put into the 401(k), in Your tax view",
    go: ["nxa", "", "See your accounts and limits"],
  },
  {
    id: "hsalater",
    name: "The HSA as a retirement account",
    one: "Pay today's doctor bills from your pay, invest the HSA, and keep the receipts for later.",
    fits: "You have an HSA plan, an emergency fund, and you can pay the usual bills from your pay.",
    notFits:
      "You need the HSA for bills this year, or a health plan with a high deductible is wrong for your health. Pick the health plan first and the account second.",
    know: f =>
      `In ${f("year")} up to ${f("hsaSelf")} goes in with cover for yourself, or ${f("hsaFamily")} with family cover, and ${f("hsaOlder")} more from age ${f("hsaOlderAge", null, 1)}. The plan has to be one with a deductible of at least ${f("hsaDeductSelf")}, or ${f("hsaDeductFamily")} for a family. Since January ${f("hsaPlansYear", null, 1)}, bronze and catastrophic plans count too, bought through the marketplace or not. No more can go in from the first month you have Medicare, also when it starts back in time.`,
    steps: [
      "Check with HR or the insurer that your health plan is an HSA plan. A bronze or catastrophic plan is one.",
      "Set the amount from your paycheck, less what your employer adds.",
      "Keep this year's likely bills in cash and invest the rest.",
      "Save each receipt you paid yourself, from the day the HSA was opened on. You can take that money out later.",
    ],
    watchFig: f =>
      `Money used for anything else before ${f("hsaFreeAge", null, 1)} is taxed, with ${f("hsaOtherTax", null, 1)}% on top. A bill from before the HSA was opened does not count.`,
    watch: "Your employer's money counts inside the limit. Your state may tax what the federal rules do not.",
    rows: [
      "hsaSelf",
      "hsaFamily",
      "hsaOlder",
      "hsaOlderAge",
      "hsaDeductSelf",
      "hsaDeductFamily",
      "hsaPlansYear",
      "hsaFreeAge",
      "hsaOtherTax",
    ],
    test: () => null,
    need: "whether your health plan is an HSA plan",
    go: ["strat", "hsa", "Run the HSA on your numbers"],
  },
  {
    id: "solo",
    name: "A 401(k) for one person",
    one: "When you work for yourself, you are the worker and the boss. Each one can put money in.",
    fits: "You have profit from your own work and no employees except a husband or wife.",
    notFits: "You have employees, or plan to hire: they come into the plan too. Or the profit is needed to live on.",
    know: f =>
      `As the worker, up to ${f("k401")} in ${f("year")}. As the boss, up to ${f("soloShare", null, 1)}% of your pay from the business, worked out by the plan's own table. Both together stop at ${f("planTotal")}. Neither one can be more than your pay from the business: the worker's part is up to ${f("soloPay", null, 1)}% of it, so a small profit fills up first. ${prExtraRule(f)}`,
    steps: [
      "Work out a year's profit after costs.",
      "Set aside the tax first.",
      "Open the plan at a low-cost broker before the year ends.",
      "Decide the worker's part, then the boss's part when the year is known.",
    ],
    watch: "The worker's limit is for you as a person. What you put into a 401(k) at another job uses it up too.",
    rows: ["k401", "soloShare", "soloPay", "planTotal"].concat(PR_EXTRA_ROWS),
    you: Y => {
      const P = prPlan(Y);
      return P.extra
        ? `At ${Y.age}, with the extra of ${money(P.extra)}, the worker's part stops at ${money(P.own)} and both together at ${money(P.all)}.`
        : "";
    },
    test: (Y, c) => (c.work === "Self-employed" || (c.x && c.x.gig && Object.keys(c.x.gig).length) ? true : null),
    need: "whether you have income from your own work",
    go: ["gig", "", "Open working for yourself"],
  },
  {
    id: "spouseira",
    name: "An IRA for a spouse with no pay",
    one: "On a joint return, one person's pay can fund an IRA for both.",
    fits: "You are married, you file together, and one of you has little or no pay.",
    notFits:
      "You are not married or you file apart. Or the pay is needed for the emergency fund or high-interest debt.",
    know: f =>
      `Each of you can put in up to ${f("ira")} in ${f("year")}, and ${f("iraCatchUp")} more from the year of turning ${f("catchUpAge", null, 1)}, as long as the pay on the return covers both. When only the working one has a plan at work, the deduction for the other fades out between ${f("spouseDeductFrom")} and ${f("spouseDeductTo")} of joint income.`,
    steps: [
      "Check that the pay on the joint return is at least the total you put in.",
      "Open the IRA in the name of the person with no pay. It belongs to that person.",
      "Pick Roth or traditional with your tax view.",
      "Set a monthly amount, and name who gets it.",
    ],
    watch: "An IRA has one owner. This is also how the person at home gets money of their own.",
    rows: ["ira", "iraCatchUp", "catchUpAge", "spouseDeductFrom", "spouseDeductTo"],
    line: { on: "income", from: "spouseDeductFrom", to: "spouseDeductTo", joint: true },
    test: Y => Y.filing === "joint",
    go: ["ivroth", "", "Compare Roth and traditional"],
  },
  {
    id: "losses",
    name: "Use a loss to lower the tax",
    one: "Sell an investment that is down, buy something close to it but not the same, and use the loss on your return.",
    fits: "You have investments in a regular account that are worth less than you paid, and gains or income the loss can lower.",
    notFits:
      "Your investments are all in retirement accounts: a loss there does nothing. Or your long-term gains are already taxed at 0%.",
    know: f =>
      `Losses first cancel gains. If more is left, up to ${f("lossMost")} a year comes off other income, and the rest waits for the next years. The loss does not count if you buy the same thing within ${f("washDays", null, 1)} days before or after the sale: it is then added to the price of the new one, for later. When the new one is bought in an IRA or a Roth IRA, nothing is added: that loss is gone. Married and filing apart, the most a year is ${f("lossApart")}.`,
    steps: [
      "List what is down, in your regular account only.",
      "Turn off automatic buying of that fund, in every account you have.",
      "Sell, and buy a fund that is close but not the same.",
      `Write the date the wait ends.`,
    ],
    watch:
      "The same fund bought in your IRA breaks the rule too, and then the loss is gone for good. Your spouse buying it also breaks the rule.",
    rows: ["lossMost", "washDays", "washIra", "lossApart"],
    line: { on: "taxable", under: "gainsZeroTo" },
    lineNote: "Under this line, long-term gains are taxed at 0% and a loss has less to lower.",
    also: ["gainsZeroTo"],
    test: (Y, c) => prBoth(prHolds(c, "tax"), Y.known ? Y.taxable > txcFig("gainsZeroTo", Y.filing) : null),
    need: "your pay, or which of your accounts is a regular one",
    go: ["taxv", "", "Open Your tax view"],
  },
  {
    id: "gains",
    name: "Take gains in a year with no tax on them",
    one: "In a low year, sell an investment that is up, buy it again, and the gain so far is taxed at 0%.",
    fits: "Your taxable income is under the line and you have a gain on something you held for more than a year.",
    notFits:
      "Your income decides help you receive, like health cover or school aid: the gain counts there. Or your income is over the line.",
    know: f =>
      `For ${f("year")}, long-term gains are taxed at 0% while taxable income is at or under ${f("gainsZeroTo")}, for ${f("who")}. Taxable income is income less the standard deduction of ${f("standardDeduction")}. The gain counts toward the line.`,
    steps: [
      "In December, add up the year's income.",
      "Find the room under the line.",
      "Sell only as much as fits, and buy it back. The one-year clock of what you bought starts again.",
      "Keep the record. Your new price is where the next gain starts.",
    ],
    watch:
      "The gain adds to your income. If you get Social Security, more of it can be taxed. Your state may tax the gain. The wait rule for losses does not apply to a gain.",
    rows: ["gainsZeroTo", "standardDeduction", "ssTaxed", "newClock"],
    line: { on: "taxable", under: "gainsZeroTo" },
    test: (Y, c) => prBoth(prHolds(c, "tax"), Y.known ? Y.taxable <= txcFig("gainsZeroTo", Y.filing) : null),
    need: "your pay, or which of your accounts is a regular one",
    go: ["chains", "", "See the chain for a low year"],
  },
  {
    id: "lowyears",
    name: "Move money to Roth in low years",
    one: "In the years with little income, move a slice of pre-tax money to a Roth and pay tax on it at a low rate.",
    fits: "You have pre-tax money and a year, or some years, with much less income than usual: a break, school, or the years after work.",
    notFits:
      "Your income this year is as high as it will ever be. Or you would have to pay the tax out of the money you move.",
    know: f =>
      `The first ${f("standardDeduction")} of income carries no federal income tax in ${f("year")}, for ${f("who")}. ${txcOlderRule(f)} The 12% band ends at ${f("twelveTo")} of taxable income. Money you move counts as income of that year. Each move has its own wait: taken out within ${f("convertYears", null, 1)} years and before age ${f("freeAge", null, 1)}, it can cost ${f("earlyTax", null, 1)}% extra.`,
    steps: [
      "Guess the year's income in the fall.",
      "Pick the band you want to stay in, and find the room.",
      "Move that much, and set aside the tax from your cash.",
      "Do it again the next low year. Each move gets its own clock.",
    ],
    watch:
      "A move cannot be undone. The money you move can make more of your Social Security taxed, and can raise the price of health cover from the marketplace or of Medicare. Check that first.",
    rows: [
      "standardDeduction",
      "stdOlder",
      "stdOlderAge",
      "twelveTo",
      "convertYears",
      "freeAge",
      "earlyTax",
      "noUndo",
      "ssTaxed",
    ],
    line: { on: "taxable", under: "twelveTo" },
    test: (Y, c) => prBoth(prHolds(c, "pre"), Y.known ? Y.taxable <= txcFig("twelveTo", Y.filing) : null),
    need: "your pay, or which of your accounts holds pre-tax money",
    go: ["takeout", "bridge", "See the years before full retirement"],
  },
  {
    id: "bigyears",
    name: "The big catch-up years",
    one: "For four years in your early sixties, the 401(k) takes more than at any other age.",
    fits: "You are close to those ages, you still work, and you can live on less of your pay.",
    notFits: "Those years are far away, or your plan does not offer it. Or the usual limit is not full yet.",
    know: f =>
      `At ages ${f("catchUpHigherFrom", null, 1)} to ${f("catchUpHigherTo", null, 1)} you can add ${f("k401CatchUpHigher")} to the usual ${f("k401")} in ${f("year")}. From ${f("catchUpAge", null, 1)} to the year before, and after, the extra is ${f("k401CatchUp")}. If your pay from this employer was over ${f("rothCatchUpWage")} the year before, the extra has to go in as Roth.`,
    steps: [
      "Ask HR whether the plan offers the higher amount.",
      "Set the percent in January, so it spreads over the year.",
      "If it has to be Roth, plan for a smaller paycheck.",
      "Look at it again each January.",
    ],
    watch: "It goes by your age at the end of the year, not by your birthday.",
    rows: [
      "catchUpHigherFrom",
      "catchUpHigherTo",
      "k401CatchUpHigher",
      "k401",
      "catchUpAge",
      "k401CatchUp",
      "rothCatchUpWage",
    ],
    you: Y =>
      Y.age == null
        ? ""
        : Y.age < txcFig("catchUpHigherFrom")
          ? `You are ${Y.age}. These years start in ${txcFig("catchUpHigherFrom") - Y.age} years.`
          : Y.age > txcFig("catchUpHigherTo")
            ? `You are ${Y.age}. These years are past for you.`
            : `You are ${Y.age}. You are in these years now.`,
    test: Y => (Y.age == null ? null : Y.age >= txcFig("catchUpHigherFrom") - 1 && Y.age <= txcFig("catchUpHigherTo")),
    go: ["nxa", "", "See your accounts and limits"],
  },
  {
    id: "leavework",
    name: "Use the 401(k) of the job you leave",
    one: "Leave a job late enough in life and that job's 401(k) can pay you with no extra tax for being early.",
    fits: "You plan to stop work, or change jobs, in the years just before IRA money opens up.",
    notFits:
      "The money is in an IRA or in the plan of an older job: the rule covers only the plan of the job you leave then.",
    know: f =>
      `Money taken before age ${f("freeAge", null, 1)} usually costs ${f("earlyTax", null, 1)}% extra. The extra does not apply to the plan of the job you leave in or after the year you turn ${f("leaveAge", null, 1)}. Income tax still applies. For many public safety workers with a plan of a public employer the age is ${f("safetyAge", null, 1)}.`,
    steps: [
      "Leave the money in the plan. Do not move it to an IRA yet.",
      "Ask the plan whether it pays out in parts. Some pay only all at once.",
      "Move old 401(k) money into this plan before you leave, if the plan takes it.",
      "Take only what the year needs.",
    ],
    watch: "Once the money is in an IRA, this door is closed for it.",
    rows: ["freeAge", "earlyTax", "leaveAge", "safetyAge"],
    you: (Y, c) => {
      const at = workOptional(c).at;
      return Y.age == null || at == null
        ? ""
        : `You are ${Y.age}, and your plan says work is optional at about age ${at}. The rule starts the year you turn ${txcFig("leaveAge")}.`;
    },
    test: (Y, c) => {
      const at = Y.age == null ? null : workOptional(c).at;
      return prBoth(prHolds(c, "pre"), at == null ? null : at >= txcFig("leaveAge") && at < txcFig("freeAge"));
    },
    need: "the age work is optional on your plan, or which of your accounts holds pre-tax money",
    go: ["ages", "", "See your two ages"],
  },
  {
    id: "iragift",
    name: "Give straight from an IRA",
    one: "Later in life, your IRA can send a gift to a charity for you, and it never counts as your income.",
    fits: "You are old enough, you give to charity, and you have IRA money you would be taxed on.",
    notFits: "You are younger than the age, or you want to give to a donor-advised fund: the rule leaves those out.",
    know: f =>
      `From age ${f("qcdAge", null, 1)} you can send up to ${f("qcdMost")} in ${f("year")} from an IRA to charities with no tax on it.`,
    steps: [
      "Pick the charity and check it in the IRS search.",
      "Ask the IRA company for a gift paid directly to the charity.",
      "Do it early in December or before, so it lands in the year.",
      "Tell your tax preparer. The form from the IRA does not always show it.",
    ],
    watch: "The check has to go from the IRA to the charity. If it goes to you first, it is your income.",
    rows: ["qcdAge", "qcdMost"],
    you: Y =>
      Y.age == null
        ? ""
        : Y.age >= txcFig("qcdAge")
          ? `You are ${Y.age}. The age is met.`
          : `You are ${Y.age}. It opens in about ${Math.ceil(txcFig("qcdAge") - Y.age)} years. It may matter sooner for a parent.`,
    test: (Y, c) => prBoth(prHolds(c, "pre"), Y.age == null ? null : Y.age >= txcFig("qcdAge")),
    need: "your age, or which of your accounts holds pre-tax money",
    go: ["giving", "", "Open your giving"],
  },
  {
    id: "cashgift",
    name: "A deduction for gifts with no list",
    one: "You can take the standard deduction and still get something back for cash gifts to charity.",
    fits: "You take the standard deduction and give cash to charity.",
    notFits: "You list your deductions one by one, or you give things and not cash.",
    know: f =>
      `Up to ${f("cashGift")} of cash gifts to a charity comes off your income, for ${f("who")}, on top of the standard deduction of ${f("standardDeduction")}.`,
    steps: [
      "Check that the group is a charity in the IRS search.",
      "Give by card, check or transfer, not in bills.",
      "Keep the receipt.",
      "Give the total to your tax preparer or your software.",
    ],
    watch: "Gifts of clothes or stock do not count for this one, and neither does money to a donor-advised fund.",
    rows: ["cashGift", "standardDeduction"],
    test: () => null,
    need: "whether you give cash to charity",
    go: ["giving", "", "Open your giving"],
  },
  {
    id: "jobschool",
    name: "Let your job pay for school or your student loan",
    one: "An employer can pay for classes, or pay on your student loan, and you are not taxed on it.",
    fits: "Your employer has a written program for it. Many people have one and never asked.",
    notFits: "Your employer has no program. Then ask whether they would start one.",
    know: f =>
      `Up to ${f("schoolHelp")} in ${f("year")} is not counted as your pay. Classes do not have to be about your job. Payments on a student loan for your own schooling count too.`,
    steps: [
      'Ask HR: "Do we have an educational assistance program, and does it cover student loans?"',
      "Read whether you have to stay for some time after.",
      "Ask before you sign up. Most programs do not pay for the past.",
      "Send the loan or class papers they ask for.",
    ],
    watch: "What the job paid cannot also be used for a school tax credit or the student loan deduction.",
    rows: ["schoolHelp"],
    test: () => null,
    need: "whether your employer has a program",
    go: ["benefits", "", "Open your benefits"],
  },
  {
    id: "spendpretax",
    name: "Pay the bills you already have before tax",
    one: "Health costs and the trip to work can come out of your pay before tax is taken.",
    fits: "Your employer offers it and you have these costs every year anyway.",
    notFits:
      "You have no steady health costs, or you put money in an HSA: the usual health FSA and an HSA do not go together.",
    know: f =>
      `In ${f("year")} up to ${f("fsaMost")} goes into a health FSA. If the plan allows it, up to ${f("fsaCarry")} moves on to the next year and the rest is lost. Some plans give extra weeks to spend it in place of that. For the trip to work, up to ${f("transitMonth")} a month for transit and ${f("parkingMonth")} a month for parking.`,
    steps: [
      "Add up last year's health costs that insurance did not pay.",
      "Pick a number you are sure to use.",
      "Turn on the transit benefit. Most plans let you change it each month.",
      "Put the last day to spend it on your calendar.",
    ],
    watch: "Money left in a health FSA can be lost. Start low.",
    rows: ["fsaMost", "fsaCarry", "transitMonth", "parkingMonth"],
    test: () => null,
    need: "what your employer offers",
    go: ["benefits", "", "Open your benefits"],
  },
  {
    id: "familygift",
    name: "Give to family a little each year",
    one: "Each year you can give each person an amount with no gift tax return and no tax for them.",
    fits: "Your own retirement is funded and you would like to help while you can see it used.",
    notFits: "You may need the money yourself. Or the person gets help that depends on what they own.",
    know: f =>
      `In ${f("year")} the first ${f("giftYear")} you give to each person does not count as a taxable gift. A married couple can each give that much to the same person.`,
    steps: [
      "Check your own plan first, with the gift taken out.",
      "Pick who, how much and whether it repeats. Say it out loud to them.",
      "Give before the year ends. Room that is not used does not move on.",
      "Over the amount for one person, file a gift tax return. That does not mean you owe.",
    ],
    watch: "A gift of an investment keeps the price you paid. The person pays the tax on your gain when they sell.",
    rows: ["giftYear"],
    test: () => null,
    need: "whether you want to give",
    go: ["moves", "", "Try a gift on your plan"],
  },
  {
    id: "saversmatch",
    name: "The Saver's Match",
    one: "Put money into retirement on a lower income, and the government adds up to half of it.",
    fits: "Your income is under the line, and you can put something into an IRA or a plan at work this year.",
    notFits:
      "You are a full-time student, someone claims you on their return, or your income is over the last line. Or high-interest debt comes first.",
    know: f =>
      `From ${f("year")} the match is ${f("matchRate", null, 1)}% of what you put in, counted on up to ${f("matchUpTo")} for each person. That is the full match with income up to ${f("matchFrom")}, for ${f("who")}. Above it the match gets smaller, and it ends at ${f("matchTo")}. Income here has your pre-tax money into a plan at work and a deducted IRA in it: putting more in does not bring you under the line. You have to be ${f("matchAge", null, 1)} or older at the end of the year.`,
    steps: [
      "Put money into an IRA or your plan at work during the year.",
      "Keep the statement that shows what went in.",
      "Ask for the match on your tax return. It has its own form.",
      "Say which account the match goes to: a traditional IRA or the pre-tax side of your plan at work. It cannot go straight into a Roth account.",
    ],
    watch: "Money you took out of a retirement account in the last years can make the match smaller.",
    watchFig: f => `A match under ${f("matchCash")} can come as a refund with your return, if you ask for that.`,
    rows: ["matchRate", "matchUpTo", "matchFrom", "matchTo", "matchAge", "matchAddBack", "matchPlace", "matchCash"],
    line: { on: "all", from: "matchFrom", to: "matchTo" },
    you: Y => {
      const M = prMatch(Y);
      return !M
        ? ""
        : M.pct
          ? `On your income the match is ${M.pct}% of what you put in: up to ${money(M.most)} a year for one person.`
          : "On your income there is no match this year.";
    },
    test: (Y, c) => {
      const M = prMatch(Y);
      return c.work === "Student" || (Y.age != null && Y.age < txcFig("matchAge")) ? false : M ? !!M.pct : null;
    },
    need: "your pay",
    go: ["nxa", "", "See your accounts and limits"],
  },
];
/* THE STRATEGIES THAT WAIT: by name, with the figure or the rule that nobody has checked yet. */
const PR_WAIT = [
  ["Steady early withdrawals from an IRA (72(t) payments)", "The interest rate cap for 2027 and the life tables."],
  [
    "Several years of gifts in one year, and a donor-advised fund",
    "The new floor under the gift deduction, and the 2027 limit on state and local tax.",
  ],
  ["Move college savings to a Roth IRA", "The lifetime limit and how long the account has to be open."],
  ["Company stock out of a 401(k) at a lower rate", "The rule's own tests. Its page was not opened."],
  [
    "Long-term care premiums as a health cost",
    "The 2027 premium limits were read. The floor that health costs have to pass was not.",
  ],
  ["The extra deduction for people over a set age", "The income line where it fades in 2027."],
  ["An ABLE account", "The age by which the disability has to start, and the state rules."],
  ["When to take Social Security", "The 2027 figures of ssa.gov, which does not open from the build machine."],
  ["Keep income low for cheaper health cover", "The 2027 poverty lines and premium shares."],
  [
    "Trust and estate moves",
    "State rules differ too much for one card. The federal line was read and is far above most plans.",
  ],
  [
    "Business income under the line (deduction for your own business)",
    "It is a link in Tax chains. The limits over the line were not checked.",
  ],
];
/* EVERY STRATEGY FOR ONE PROFILE: the words with their figures, the sources, the player's number next to the
   line, and what the first test reads (true, false, or null). */
function prOf(c) {
  const Y = txcYou(c),
    f = (id, key, plain) => prFig(Y, id, key, plain);
  return {
    year: TAX27.year,
    you: Y,
    list: PR_LIST.map(s => {
      let test = null,
        you = "";
      try {
        test = s.test(Y, c);
        you = s.you ? s.you(Y, c) : "";
      } catch (e) {
        report(e, "prolib.js: prOf");
      }
      return Object.assign({}, s, {
        know: s.know(f),
        watch: s.watchFig ? s.watchFig(f) + " " + s.watch : s.watch,
        you,
        test: test === true || test === false ? test : null,
        line: s.line && !(s.line.joint && Y.filing !== "joint") ? txcLine(s.line, Y) : null,
        sources: s.rows
          .concat(s.also || [])
          .map(txcSource)
          .filter((x, n, a) => x && a.indexOf(x) === n),
      });
    }),
  };
}
const PR_GROUPS = [
  [true, "Your numbers meet the first test", "Read these first. The card says who it does not fit."],
  [null, "One answer is missing", "The game does not know one thing yet. The card names it."],
  [false, "For another time", "The first test reads no on your numbers today. That can change."],
];
function prRow(s) {
  return `<button class="rowbtn" data-a="propen" data-v="${s.id}" data-fid="pr:row"><span style="min-width:0"><b>${esc(s.name)}</b><div class="tiny muted">${esc(s.one)}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`;
}
function prCard(s, Y) {
  const g = s.go && typeof ACT[s.go[0]] === "function" ? s.go : null,
    mine = [
      s.line
        ? txcLineWords(s.line, Y) +
          (s.lineNote ? " " + s.lineNote : "") +
          (Y.given ? "" : " Your pay before taxes is the game's guess from your take-home pay.")
        : "",
      s.you,
      s.test === null && s.need ? "Not known yet: " + s.need + "." : "",
    ].filter(Boolean);
  return (
    `<div class="small">${esc(s.one)}</div>` +
    `<div class="tile stack" style="gap:4px" data-fid="pr:fit"><div class="small"><b>Who it fits:</b> ${esc(s.fits)}</div><div class="small"><b>Who it does not fit:</b> ${esc(s.notFits)}</div></div>` +
    `<div class="card stack" style="gap:8px"><div class="small" data-fid="pr:know"><b>The rule:</b> ${esc(s.know)}</div>` +
    (mine.length
      ? `<div class="tile small stack" style="gap:4px" data-fid="pr:you">${mine.map(x => `<div>${esc(x)}</div>`).join("")}</div>`
      : "") +
    `<div class="small"><b>How people do it</b></div><ol class="small" style="margin:0;padding-left:20px">${s.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` +
    `<div class="small"><b>Watch:</b> ${esc(s.watch)}</div>` +
    `<details class="math" data-fid="pr:src"><summary>Where the figures are from</summary><div class="inner tiny stack" style="gap:4px">${s.sources.map(x => `<div style="overflow-wrap:anywhere">${esc(x)}</div>`).join("")}</div></details></div>` +
    (g ? `<button class="primary wide" data-a="${g[0]}" data-v="${g[1]}">${esc(g[2])}</button>` : "") +
    (W.added === s.id
      ? `<div class="tile small" role="status">On your Next Steps: ask about ${esc(s.name)}.</div>`
      : `<button class="ghost wide" data-a="prstep" data-v="${s.id}">Add "ask about this" to my Next Steps</button>`) +
    `<button class="ghost wide" data-a="propen" data-v="">All the strategies</button>`
  );
}
function prSheet() {
  const c = C(),
    K = prOf(c),
    Y = K.you,
    s = K.list.find(x => x.id === (W && W.id));
  let b = head("Plan", s ? esc(s.name) : "Strategy library");
  if (s) b += prCard(s, Y);
  else {
    b +=
      `<div class="small muted">${K.list.length} bigger strategies that planners use, in plain words: who each one fits, who it does not, the ${K.year} rule, and how people do it. Every figure has its source and the day it was checked.</div>` +
      `<div class="tile small" data-fid="pr:top">${Y.known ? `Sorted by your numbers: ${esc(Y.who)}, income of about <b>${money(Y.income)}</b>${Y.age ? ", age " + Y.age : ""}.${Y.given ? "" : " Your pay before taxes is the game's guess from your take-home pay."}` : "Your pay is not known yet, so few of these are sorted for you."} <button class="ghost slim" data-a="taxv" style="display:block;min-height:44px;margin-top:6px">Open Your tax view</button></div>` +
      PR_GROUPS.map(([k, t, one]) => {
        const L = K.list.filter(x => x.test === k);
        return L.length
          ? `<div class="stack" style="gap:8px" data-fid="pr:group" data-k="${k === null ? "ask" : k ? "yes" : "no"}"><div><h3 style="margin:0">${t}</h3><div class="tiny muted">${one}</div></div><div class="prgrid">${L.map(prRow).join("")}</div></div>`
          : "";
      }).join("") +
      `<details class="math" data-fid="pr:wait"><summary>${PR_WAIT.length} strategies that wait</summary><div class="inner stack small" style="gap:6px"><div>These are known strategies. Each one has a figure or a rule that is not checked for ${K.year} yet, so it is not here with numbers.</div>${PR_WAIT.map(w => `<div><b>${esc(w[0])}.</b> <span class="muted">Not checked: ${esc(w[1])}</span></div>`).join("")}</div></details>`;
  }
  return (
    b +
    `<div class="tiny muted" data-fid="pr:note">Coaching and education, not tax or investment advice. The library explains federal rules for ${K.year}. It moves no money and files nothing. State rules differ. Check a strategy with a tax preparer or a fee-only CFP before you use it.</div>` +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* The rows of the spreadsheet of the plan: the space over the 401(k) limit, and the room under the 12% line. */
function prBook(c) {
  const Y = txcYou(c),
    P = prPlan(Y),
    all = P.all,
    own = P.own,
    top = txcFig("twelveTo", Y.filing),
    rows = [
      {
        id: "pr_plan_total",
        label: "All money into one 401(k), the most in " + TAX27.year,
        v: all,
        note: txcSource("planTotal"),
      },
      {
        id: "pr_plan_own",
        label: "Your own part, the most" + (P.extra > 0 ? ", with the extra for your age" : ""),
        v: own,
        note: txcSource("k401"),
      },
      {
        id: "pr_plan_space",
        label: "Space for employer and after-tax money",
        v: all - own,
        f: "={pr_plan_total}-{pr_plan_own}",
      },
    ];
  if (!Y.known) return { title: "Strategy library", rows: [] };
  rows.push(
    { id: "pr_taxable", label: "Taxable income for the lines", v: Y.taxable, note: "From Tax chains." },
    { id: "pr_twelve", label: "The 12% band ends at", v: top, note: txcSource("twelveTo") },
    {
      id: "pr_twelve_room",
      label: "Room in that band",
      v: Math.max(0, top - Y.taxable),
      f: "=MAX(0,{pr_twelve}-{pr_taxable})",
    }
  );
  return { title: "Strategy library", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(prBook) < 0) BOOK_PARTS.push(prBook);

kitScreen(
  "prolib",
  "Strategy library",
  "The bigger tax and account strategies, each with who it fits and its 2027 rule.",
  "Open one to read the rule, the steps and the source. It explains and moves no money."
);
Object.assign(ACT, {
  /* data-v: a strategy to open, or nothing for the list */
  prolib: t => {
    const id = (t && t.dataset && t.dataset.v) || "";
    W = { kind: "prolib", id: PR_LIST.some(x => x.id === id) ? id : "", added: "" };
    sheet(prSheet);
  },
  propen: t => {
    const id = t.dataset.v || "";
    if (id && !PR_LIST.some(x => x.id === id)) return;
    W.id = id;
    W.added = "";
    drawSheet();
  },
  prstep: t => {
    const s = PR_LIST.find(x => x.id === t.dataset.v),
      c = C();
    if (!s) return;
    const x = plX(c),
      td = todayISO();
    if (!x.plan.some(p => p.a === "prolib" && p.v === s.id && plOpen(p)))
      x.plan.push({
        id: plId(),
        t: "Ask about: " + s.name,
        s: "Read the card, then ask your planner or tax preparer.",
        a: "prolib",
        v: s.id,
        mins: 10,
        when: td,
        slot: "Any",
        st: "todo",
        made: td,
      });
    W.added = s.id;
    save();
    drawSheet();
  },
});
kitMenu("Strategy library", "prolib", "Bigger tax and account strategies, with who each one fits", "chains");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("chains") >= 0) || MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("prolib") < 0)
    grp[3].splice(grp[3].indexOf("chains") >= 0 ? grp[3].indexOf("chains") + 1 : grp[3].length, 0, "prolib");
}
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.prolib = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.prolib =
    "strategy backdoor roth mega after-tax hsa solo 401k loss harvesting gains conversion ladder rule of 55 charity gift qcd fsa planner pro";
