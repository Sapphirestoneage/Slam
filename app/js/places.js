// SPDX-License-Identifier: AGPL-3.0-only
// The five places of the app. Every screen belongs to one of them. The bar along the bottom of a phone, the menu and
// the rail on a wide screen are all drawn from this one list, so a screen is always found in the same place.
//   Today     what to do next
//   My money  the facts: the one place numbers are changed
//   Plan      what the facts add up to (nothing here is typed)
//   What if   try a change; nothing here changes the facts
//   Me        the person, who shares the plan, learning, and taking the plan out
// A place: id (its own address), name, icon (the drawing of a 24 by 24 line icon), says (one line on its page) and
// lines ([address, name] of each screen in it).
export const PLACES = [
  { id: 'plan', name: 'Today', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', says: '', lines: [] },
  {
    id: 'money',
    name: 'My money',
    icon: 'M3 7h18v12H3zM3 11h18M16 15h2',
    says: 'The one place your numbers are changed. Everything else is worked out from here.',
    lines: [
      ['call', 'On a call: what to ask next'],
      ['gather', 'What to gather'],
      ['docs', 'Bring your documents'],
      ['in', 'Money in'],
      ['paycheck', 'My paycheck'],
      ['out', 'Money out'],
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
    says: 'What your numbers add up to. Nothing here is typed.',
    lines: [
      ['path', 'The road'],
      ['progress', 'How far you\u2019ve come'],
      ['onepage', 'One-page plan'],
      ['tasks', 'Tasks'],
      ['ratios', 'My ratios'],
      ['statements', 'Statements'],
      ['taxview', 'Tax view'],
      ['later', 'After work stops'],
      ['charts', 'Charts'],
      ['math', 'Show the math'],
    ],
  },
  {
    id: 'try',
    name: 'What if',
    icon: 'M6 3v6a6 6 0 0 0 12 0V3M12 15v6M8 21h8',
    says: 'Try a change and see what moves. Nothing here changes your numbers.',
    lines: [
      ['whatif', 'Change one thing'],
      ['sims', 'What if'],
      ['calc', 'Calculators'],
      ['cards', 'Card vault'],
      ['joy', 'Joy per dollar'],
    ],
  },
  {
    id: 'me',
    name: 'Me',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    says: '',
    lines: [
      ['profile', 'Profile'],
      ['share', 'Share'],
      ['skills', 'Learn'],
      ['quiz', 'Quizzes'],
      ['export', 'Export'],
      ['settings', 'Settings'],
      ['glossary', 'Glossary: money words in plain words'],
    ],
  },
];

// The place a screen belongs to (its id), or null for a screen outside the five (a question, the front door).
export const placeOf = route => PLACES.find(x => x.id === route || x.lines.some(([to]) => to === route))?.id ?? null;
