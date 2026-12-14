/* ============================================================================
   SLAM the Game: core/engine-words.js
   PURPOSE     Words as data: how to do each node (NODE_HOW), the nodes that are the same
               step, and the glossary with the function that finds its terms in a text.
   OUTPUT      2 functions. Names: NODE_HOW, DUP, DUPREV, GLOSSARY, termsIn, applies.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
const NODE_HOW = {
  cd_list: {
    how: [
      "Open your debts here in the game.",
      "For each one, set what you owe and whether it charges 8% or more a year.",
      'Tap "That\'s about right" and this step finishes itself.',
    ],
    go: ["Open my debts", "sharp", "debt"],
  },
  cd_auto: {
    how: [
      "Log in to each card or lender.",
      "Turn on automatic payments for at least the minimum due.",
      'Come back and tap "I did it".',
    ],
  },
  cd_stop: {
    how: [
      "Take the card out of your wallet and remove it from shopping sites.",
      "Use your debit card or cash instead.",
      "Tap the next level at 10, 20 and 30 days.",
    ],
  },
  cd_method: {
    how: [
      "Highest rate first saves the most money.",
      "Smallest balance first gives the fastest win.",
      'Pick one, stick with it, and tap "I did it".',
    ],
  },
  cd_apr: {
    how: [
      "Call the number on the back of your card.",
      'Say: "I\'ve been a customer for a while. Can you lower my interest rate?"',
      'If they say no, ask once more. Either way, tap "I did it".',
    ],
  },
  cd_first: {
    how: [
      "Send every spare dollar to the one debt your method picked.",
      "Log each payment as a money move so the game keeps count.",
      "When that debt hits zero, this step finishes itself.",
    ],
    go: ["Log a payment", "move", "paid"],
  },
  cd_gone: {
    how: [
      "Keep going, one debt at a time.",
      "Each payment you free up rolls into the next debt.",
      "This finishes itself when nothing you owe charges 8% or more.",
    ],
    go: ["Log a payment", "move", "paid"],
  },
  cd_full: {
    how: [
      "Pay the full statement balance, not the minimum.",
      'Set autopay to "statement balance" if your card allows it.',
      "Tap the next level each month you do it.",
    ],
  },
  cd_740: {
    how: [
      "Check your score for free in your bank or card app.",
      "Pay on time and keep card balances low compared to their limits.",
      'Tap "I did it" when it reads 740 or more.',
    ],
  },
  sf_buffer: {
    how: [
      "Leave an extra $100 to $200 in checking that you never plan to spend.",
      "It's there so a bill and a paycheck crossing paths can't overdraw you.",
      'Tap "I did it".',
    ],
  },
  sf_little: {
    how: [
      "Move money into savings until your cash adds up to $1,000.",
      "Log it as a money move each time.",
      "This finishes itself when your cash reaches $1,000.",
    ],
    go: ["Log money saved", "move", "saved"],
  },
  sf_hysa: {
    how: [
      "Search for a high-yield savings account at a bank you trust.",
      "Open it online. It takes about 15 minutes.",
      'Add it under Money, then tap "I did it".',
    ],
    go: ["Open my accounts", "tab", "money"],
  },
  sf_deduct: {
    how: [
      "Find your health, car and renters insurance cards or apps.",
      "Note each deductible: the amount you pay yourself before insurance starts paying. Health cards list a few. The in-network one is the one that matters.",
      'Tap "I did it".',
    ],
  },
  sf_bige: {
    how: [
      "Keep adding to savings after your first $1,000.",
      "Log each deposit as a money move.",
      "The levels fill in by themselves as your cash grows.",
    ],
    go: ["Log money saved", "move", "saved"],
  },
  sf_renters: {
    how: [
      "Get a quote online from two insurers. It's often $10 to $20 a month.",
      "Pick one and sign up.",
      'Tap "I did it".',
    ],
  },
  sf_disab: {
    how: [
      "Check your benefits portal for short-term and long-term disability.",
      "Note what share of your pay it covers and for how long.",
      'If you have none, get one quote. Tap "I did it".',
    ],
  },
  sf_term: {
    how: [
      "Get a term life quote online for 10 to 12 times your yearly income.",
      "Term life is plain coverage for a set number of years.",
      'Sign up, then tap "I did it".',
    ],
  },
  sf_benef: {
    how: [
      "Log in to each account: bank, retirement, investments.",
      'Find "beneficiaries" and name who gets the money.',
      'Tap "I did it" when every account has one.',
    ],
  },
};
const DUP = {
  cd_list: "debt-leverage:0",
  cd_auto: "debt-leverage:1",
  cd_method: "debt-leverage:3",
  cd_stop: "debt-leverage:4",
  sf_little: "cash-safety-net:0",
  sf_hysa: "cash-safety-net:1",
  sf_bige: "cash-safety-net:3",
  cd_full: "credit-cards:0",
  cd_740: "credit-cards:2",
};
const DUPREV = {};
Object.keys(DUP).forEach(k => (DUPREV[DUP[k]] = k));
const GLOSSARY = {
  Deductible: "The amount you pay out of your own pocket before your insurance starts paying.",
  "In-network": "Doctors and hospitals your insurance has a deal with. They cost you less.",
  APR: "The yearly interest rate on a loan or card, fees included.",
  "401(k)": "A retirement account you get through your job. Money goes in straight from your paycheck.",
  "403(b)": "The same idea as a 401(k), for schools and nonprofits.",
  "Roth IRA":
    "A retirement account you open yourself. You pay tax on the money now, and it grows and comes out tax-free later.",
  IRA: "A retirement account you open yourself, separate from any job.",
  HSA: "A health savings account. It comes with certain health plans, and the money is never taxed if it's spent on health care.",
  "index fund": "One fund that owns a little of every company in a market, so you don't have to pick.",
  "expense ratio": "The yearly fee a fund charges, as a percent of what you have in it.",
  match: "Free money your employer adds when you save for retirement through work.",
  brokerage: "An account for buying investments like funds and stocks.",
  deductible: "What you pay out of pocket before insurance starts paying.",
  rebalance: "Moving money between investments to get back to the mix you planned.",
  "capital gains": "The profit when you sell an investment for more than you paid.",
  diversification: "Spreading money across many investments so one bad one can't sink you.",
  "net worth": "Everything you own minus everything you owe.",
  "emergency fund": "Cash set aside for surprises, so they don't go on a card.",
  "sinking fund": "Money you set aside a little at a time for a cost you know is coming.",
  "high-yield savings": "A savings account that pays noticeably more interest than a regular one.",
  "credit score": "A number lenders use to guess how likely you are to pay back. Higher is better.",
  utilization: "How much of your card limits you're using. Lower is better for your score.",
  refinance: "Replacing a loan with a new one, usually to get a lower rate.",
  MAGI: "A version of your income the tax rules use to decide what you qualify for.",
  RMD: "Money the rules force you to take out of retirement accounts starting in your 70s.",
  bracket: "The tax rate that applies to your next dollar of income.",
  "T-bills": "Short-term loans to the US government. Very safe, pay a little interest.",
  "I-Bonds": "US savings bonds whose interest rises with inflation.",
  TIPS: "US government bonds that rise with inflation.",
  ESPP: "A plan that lets you buy your employer's stock at a discount.",
  RSU: "Company stock given to you as pay, usually over a few years.",
  FI: "Financial independence: your investments can pay for your life.",
};
function termsIn(txt) {
  const t = " " + txt.toLowerCase() + " ";
  return Object.keys(GLOSSARY).filter(k => {
    const i = t.indexOf(k.toLowerCase());
    if (i < 0) return false;
    const a = t[i - 1],
      b = t[i + k.length];
    return !/[a-z0-9]/.test(a) && !/[a-rt-z0-9]/.test(b);
  });
}

function applies(c, n) {
  if (c.na && c.na[n.id]) return false;
  if (c.work === "Retired" && n.id === "sf_disab") return false;
  const owed = c.debts.filter(x => x.amt > 0);
  if (n.id === "cd_apr" && c.led && !owed.some(x => x.high)) return false;
  if (n.id === "cd_stop" && c.led && !owed.some(x => x.high || /card/i.test(x.k))) return false;
  if (n.id === "cd_method" && c.led && owed.length < 2) return false;
  return !(n.deps && (c.deps === "None" || c.deps === "Pets")) && !(n.id === "sf_renters" && c.home === "With family");
}
