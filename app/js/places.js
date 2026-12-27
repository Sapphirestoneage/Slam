// SPDX-License-Identifier: AGPL-3.0-only
// The five places of the app. Every screen belongs to one of them. The bar along the bottom of a phone, the menu and
// the rail on a wide screen are all drawn from this one list, so a screen is always found in the same place.
//   Today     what to do next
//   My money  the facts: the one place numbers are changed
//   Plan      what the facts add up to (nothing here is typed)
//   What if   try a change; nothing here changes the facts
//   Me        the person, who shares the plan, learning, and taking the plan out
// A place: id (its own address), name, icon (the drawing of a 24 by 24 line icon), says (one line on its page) and
// lines ([address, name, and for some a line that says what is there] of each screen in it).
export const PLACES = [
  { id: 'plan', name: 'Today', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', says: '', lines: [] },
  {
    id: 'money',
    name: 'My money',
    icon: 'M3 7h18v12H3zM3 11h18M16 15h2',
    says: 'The one place your numbers are changed. Everything else is worked out from here.',
    lines: [
      ['call', 'On a call: what to ask next', 'What to ask next, and the switch for three-pass onboarding.'],
      ['gather', 'What to gather'],
      ['docs', 'Bring your documents'],
      ['in', 'Money in'],
      ['paycheck', 'My paycheck'],
      ['out', 'Money out', 'What goes out each month, and your budget: six ways to look at it.'],
      ['owe', 'What you owe'],
      ['have', 'What you have'],
      ['life', 'Goals and life'],
      ['actual', 'Bank and card files'],
      ['checkin', 'Monthly check-in'],
    ],
  },
  {
    id: 'results',
    name: 'Plan',
    icon: 'M5 20V10M12 20V4M19 20v-7',
    says: 'What your numbers add up to. You change numbers in My money. Here you read what they mean.',
    lines: [
      ['path', 'The road', 'The nine steps in order, and the one you are on.'],
      ['progress', 'How far you\u2019ve come', 'What has changed since your first month.'],
      ['finish', 'Wrap-up', 'Then and now, the money found, and what comes next.'],
      ['onepage', 'One-page plan', 'Everything on one sheet, to print or send.'],
      ['valuesplan', 'Values plan', 'Your spending by what matters most, most joy, or easiest to cut.'],
      ['tasks', 'Tasks', 'What to do, and by when.'],
      ['ratios', 'My ratios', 'Your numbers next to common rules of thumb.'],
      ['statements', 'Statements', 'Net worth, cash flow, investments and key dates.'],
      ['taxview', 'Tax view', 'Your year in the order of the tax form: tax, rates, room left.'],
      ['later', 'After work stops', 'Would the money last? Your plan replayed through market history.'],
      ['markets', 'Random markets', 'The same question in 1,000 made-up markets, and what one change helps.'],
      ['charts', 'Charts', 'Growth, where the money goes, milestones and debt payoff.'],
      ['math', 'Show the math', 'Every main number with how it was worked out.'],
    ],
  },
  {
    id: 'try',
    name: 'What if',
    icon: 'M6 3v6a6 6 0 0 0 12 0V3M12 15v6M8 21h8',
    says: 'Try a change and see what moves. Your plan stays as it is until you tap Keep this or Use this in my plan.',
    lines: [
      [
        'whatif',
        'Change one thing',
        'Three sliders: spend less, earn more, a different age. Your plan beside the change.',
      ],
      [
        'sims',
        'Big decisions',
        'Rent or buy, a kid, a break, a lost job: try one on your plan and compare up to three.',
      ],
      ['calc', 'Calculators', 'The whole list of calculators and checklists, by group.'],
      ['cards', 'Card vault', 'Is this credit card right for me? Each card next to your spending and your debts.'],
      ['joy', 'Joy per dollar', 'Tap how much joy each part of your spending brings.'],
    ],
  },
  {
    id: 'me',
    name: 'Me',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    says: '',
    lines: [
      ['profile', 'Profile', 'Every answer you gave, each with Change.'],
      ['values', 'What matters to you', 'About two minutes of taps: what matters more, and what could give.'],
      ['share', 'Share', 'Who can see your plan, and a page to show someone.'],
      ['skills', 'Learn', 'Small things to do, by topic. Tick them off as you go.'],
      ['quiz', 'Quizzes', 'A few taps each, for fun.'],
      ['export', 'Export', 'A spreadsheet, a CSV file, or one page to print.'],
      ['settings', 'Settings', 'Your account, what is kept, and Start over.'],
      ['glossary', 'Glossary: money words in plain words', 'Tap a word to read what it means.'],
    ],
  },
];

// The place a screen belongs to (its id), or null for a screen outside the five (a question, the front door).
export const placeOf = route => PLACES.find(x => x.id === route || x.lines.some(([to]) => to === route))?.id ?? null;

// Back goes to the screen this one was opened from. trail: the screens on the way here, each once (arrived is called as
// each one is drawn). A question opened from a screen hands you back to it; from then on the browser's own last page is
// that question, so Back names the screen (asked). Today, when there is nowhere to go back to.
const trail = [];
export function arrived(route) {
  const here = trail.at(-1),
    at = trail.findIndex(x => x.route === route);
  if (/^(q|see)\//.test(route)) return void (here && (here.asked = true));
  if (at < 0) trail.push({ route, asked: false });
  else trail.length = at + 1;
}
export function back() {
  const from = trail.at(-2);
  if (!trail.at(-1)?.asked && history.length > 1) return history.back();
  if (from) from.asked = true; // the browser's own last page is now the one just left
  location.hash = `#/${from?.route ?? 'plan'}`;
}
