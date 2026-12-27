/* ============================================================================
   SLAM the Game: features/chains.js
   PURPOSE     Tax-path chains: one move that opens the next (run SLAM-GAME-ALL-1, order item 3). Five
               chains of federal tax rules for 2027. Each link of a chain has the move, the rule to know
               (with its figures), what it opens, how to follow it, the paper to keep, and the source of
               each figure with the day it was checked. Where a link has an income line, the sheet puts
               the player's own income next to it.
   INPUT       The profile: the answers of Your tax view (taxvCalc: the filing status, pay before taxes,
               pre-tax contributions), c.age, c.x.txc = { "<chain>:<link>": true } (the papers the player
               has). Old saves have none of it. The open sheet (W.kind): chains, with W.id (the open chain).
   OUTPUT      Functions: txcFig, txcSource, txcYou, txcLine, txcOf, txcSheet, txcBook. Actions (ACT):
               chains, txcopen, txcpaper. Menu: "Tax chains".
   DEPENDS ON  data/rules2027.js (TAX27: every figure and its source, made by tools/game_rules27_build.mjs
               from data/reference-2026.json; do not type a figure here), features/taxview.js (taxvCalc,
               TAXV_FILING), core/engine.js (money), screens/ui.js (head, mathBox), features/kit.js,
               features/assume.js (AS_NO_RATES), features/book.js.
   RULES       No figure is typed in this file: a link names rows of TAX27, and txcFig reads them. Each
               link shows the source of its rows. The sheet explains: it moves no money, it gives no
               verdict, and it says that each rule counts income in its own way. Federal rules only.
   ========================================================================= */
const TXC_FILING = {
  single: "a single person",
  joint: "a married couple filing together",
  head: "a head of household",
};
const TXC_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* "2026-12-26" is "Dec 26 2026" */
function txcDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  return m ? TXC_MONTH[+m[2] - 1] + " " + +m[3] + " " + m[1] : "";
}
/* ONE FIGURE of the 2027 rules, for a filing status or a key (one, two, three). null when the row is not there. */
function txcFig(id, key) {
  const r = TAX27.rows[id];
  if (!r) return null;
  if (typeof r.v === "number") return r.v;
  return r.v[key] != null ? r.v[key] : null;
}
/* THE SOURCE OF ONE ROW in words: the document, its section, where it is, and the day it was checked. */
function txcSource(id) {
  const r = TAX27.rows[id],
    s = r && TAX27.src[r.src];
  if (!s) return "";
  return (
    s.cite +
    (r.sec ? ", " + r.sec : "") +
    " (" +
    s.url.replace(/^https:\/\//, "") +
    "). Checked " +
    txcDay(s.checked) +
    (s.again ? ", and read again on irs.gov on " + txcDay(s.again) : "") +
    "." +
    (s.standing ? " A standing rule on that page, not a figure for one tax year." : "")
  );
}
/* THE CHAINS. A link: move, know (the rule, with figures read by f), opens, follow, keep, rows (the rows of
   TAX27 it shows), and line (the income line the player's income is put next to):
   { on: "income" | "taxable", from, to } for a range that fades, { on, under } for one line. */
const TXC_CHAINS = [
  {
    id: "pretax",
    name: "Pre-tax pay first",
    one: "Money that goes into a 401(k) before tax comes off the income that other rules look at. One move can open the next ones.",
    fits: "You have a 401(k) or a plan like it at work, and your income is near one of the lines below.",
    notFits: "You have no plan at work, or your income is far under every line: the doors below are already open.",
    links: [
      {
        move: "Put pay into the 401(k) at work, before tax",
        know: f =>
          `For ${f("year")} an employee can put in up to ${f("k401")}. From the year you turn ${f("catchUpAge", null, 1)}: ${f("k401CatchUp")} more. At ages ${f("catchUpHigherFrom", null, 1)} to ${f("catchUpHigherTo", null, 1)}: ${f("k401CatchUpHigher")} more, in place of the ${f("k401CatchUp")}. If last year's pay from this employer was over ${f("rothCatchUpWage")}, that extra goes in as Roth, so it does not lower your income.`,
        opens: "Each pre-tax dollar lowers the income that the next links count.",
        follow: "The money goes in from your paychecks during the year. You set the percent with your employer.",
        keep: "Your last pay stub of the year and your W-2. Both show what went in.",
        rows: ["k401", "k401CatchUp", "k401CatchUpHigher", "rothCatchUpWage"],
      },
      {
        move: "Then a traditional IRA that you can deduct",
        know: f =>
          `With a plan at work, the deduction for a traditional IRA fades out between ${f("iraDeductFrom")} and ${f("iraDeductTo")} of income, for ${f("who")}. Under the first line the whole amount counts. The most that goes into an IRA is ${f("ira")}, and ${f("iraCatchUp")} more from the year you turn ${f("catchUpAge", null, 1)}.`,
        opens:
          "A deducted IRA lowers your income tax and your taxable income. It does not lower the income for the Roth IRA line: there it is added back.",
        follow:
          "You open the IRA yourself. These two lines are for a person with a plan at work. Other cases have their own lines, which the game does not hold.",
        keep: "The statement from the IRA that shows what you paid in, and for which year.",
        rows: ["iraDeductFrom", "iraDeductTo", "ira", "iraCatchUp"],
        line: { on: "income", from: "iraDeductFrom", to: "iraDeductTo" },
      },
      {
        move: "Or a Roth IRA, when the deduction is closed",
        know: f =>
          `You can pay into a Roth IRA in full with income under ${f("rothFrom")}, for ${f("who")}. The amount fades out up to ${f("rothTo")}.`,
        opens: "Nothing on this year's return. A Roth IRA is taxed now and is for later.",
        follow:
          "The IRA limit is one limit for both kinds together. For this line, an IRA deduction and a student loan interest deduction go back into your income. Pre-tax money in the 401(k) stays out of it.",
        keep: "The statement from the IRA that shows what you paid in, and for which year.",
        rows: ["rothFrom", "rothTo", "rothAddBack"],
        line: { on: "income", from: "rothFrom", to: "rothTo" },
      },
      {
        move: "Student loan interest comes back into reach",
        know: f =>
          `The deduction for student loan interest fades out between ${f("loanInterestFrom")} and ${f("loanInterestTo")} of income, for ${f("who")}.`,
        opens: "Income under this line lets the interest come off. That lowers your taxable income for the next link.",
        follow:
          "Money from the first two links lowers the income for this line. Your loan servicer reports the interest you paid in the year.",
        keep: "The yearly interest statement from the servicer.",
        rows: ["loanInterestFrom", "loanInterestTo"],
        line: { on: "income", from: "loanInterestFrom", to: "loanInterestTo" },
      },
      {
        move: "And long-term gains can fall in the 0% band",
        know: f =>
          `Long-term gains are taxed at 0% while your taxable income is at or under ${f("gainsZeroTo")}, for ${f("who")}. Taxable income is your income less the standard deduction of ${f("standardDeduction")}.`,
        opens: 'The chain "A low-income year" starts from this line.',
        follow: "The gain itself counts toward the line.",
        keep: "The sale record from the brokerage: what you paid and what you sold for.",
        rows: ["gainsZeroTo", "standardDeduction"],
        line: { on: "taxable", under: "gainsZeroTo" },
      },
    ],
  },
  {
    id: "lowyear",
    name: "A low-income year",
    one: "A year with little pay (between jobs, back in school, the first year with no paycheck) has room that a higher year does not have.",
    fits: "Your income this year is well under a usual year, and you have investments with a gain or money in a pre-tax account.",
    notFits:
      "Your income is the same as every year, or the year's income also decides help you receive (health cover, food help, school aid): there the extra income can cost more than the tax it saves.",
    links: [
      {
        move: "Count the standard deduction first",
        know: f =>
          `The first ${f("standardDeduction")} of income is taxed at nothing, for ${f("who")}. ${txcOlderRule(f)}`,
        opens:
          "Income up to this amount carries no federal income tax: a little work, interest, or money moved from a pre-tax account to a Roth account.",
        follow: "Add up the year's income before December ends. Room that is not used does not carry to the next year.",
        keep: "Your running total of the year's income.",
        rows: ["standardDeduction", "stdOlder", "stdOlderAge"],
      },
      {
        move: "Then long-term gains at 0%",
        know: f =>
          `Above the standard deduction, long-term gains are taxed at 0% while your taxable income is at or under ${f("gainsZeroTo")}.`,
        opens:
          "A sale at a gain inside this room, bought again, sets a higher starting price. A later sale is then taxed on less.",
        follow:
          "The gain itself counts as income for this line. If you get Social Security, a gain or money moved to a Roth account can make more of it taxed. Your state may tax the gain.",
        keep: "The sale record from the brokerage: what you paid and what you sold for.",
        rows: ["gainsZeroTo", "ssTaxed"],
        line: { on: "taxable", under: "gainsZeroTo" },
      },
      {
        move: "Above that line, 15%",
        know: f =>
          `From there up to ${f("gainsFifteenTo")} of taxable income, the rate on long-term gains is 15%. With income over ${f("gainExtraFrom")}, an extra ${f("gainExtra", null, 1)}% tax on investment income can come on top.`,
        opens: "Knowing both lines lets you spread one large sale over two tax years.",
        follow: "A sale in December and a sale in January fall in different tax years.",
        keep: "The sale records of both years.",
        rows: ["gainsFifteenTo", "gainExtra", "gainExtraFrom"],
        line: { on: "taxable", under: "gainsFifteenTo" },
      },
    ],
  },
  {
    id: "ages",
    name: "Birthdays that open room",
    one: "Some room opens by age and by nothing else. The year you reach the age is the year it starts.",
    fits: "You are near one of the ages below and you already fill the usual limit, or plan to.",
    notFits:
      "You are years from the first age, or the usual limit is still far from full: the usual limit comes first.",
    links: [
      {
        move: "The year you turn the first age",
        know: f =>
          `From the year you turn ${f("catchUpAge", null, 1)}: ${f("k401CatchUp")} more in a 401(k), and ${f("iraCatchUp")} more in an IRA. If last year's pay from this employer was over ${f("rothCatchUpWage")}, the extra in the 401(k) goes in as Roth.`,
        opens: "More room each year from that year on.",
        follow:
          "The extra amount counts for the whole year in which you reach the age. The same Roth rule holds for the next links.",
        keep: "Your last pay stub of the year and your W-2.",
        rows: ["catchUpAge", "k401CatchUp", "iraCatchUp", "rothCatchUpWage"],
        age: "catchUpAge",
      },
      {
        move: "Four years with the most room",
        know: f =>
          `At ages ${f("catchUpHigherFrom", null, 1)} to ${f("catchUpHigherTo", null, 1)}: ${f("k401CatchUpHigher")} more in a 401(k), in place of the ${f("k401CatchUp")}.`,
        opens: "The largest yearly room there is, for those years only.",
        follow: "The plan at work has to offer it. Ask the plan.",
        keep: "Your last pay stub of the year and your W-2.",
        rows: ["catchUpHigherFrom", "catchUpHigherTo", "k401CatchUpHigher"],
        age: "catchUpHigherFrom",
      },
      {
        move: "After those years",
        know: f =>
          `After age ${f("catchUpHigherTo", null, 1)} the extra amount in a 401(k) is ${f("k401CatchUp")} again.`,
        opens: "Nothing new. The room goes back to what it was.",
        follow: "No step. The plan applies it.",
        keep: "Your last pay stub of the year and your W-2.",
        rows: ["catchUpHigherTo", "k401CatchUp"],
        age: "catchUpHigherTo",
        after: true,
      },
    ],
  },
  {
    id: "child",
    name: "A child on the return",
    one: "A child changes which lines apply, and then opens two credits. Each one has its own test.",
    fits: "A child lives with you and you support the child.",
    notFits: "No child is on your return. The lines and the credits here do not apply.",
    links: [
      {
        move: "The filing status",
        know: f =>
          `The standard deduction is ${f("standardDeduction", "head")} for a head of household, next to ${f("standardDeduction", "single")} for a single person.`,
        opens: "More income taxed at nothing, before any credit.",
        follow:
          "Head of household is for an unmarried person who pays more than half the cost of the home of a child or another dependent. The test has more parts: check it for your own return.",
        keep: "Records of what you paid for the home in the year.",
        rows: ["standardDeduction"],
      },
      {
        move: "Then the Child Tax Credit",
        know: f =>
          `The Child Tax Credit is up to ${f("ctcPerChild")} for each child who is under ${f("childUnder", null, 1)} at the end of the year. Up to ${f("ctcPaidBack")} of it can be paid to you when you owe less tax than that. That part generally needs pay from work of at least ${f("childEarned")}, and it grows with that pay.`,
        opens: "A credit comes off the tax itself, dollar for dollar.",
        follow: "The credit fades at higher incomes. The game does not hold those lines.",
        keep: "The child's Social Security number, and proof that the child lived with you.",
        rows: ["ctcPerChild", "ctcPaidBack", "childUnder", "childEarned"],
      },
      {
        move: "Then the earned income credit",
        know: f =>
          `The earned income credit is at most ${f("eitcMost", "one")} with one child, ${f("eitcMost", "two")} with two and ${f("eitcMost", "three")} with three or more. It ends at income of ${f("eitcEndsOther", "one")}, ${f("eitcEndsOther", "two")} and ${f("eitcEndsOther", "three")} (${f("eitcEndsJoint", "one")}, ${f("eitcEndsJoint", "two")} and ${f("eitcEndsJoint", "three")} on a joint return). With investment income over ${f("eitcInvest")} in the year there is no credit.`,
        opens: "This credit is paid to you in full when you owe no tax.",
        follow:
          "Interest, dividends and gains count against it: over the line for investment income, there is no credit. It is for income from work. It rises with the first dollars of pay, stays level, then fades out.",
        keep: "Your pay records for the year.",
        rows: ["eitcMost", "eitcEndsOther", "eitcEndsJoint", "eitcInvest"],
      },
    ],
  },
  {
    id: "self",
    name: "Working for yourself",
    one: "The deduction for business income has one line to know. Pre-tax savings move your income toward it.",
    fits: "You have profit from your own work: a business, freelance work or gigs.",
    notFits: "All your pay is a paycheck from an employer. This deduction is not for wages.",
    links: [
      {
        move: "Know the line of the business income deduction",
        know: f =>
          `The deduction for business income counts in full while your taxable income is at or under ${f("qbiFullUnder")}, for ${f("who")}.`,
        opens: "Under the line, the full deduction. Above it, limits begin that depend on the kind of work.",
        follow: "You take it on your own return. It does not lower the tax for Social Security and Medicare.",
        keep: "The profit and loss of the business for the year.",
        rows: ["qbiFullUnder"],
        line: { on: "taxable", under: "qbiFullUnder" },
      },
      {
        move: "Pre-tax retirement money moves you toward the line",
        know: f =>
          `A person who works for themselves can have a 401(k) of their own. The employee's share is up to ${f("k401")} for ${f("year")}.`,
        opens: "Lower taxable income, toward the line of the first link.",
        follow:
          "It also lowers the business income that the deduction is worked out on. The two pull against each other, so work it out both ways.",
        keep: "The statement of the plan that shows what went in, and for which year.",
        rows: ["k401"],
      },
      {
        move: "The standard deduction still counts",
        know: f =>
          `The deduction for business income comes on top of the standard deduction of ${f("standardDeduction")}, for ${f("who")}.`,
        opens: "Both come off before the tax is worked out.",
        follow: "No step. Both are on the same return.",
        keep: "Your return of the year before, to see both lines.",
        rows: ["standardDeduction"],
      },
    ],
  },
];
/* The larger standard deduction by age, in words. */
function txcOlderRule(f) {
  return `From the year you turn ${f("stdOlderAge", null, 1)} it is ${f("stdOlder")} more, and the same again for a husband or wife of ${f("stdOlderAge", null, 1)} or older.`;
}
/* THE PLAYER'S OWN INCOME FOR THE LINES, from Your tax view: income is pay before taxes less the pre-tax
   contributions; taxable is that less the 2027 standard deduction. given is false while pay before taxes is
   still the game's guess from the take-home pay. */
function txcYou(c) {
  let T = null;
  try {
    T = taxvCalc(c);
  } catch (e) {
    report(e, "chains.js: txcYou");
  }
  const filing = T && TXC_FILING[T.filing] ? T.filing : "single",
    /* from 65 the standard deduction is larger (for the player; a spouse of 65 or older adds the same again) */
    older = c.age >= txcFig("stdOlderAge") ? txcFig("stdOlder", filing) : 0,
    std = txcFig("standardDeduction", filing) + older,
    known = !!T && T.gross > 0,
    income = known ? Math.max(0, T.gross - T.pre) : null;
  return {
    filing,
    who: TXC_FILING[filing],
    known,
    given: !!T && !!T.given,
    gross: known ? T.gross : null,
    pre: known ? T.pre : null,
    income,
    /* the income of the Saver's Match: pre-tax money into a plan at work and a deducted IRA count (Notice 2026-48, Q&A B-3) */
    all: known ? T.gross : null,
    std,
    older,
    taxable: income == null ? null : Math.max(0, income - std),
    age: c.age > 0 ? c.age : null,
  };
}
/* ONE LINE next to the player's income. side: under, inside, over. gap: how far from the line, in dollars. */
function txcLine(line, Y) {
  if (!line || !Y.known) return null;
  const mine = line.on === "taxable" ? Y.taxable : line.on === "all" ? Y.all : Y.income;
  if (line.under) {
    const at = txcFig(line.under, Y.filing);
    return { on: line.on, mine, at, side: mine <= at ? "under" : "over", gap: Math.abs(at - mine) };
  }
  const from = txcFig(line.from, Y.filing),
    to = txcFig(line.to, Y.filing);
  return {
    on: line.on,
    mine,
    from,
    to,
    side: mine < from ? "under" : mine < to ? "inside" : "over",
    gap: mine < from ? from - mine : mine < to ? mine - from : mine - to,
  };
}
/* The link's place by age: before (with the years to go), now, or past. */
function txcAge(l, Y) {
  if (!l.age || Y.age == null) return null;
  const at = txcFig(l.age),
    to = l.age === "catchUpHigherFrom" ? txcFig("catchUpHigherTo") : null;
  if (l.after) return Y.age > at ? { when: "now" } : { when: "before", years: at + 1 - Y.age };
  if (Y.age < at) return { when: "before", years: at - Y.age };
  if (to != null && Y.age > to) return { when: "past" };
  return { when: "now" };
}
/* EVERY CHAIN FOR ONE PROFILE: the figures in words, the source of each link, the player's income next to
   each line, and the papers the player has. */
function txcOf(c) {
  const Y = txcYou(c),
    have = (c.x && c.x.txc) || {},
    fig = (id, key, plain) => {
      if (id === "who") return Y.who;
      if (id === "year") return String(TAX27.year);
      const v = txcFig(id, key || Y.filing);
      return v == null ? "(not in the rules file)" : plain ? String(v) : money(v);
    },
    chains = TXC_CHAINS.map(ch => {
      const links = ch.links.map((l, i) => ({
        i,
        move: l.move,
        know: l.know(fig),
        opens: l.opens,
        follow: l.follow,
        keep: l.keep,
        /* one source line for each document the link reads */
        sources: l.rows.map(txcSource).filter((s, n, a) => s && a.indexOf(s) === n),
        rows: l.rows,
        line: txcLine(l.line, Y),
        age: txcAge(l, Y),
        paper: !!have[ch.id + ":" + i],
      }));
      return {
        id: ch.id,
        name: ch.name,
        one: ch.one,
        fits: ch.fits,
        notFits: ch.notFits,
        links,
        papers: links.filter(l => l.paper).length,
      };
    });
  return { year: TAX27.year, you: Y, chains };
}
function txcLineWords(L, Y) {
  const what =
      L.on === "taxable"
        ? "Your taxable income for this line"
        : L.on === "all"
          ? "Your income for this line, with your pre-tax retirement money counted in,"
          : "Your income for this line",
    about = `${what} is about ${money(L.mine)}`,
    at = L.at != null ? L.at : L.side === "over" ? L.to : L.from;
  if (Math.round(L.gap) === 0)
    return `${about}: right at the ${L.at != null ? "line" : L.side === "over" ? "second line" : "first line"} of ${money(at)}.`;
  if (L.at != null)
    return L.side === "under"
      ? `${about}: ${money(L.gap)} under the line of ${money(L.at)}.`
      : `${about}: ${money(L.gap)} over the line of ${money(L.at)}.`;
  return L.side === "under"
    ? `${about}: ${money(L.gap)} under the first line (${money(L.from)}).`
    : L.side === "inside"
      ? `${about}: between the two lines, ${money(L.gap)} over the first (${money(L.from)}).`
      : `${about}: ${money(L.gap)} over the second line (${money(L.to)}).`;
}
function txcAgeWords(A, Y) {
  return A.when === "before"
    ? `You are ${Y.age}. This opens in ${A.years} ${A.years === 1 ? "year" : "years"}.`
    : A.when === "past"
      ? `You are ${Y.age}. These years are past for you.`
      : `You are ${Y.age}. This is open for you now.`;
}
function txcLinkView(ch, l, Y, last) {
  return (
    `<div class="card stack" style="gap:6px" data-fid="txc:link" data-link="${ch.id}:${l.i}">` +
    `<div class="row" style="gap:8px;align-items:flex-start"><span class="pill" style="flex:none">${l.i + 1}</span><b style="min-width:0">${esc(l.move)}</b></div>` +
    `<div class="small"><b>Know:</b> ${esc(l.know)}</div>` +
    (l.line
      ? `<div class="tile small" data-fid="txc:you">${esc(txcLineWords(l.line, Y))}${Y.given ? "" : " Your pay before taxes is the game's guess from your take-home pay."}</div>`
      : "") +
    (l.age ? `<div class="tile small" data-fid="txc:age">${esc(txcAgeWords(l.age, Y))}</div>` : "") +
    `<div class="small"><b>Follow:</b> ${esc(l.follow)}</div>` +
    `<div class="small"><b>Keep:</b> ${esc(l.keep)}</div>` +
    `<button class="chip sm ${l.paper ? "on" : ""}" data-a="txcpaper" data-v="${ch.id}:${l.i}" aria-pressed="${l.paper}" style="align-self:flex-start">${l.paper ? "I have this paper ✓" : "I have this paper"}</button>` +
    `<details class="math" data-fid="txc:src"><summary>Where the figures are from</summary><div class="inner tiny stack" style="gap:4px">${l.sources.map(s => `<div>${esc(s)}</div>`).join("")}</div></details>` +
    `</div>` +
    (last
      ? ""
      : `<div class="small" data-fid="txc:opens" style="padding:0 12px"><span aria-hidden="true">↓</span> <b>This opens:</b> ${esc(l.opens)}</div>`)
  );
}
function txcSheet() {
  const c = C(),
    K = txcOf(c),
    Y = K.you,
    ch = K.chains.find(x => x.id === (W && W.id));
  let b = head("Plan", ch ? ch.name : "Tax chains");
  const you =
    `<div class="tile stack" style="gap:4px" data-fid="txc:top"><div class="tiny muted">From Your tax view</div>` +
    (Y.known
      ? `<div class="small">You file as ${esc(Y.who)}. Pay before taxes ${money(Y.gross)} a year${Y.pre > 0 ? ", less " + money(Y.pre) + " that goes in before tax" : ""}: income of about <b>${money(Y.income)}</b>, taxable income of about <b>${money(Y.taxable)}</b> after the 2027 standard deduction.${Y.given ? "" : " Your pay before taxes is the game's guess from your take-home pay."}</div>`
      : `<div class="small">Your pay is not known yet, so the chains show the lines with no number of yours next to them. The lines are for ${esc(Y.who)}.</div>`) +
    `<button class="ghost slim" data-a="taxv" style="align-self:flex-start;min-height:44px">Open Your tax view</button></div>`;
  if (!ch) {
    b +=
      `<div class="small muted">In tax rules, one move often opens the next. Each chain here is a short path of federal rules for ${K.year}: the rule to know, how to follow it, and the paper to keep. Every figure has its source.</div>` +
      you +
      K.chains
        .map(
          x =>
            `<div class="card stack" style="gap:6px" data-fid="txc:chain" data-chain="${x.id}"><b>${esc(x.name)}</b><div class="small">${esc(x.one)}</div><div class="tiny muted">${x.links.length} links${x.papers ? ". You have " + x.papers + " of the papers." : ""}</div><button class="primary" data-a="txcopen" data-v="${x.id}" style="align-self:flex-start">Open this chain</button></div>`
        )
        .join("");
  } else {
    b +=
      `<div class="small">${esc(ch.one)}</div>` +
      `<div class="tile stack" style="gap:4px" data-fid="txc:fit"><div class="small"><b>Who it fits:</b> ${esc(ch.fits)}</div><div class="small"><b>Who it does not fit:</b> ${esc(ch.notFits)}</div></div>` +
      you +
      ch.links.map((l, i) => txcLinkView(ch, l, Y, i === ch.links.length - 1)).join("") +
      `<button class="ghost wide" data-a="txcopen" data-v="">All the chains</button>`;
  }
  b +=
    mathBox([
      "Income for a line: your pay before taxes for a year less what goes in before tax, both from Your tax view.",
      "Taxable income for a line: that income less the " +
        K.year +
        " standard deduction for your filing status, with the larger one from 65.",
      "The lines are for " + K.year + ". Your pay is the pay you gave for this year.",
      "Each rule has its own exact way to count income. Other income (interest, a side job, a sale) counts only if it is in your pay before taxes here.",
      "Every figure is read from the rules file of SLAM, where each one has its source and the day it was checked.",
    ]) +
    `<div class="tiny muted" data-fid="txc:note">Coaching and education, not tax advice. A chain explains federal rules for ${K.year}. It moves no money and files nothing. State rules differ. A tax preparer can confirm a chain for your own return.</div>` +
    `<button class="ghost wide" data-a="close">Close</button>`;
  return b;
}
/* The rows of the spreadsheet of the plan: the player's income for the lines, and the room under the 0% line. */
function txcBook(c) {
  const Y = txcYou(c);
  if (!Y.known) return { title: "Tax chains", rows: [] };
  const zero = txcFig("gainsZeroTo", Y.filing);
  return {
    title: "Tax chains",
    rows: [
      { id: "txc_gross", label: "Pay before taxes, a year", v: Y.gross, note: "From Your tax view." },
      { id: "txc_pre", label: "Goes in before tax, a year", v: Y.pre, note: "From Your tax view." },
      { id: "txc_income", label: "Income for the lines", v: Y.income, f: "={txc_gross}-{txc_pre}" },
      { id: "txc_std", label: TAX27.year + " standard deduction", v: Y.std, note: txcSource("standardDeduction") },
      { id: "txc_taxable", label: "Taxable income for the lines", v: Y.taxable, f: "=MAX(0,{txc_income}-{txc_std})" },
      { id: "txc_zero", label: "Long-term gains at 0% up to", v: zero, note: txcSource("gainsZeroTo") },
      {
        id: "txc_zero_room",
        label: "Room under that line",
        v: Math.max(0, zero - Y.taxable),
        f: "=MAX(0,{txc_zero}-{txc_taxable})",
      },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(txcBook) < 0) BOOK_PARTS.push(txcBook);

kitScreen(
  "chains",
  "Tax chains",
  "Short paths of federal tax rules where one move opens the next.",
  "Each link has the rule to know, how to follow it, the paper to keep and its source."
);
Object.assign(ACT, {
  chains: () => {
    W = { kind: "chains", id: "", o: {} };
    sheet(txcSheet);
  },
  txcopen: t => {
    const id = t.dataset.v || "";
    if (id && !TXC_CHAINS.some(x => x.id === id)) return;
    W.id = id;
    drawSheet();
  },
  txcpaper: t => {
    const c = C(),
      m = /^([a-z]+):(\d+)$/.exec(t.dataset.v || ""),
      ch = m && TXC_CHAINS.find(x => x.id === m[1]);
    if (!ch || !ch.links[+m[2]]) return;
    c.x = c.x || {};
    c.x.txc = c.x.txc || {};
    if (c.x.txc[m[0]]) delete c.x.txc[m[0]];
    else c.x.txc[m[0]] = true;
    save();
    drawSheet();
  },
});
kitMenu("Tax chains", "chains", "One tax move that opens the next, with the rule and its source", "taxv");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("taxv") >= 0) || MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("chains") < 0)
    grp[3].splice(grp[3].indexOf("taxv") >= 0 ? grp[3].indexOf("taxv") + 1 : grp[3].length, 0, "chains");
}
/* The math of this sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.chains = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.chains = "tax chain path 401k ira roth deduction credit gains child business 2027 rule";
