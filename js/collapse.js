// SPDX-License-Identifier: AGPL-3.0-only
// Quantum collapse (Eli's intake idea): the fewest questions, each one path-changing. Every answer either branches the
// flow, gates a later question, or ends it early with the one move that matters. Nothing is asked for context alone.
// The meter is honest arithmetic: the plans still possible are the product of the choices not yet made.
import { qzFlow, qzRule, qzPaths } from './math/quizcore.js';

// Each `when` is a condition of the one quiz engine (js/math/quizcore.js): data, not a function.
export const COLLAPSE = [
  { id: 'work', ask: 'How does money come in right now?', options: [['job', 'A paycheck job'], ['self', 'I work for myself'], ['both', 'Both'], ['between', 'No pay right now: between jobs or at home'], ['student', 'In school'], ['retired', 'Retired']] },
  { id: 'press', ask: 'Which one is pressing on you most?', options: [['behind', 'Bills past due'], ['cards', 'Card or payday debt'], ['forgive', 'Student loans I hope to have forgiven'], ['thin', 'No cushion if something breaks'], ['none', 'None of these']] },
  { id: 'cushion', ask: 'If the money stopped, how long could you cover your bills?', when: { press: { not: 'behind' } }, options: [['0', 'Less than 1 month'], ['1', '1 to 2 months'], ['3', '3 to 5 months'], ['6', '6 months or more'], ['unsure', 'I\'m not sure']] },
  { id: 'match', ask: 'Does your job add money to a retirement plan when you do?', when: { work: ['job', 'both'], press: { not: 'behind' } }, options: [['all', 'Yes, and I get all of it'], ['some', 'Yes, but not all of it'], ['no', 'No'], ['unsure', 'Not sure']] },
  { id: 'want', ask: 'What do you want most from your money?', when: { press: ['none', 'forgive'] }, options: [['date', 'To stop having to work'], ['safe', 'To feel safe'], ['enjoy', 'To enjoy more of it now'], ['guide', 'Just tell me what to do']] },
];
export const MOVES = {
  stabilize: { title: 'Steady the month first', why: 'Past-due bills come before everything else. Seeing how long the money lasts, and what to call about first, is the move.', page: 'runway', label: 'How long would my money last?' },
  bridge: { title: 'Stretch what you have', why: 'With no paycheck, the plan is a bridge: how many months are covered and what makes them longer.', page: 'runway', label: 'How long would my money last?' },
  debt: { title: 'Get the expensive debt gone', why: 'Card and payday interest outruns anything investing earns. A date for the last payment is the move.', page: 'debt', label: 'When am I debt free?' },
  cushion: { title: 'Build the first cushion', why: 'One month of bills in the bank turns a surprise into an errand. It comes before investing.', page: 'runway', label: 'How long would my money last?' },
  // "I'm not sure" about the cushion claims no cushion and no lack of one: the first move is to find the number
  know: { title: 'Find out how long your money lasts', why: 'You were not sure how long you could cover your bills. That number comes first, because it decides what the next dollar does.', page: 'runway', label: 'How long would my money last?' },
  match: { title: 'Take the free money at work', why: 'A match is an instant return nothing else offers. Raising what you put in until you get all of it is the move.', page: 'plan', label: 'Your whole plan' },
  finish: { title: 'Aim at the finish line', why: 'The basics are in place. Now the question is how much, by when, and whether today gets you there.', page: 'end', label: 'Start at the finish line' },
};
// The same flow as a definition of the one quiz engine: the questions, and the rules that name the first move. The two
// early rules end the flow before every question is asked; the rest are read in the plan's own order of steps: stop
// going backwards (a first cushion), then the full match, then expensive debt, then the rest.
export const COLLAPSE_QUIZ = {
  id: 'collapse', name: 'Quantum collapse', note: 'The fewest questions, each one path-changing.',
  traits: [], questions: COLLAPSE.map(q => ({ id: q.id, ask: q.ask, when: q.when, options: q.options.map(([id, label]) => ({ id, label, add: {} })) })),
  result: { by: 'rules', rules: [
    { when: { press: 'behind' }, result: 'stabilize', early: true },
    { when: { work: 'between', cushion: ['0', '1', '3', 'unsure'] }, result: 'bridge', early: true },
    { when: { cushion: '0' }, result: 'cushion' }, { when: { cushion: 'unsure' }, result: 'know' }, { when: { match: 'some' }, result: 'match' }, { when: { press: 'cards' }, result: 'debt' }, { when: { press: 'thin' }, result: 'cushion' },
    { when: null, result: 'finish' },
  ] },
};
// answers: { work, press, cushion, match, want }. Returns the next question, the plans still possible, and (when the
// answers already settle it) the first move, with the page to open. Early exits skip the questions that no longer matter.
export function collapseOf(answers = {}) {
  // the flow, the meter and the rules are the engine's: what is asked, what is open, the plans still possible, and
  // which rule the answers meet first
  const a = answers, F = qzFlow(COLLAPSE_QUIZ, answers), asked = F.asked, open = F.open, early = F.early;
  const done = F.done, next = done ? null : COLLAPSE.find(q => q.id === F.next.id), P = qzPaths(COLLAPSE_QUIZ, answers), total = P.total, left = P.left;
  let move = null;
  if (done) { const key = qzRule(COLLAPSE_QUIZ, answers, true).result; move = { id: key, ...MOVES[key] }; }
  const notes = [];
  if (done && a.press === 'forgive') notes.push('Loans on a forgiveness track are the exception to "pay debt fast": extra payments can throw away money that would have been forgiven. Pay what the plan requires and no more.');
  if (done && a.press === 'cards' && move.id !== 'debt') notes.push(move.id === 'match' ? 'Then the card debt: once the full match is coming in, every spare dollar goes there.' : move.id === 'know' ? 'Then the card debt: once you know your cushion, you know how much of each spare dollar can go there.' : 'Then the card debt: once one month of bills is set aside, every spare dollar goes there.');
  if (done && a.match === 'unsure') notes.push('Ask HR one question: "Is there a match, and what do I put in to get all of it?" It is often the best return you will ever be offered.');
  if (done && (a.work === 'self' || a.work === 'both')) notes.push('Working for yourself, set tax money aside from every payment before it feels like yours.');
  return { total, left, share: P.share, asked: asked.length, answered: asked.length - open.length, next, done, shortened: done && !!early, move, notes, mirror: a.want ?? (move?.id === 'debt' || move?.id === 'stabilize' ? 'guide' : move?.id === 'cushion' || move?.id === 'bridge' || move?.id === 'know' ? 'safe' : null) };
}
