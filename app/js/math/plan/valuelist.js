// SPDX-License-Identifier: AGPL-3.0-only
// What matters to you: the life areas, the pairs asked, where each line of the month counts, and the picks for
// "your ideal life right now". Data only: math/plan/values.js reads it, screens/plan/values.js shows it.
// The six life areas: id, name, and one line that says what it covers.
export const AREAS = [
  ['home', 'Home', 'Where you live and how it feels'],
  ['work', 'Work', 'What you do, and getting to it'],
  ['fun', 'Fun', 'Trips, eating out, the things you enjoy'],
  ['people', 'People', 'Family, friends, giving'],
  ['safety', 'Safety', 'An emergency fund, insurance, no surprises'],
  ['freedom', 'Freedom', 'Choices later: work being optional'],
];

// Ten of the fifteen possible pairs, "which matters more". Every area is asked about at least 3 times (People and
// Freedom 4), and no area comes up twice in a row.
export const PAIRS =
  'home|fun people|freedom work|fun safety|freedom home|people work|freedom people|safety fun|freedom home|safety work|people'
    .split(' ')
    .map(pair => pair.split('|'));

// Where each line of the month counts, as shares that add to 1. A first guess for everyone, SLAM's own lines
// (Dec 26 2026): no survey splits a household's groups by life area. Shown marked Guess.
export const COUNTS_AS = {
  spend_home: { home: 1 },
  spend_food: { home: 0.7, fun: 0.3 },
  spend_move: { work: 0.5, freedom: 0.5 },
  spend_bills: { safety: 0.5, fun: 0.5 },
  spend_fun: { fun: 0.7, people: 0.3 },
  support: { people: 1 }, // to a parent or relative
  giving: { people: 1 },
  retire: { freedom: 1 }, // what goes to retirement each month
  save: { safety: 1 }, // what goes to savings each month
};

// The life area a kind of goal leans on (the kinds are GOALS in math/plan/goalplans.js).
export const GOAL_AREA = Object.fromEntries(
  'home:home wedding:people baby:people car:work travel:fun school:work tuition:people other:freedom'
    .split(' ')
    .map(x => x.split(':'))
);

// What a spending group can be, and what a goal can be on price and on date.
export const TAGS = Object.entries({ fixed: 'Fixed', trim: 'Could trim', drop: 'Could drop' });
// Home is never Could drop: a floor still has somewhere to live in it (the planner's rule that housing is a need).
export const tagsFor = group => (group === 'spend_home' ? TAGS.slice(0, 2) : TAGS);
export const FIRM = Object.entries({ firm: 'Firm', flex: 'Flexible' });
export const TRIMS = [0.1, 0.15, 0.25, 0.35, 0.5]; // how much "Could trim" trims: taps around RULES.valuesTrim

// "Your ideal life right now": id, words, the area it leans on.
export const IDEAL = [
  ['ownhome', 'A home of my own', 'home'],
  ['nicerhome', 'A nicer place to live', 'home'],
  ['goodwork', 'Work I like', 'work'],
  ['lesswork', 'Working less', 'freedom'],
  ['travel', 'More travel', 'fun'],
  ['goout', 'Going out without counting', 'fun'],
  ['family', 'More time with family and friends', 'people'],
  ['give', 'Giving more', 'people'],
  ['nodebt', 'Owing nothing', 'safety'],
  ['cushion', 'An emergency fund that lets me sleep', 'safety'],
  ['choose', 'Being able to walk away from a job', 'freedom'],
  ['early', 'Work optional, early', 'freedom'],
];
