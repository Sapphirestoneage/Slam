// SPDX-License-Identifier: AGPL-3.0-only
// The funnel, for the admin page (SLAM-LADDER-1, Run 8). The database hands over counts (admin_funnel: people at each
// step, people at each step and item, people at each partner link and step); this works out the drop-off between
// steps, the top questions, quizzes and tools, and the partner report. Pure: no DOM, no network.

// The two roads through the site, in order. A step's "kept" is its people as a share of the step before it.
export const ROADS = [
  { name: 'Tools to a call', steps: ['tool_opened', 'result_shown', 'save_tapped', 'account_created', 'coaching_tapped', 'qualify_finished', 'call_booked'] },
  { name: 'Quizzes', steps: ['quiz_started', 'quiz_finished', 'quiz_shared', 'email_given'] },
  { name: 'Sharing and invites', steps: ['chart_shared', 'arrived_from_share', 'invite_sent', 'invite_completed'] },
  { name: 'In the account', steps: ['account_created', 'ratio_unlocked', 'wrapped_viewed'] },
];
export const STEP_WORDS = { question_opened: 'Opened a question', quiz_started: 'Started a quiz', quiz_finished: 'Finished a quiz', quiz_shared: 'Shared a quiz result', arrived_from_share: 'Arrived from a shared link', invite_sent: 'Sent an invite', invite_completed: 'Finished an invite', email_given: 'Gave an email', tool_opened: 'Opened a tool', result_shown: 'Got an answer', chart_shared: 'Shared an answer', save_tapped: 'Tapped Save this', account_created: 'Made an account', ratio_unlocked: 'Unlocked a ratio', wrapped_viewed: 'Opened Wrapped', coaching_tapped: 'Tapped toward coaching', qualify_finished: 'Finished the call questions', call_booked: 'Booked a call' };
const TOPS = [['questions', 'question_opened'], ['quizzes', 'quiz_finished'], ['tools', 'tool_opened']];

// data: what admin_funnel returns. Returns { roads: [{ name, steps: [{ step, words, people, kept (0 to 1, null on the
// first step or after a zero), lost }] }], tops: { questions, quizzes, tools: [{ item, people }] }, partners:
// [{ ref, arrived, emails, accounts, calls }], emails, calls, empty }.
export function funnelOf(data, { top = 5 } = {}) {
  const steps = Object.fromEntries((data?.steps || []).map(s => [s.step, s.people]));
  const roads = ROADS.map(r => ({ name: r.name, steps: r.steps.map((step, i) => { const people = steps[step] ?? 0, before = i ? steps[r.steps[i - 1]] ?? 0 : null; return { step, words: STEP_WORDS[step], people, kept: before > 0 ? Math.min(1, people / before) : null, lost: before > 0 ? Math.max(0, before - people) : null }; }) }));
  const tops = Object.fromEntries(TOPS.map(([name, step]) => [name, (data?.items || []).filter(x => x.step === step).sort((a, b) => b.people - a.people || (a.item < b.item ? -1 : 1)).slice(0, top).map(x => ({ item: x.item, people: x.people }))]));
  const by = {};
  for (const x of data?.refs || []) { const p = (by[x.ref] ??= { ref: x.ref, arrived: 0, emails: 0, accounts: 0, calls: 0 });
    if (['question_opened', 'tool_opened', 'quiz_started', 'arrived_from_share'].includes(x.step)) p.arrived = Math.max(p.arrived, x.people);
    if (x.step === 'email_given') p.emails = x.people; if (x.step === 'account_created') p.accounts = x.people; if (x.step === 'call_booked') p.calls = x.people; }
  return { roads, tops, partners: Object.values(by).sort((a, b) => b.arrived - a.arrived || (a.ref < b.ref ? -1 : 1)), emails: data?.emails ?? 0, calls: data?.calls ?? 0, empty: !(data?.steps || []).length };
}
// The biggest drop on a road: the step that lost the most people, in words. null when nothing was lost.
export function biggestDrop(road) {
  const worst = road.steps.filter(s => s.lost > 0).sort((a, b) => b.lost - a.lost)[0];
  return worst ? `${worst.lost} ${worst.lost === 1 ? 'person' : 'people'} stopped before "${worst.words}".` : null;
}

// The weekly tip in two counts, for the admin page (SLAM-INVITE-6): addresses still to confirm (waiting, or asked and
// not yet tapped) and addresses confirmed. rows: [{ status }] of the table tip_waiting. Counts only, no addresses.
export function tipCounts(rows) {
  const list = Array.isArray(rows) ? rows : [], confirmed = list.filter(r => r?.status === 'confirmed').length;
  return { waiting: list.length - confirmed, confirmed };
}
