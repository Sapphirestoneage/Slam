// SPDX-License-Identifier: AGPL-3.0-only
// Accounts (Supabase, the same project as the game). Each person has one row in "plans". The database rules let only
// the owner, their coach (when shared) and the admin read it. The two keys below are public by design.
<<<<<<< HEAD
import { forAccount } from './math/actual.js?v=2412c027';
=======
import { forAccount } from './math/actual.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

const URL = 'https://twuxggigsfsdczsyvupk.supabase.co';
const KEY = 'sb_publishable_tSWobVdlrb-I5pTiGORWHA_z9JD5K-Z';

export const A = { sb: null, user: null, coach: false };

// The sign-in library (the game's copy) is fetched once the first screen is up, not ahead of it.
const library = () =>
  globalThis.supabase?.createClient || typeof document === 'undefined'
    ? Promise.resolve()
    : new Promise(done => {
        const tag = document.createElement('script');
        tag.src = '../game/vendor/supabase.js';
        tag.onload = tag.onerror = () => done();
        document.head.append(tag);
      });

export async function start() {
  await library();
  if (!globalThis.supabase?.createClient) return A; // the library did not load: the app still works, saved here only
  A.sb = globalThis.supabase.createClient(URL, KEY);
  const { data } = await A.sb.auth.getSession();
  A.user = data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  flush();
  return A;
}

// Where people stop: the first time this browser reaches each step. No numbers, no answers, no account:
// a random session id and the step's name. Only the admin can read these.
const SEEN = 'slam_steps',
  pending = [];
export function step(name) {
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN) || '{"s":"","n":[]}');
    seen.s ||= crypto.randomUUID().slice(0, 18);
    if (seen.n.includes(name)) return;
    seen.n.push(name);
    localStorage.setItem(SEEN, JSON.stringify(seen));
    pending.push({ session: seen.s, step: name.slice(0, 40) });
    flush();
  } catch {
    /* storage blocked (private mode): skip counting */
  }
}
function flush() {
  if (A.sb && pending.length)
    A.sb
      .from('app_steps')
      .insert(pending.splice(0))
      .then(
        () => {},
        () => {}
      );
}

async function isCoach() {
  const q = await A.sb.from('coaches').select('user_id').eq('user_id', A.user.id);
  A.admin = (await A.sb.rpc('is_admin')).data === true;
  return A.admin || (!q.error && q.data.length > 0);
}

// The shortest password a new account may have. Checked here, whatever the sign-in service itself would accept.
export const PW_MIN = 8;

export async function signIn(email, password, isNew) {
  if (isNew && String(password ?? '').length < PW_MIN)
    return `Use at least ${PW_MIN} letters or numbers for your password.`;
  const r = isNew
    ? await A.sb.auth.signUp({ email, password })
    : await A.sb.auth.signInWithPassword({ email, password });
  if (r.error) return r.error.message;
  A.user = r.data.user ?? r.data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  return A.user ? null : 'Check your email for the link, then sign in.';
}

export async function signOut() {
  await A.sb?.auth.signOut();
  A.user = null;
  A.coach = false;
}

export async function loadMine() {
  if (!A.user) return null;
  const q = await A.sb.from('plans').select('data,share_with_coach').eq('owner', A.user.id).maybeSingle();
  return q.error ? null : q.data;
}

export async function saveMine(plan, share) {
  if (!A.user) return;
  const row = {
    owner: A.user.id,
    // The names of places from bank files stay on the device unless the person shares them (math/actual.js).
    data: { ...forAccount(plan), email: A.user.email },
    updated_at: new Date().toISOString(),
  };
  if (share != null) row.share_with_coach = share;
  const r = await A.sb.from('plans').upsert(row);
  if (!r.error) step('saved');
  return r.error?.message ?? null;
}

// Admin: how many browsers reached each step (no answers, no accounts). Empty for everyone else.
export async function funnel() {
  const q = await A.sb.from('app_steps').select('session,step').limit(5000);
  const by = {};
  for (const r of q.data ?? []) (by[r.step] ??= new Set()).add(r.session);
  return Object.entries(by)
    .map(([step, set]) => [step, set.size])
    .sort((a, b) => b[1] - a[1]);
}

// Coach: every plan shared with me (the database only returns those).
export async function shared() {
  const q = await A.sb
    .from('plans')
    .select('owner,data,updated_at')
    .neq('owner', A.user.id)
    .order('updated_at', { ascending: false });
  return q.error ? [] : q.data;
}

// Coach: my notes and homework for one client. Notes are the coach's own rows (the game's coach_notes table): the
// client cannot read them. Homework has its own table (homework) that the client can read and tick off in their
// app. Until that table is in the database (supabase/migrations/20261208200000_homework.sql) homework stays in
// coach_notes, as kind 'quest', and reaches the client in the recap.
let homeworkTable = null; // null: not looked for yet
async function hasHomework() {
  homeworkTable ??= !(await A.sb.from('homework').select('id').limit(1)).error;
  return homeworkTable;
}
export async function notes(client) {
  const q = await A.sb
    .from('coach_notes')
    .select('id,at,kind,body')
    .eq('client', client)
    .in('kind', ['note', 'quest'])
    .order('at', { ascending: false });
  const hw = (await hasHomework())
    ? await A.sb.from('homework').select('id,at,body,done_at').eq('client', client).order('at', { ascending: false })
    : null;
  // Homework from its own table reads like the older rows, with hw: true and the day it was ticked off.
  return [...(q.data ?? []), ...(hw?.data ?? []).map(r => ({ ...r, kind: 'quest', hw: true }))];
}
export async function addNote(kind, client, body) {
  const text = body.slice(0, 600),
    q =
      kind === 'quest' && (await hasHomework())
        ? await A.sb.from('homework').insert({ client, body: text })
        : await A.sb.from('coach_notes').insert({ kind, client, body: text });
  return q.error?.message ?? null;
}
export const dropNote = async (id, hw = false) =>
  (
    await A.sb
      .from(hw ? 'homework' : 'coach_notes')
      .delete()
      .eq('id', id)
  ).error?.message ?? null;

// Client: what my coach asked me to do, newest first, and ticking one off. Empty when signed out or there is none.
export async function myHomework() {
  if (!A.user || !(await hasHomework())) return [];
  const q = await A.sb
    .from('homework')
    .select('id,at,body,done_at')
    .eq('client', A.user.id)
    .order('at', { ascending: false })
    .limit(20);
  return q.error ? [] : q.data;
}
export const tickHomework = async id =>
  (await A.sb.from('homework').update({ done_at: new Date().toISOString() }).eq('id', id)).error?.message ?? null;
