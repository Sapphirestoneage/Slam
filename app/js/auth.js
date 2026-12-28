// SPDX-License-Identifier: AGPL-3.0-only
// Accounts (Supabase, the same project as the game). Each person has one row in "plans". The database rules let only
// the owner, the people they added, and their coach and the admin when it is shared, read it. The two keys below
// are public by design.
import { forAccount } from './math/money/actual.js?v=fdb502f6';
import { newToken, hashToken } from './math/people/invite.js?v=fdb502f6';

const URL = 'https://twuxggigsfsdczsyvupk.supabase.co';
const KEY = 'sb_publishable_tSWobVdlrb-I5pTiGORWHA_z9JD5K-Z';

export const A = { sb: null, user: null, coach: false, plan: null, asked: [], seen: null };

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

// Asked for by the first screen and by any page that needs the account at once; the work is done one time.
let ready = null;
export const start = () => (ready ??= begin());
async function begin() {
  await library();
  if (!globalThis.supabase?.createClient) return A; // the library did not load: the app still works, saved here only
  // The sign-in renews itself while the page is open, and is kept across reloads, so a call never ends in a sign-out.
  A.sb = globalThis.supabase.createClient(URL, KEY, { auth: { autoRefreshToken: true, persistSession: true } });
  // Opened from a sign-in link in an email: the link's own sign-in is taken here, once.
  if (arrived?.access_token) {
    const r = await A.sb.auth
      .setSession({ access_token: arrived.access_token, refresh_token: arrived.refresh_token })
      .catch(() => ({ error: true }));
    arrived.failed = !!r.error;
  }
  const { data } = await A.sb.auth.getSession();
  A.user = data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  flush();
  return A;
}

// A save turned away because the sign-in ran out: renew it now (the next save goes through). Quiet when it cannot.
export const refresh = () => A.sb?.auth.refreshSession().catch(() => null);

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

// "Email me a link" (SLAM-INVITE-6): the same sign-in link by email the website sends, so an account made on the
// website gets into the app with the same address. The link comes back to this page, which takes it in (arrive,
// then begin). The app keeps its own sign-in on this device; the website's is not touched.
export const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? ''));
export async function sendLink(
  email,
  back = typeof location === 'undefined' ? null : `${location.origin}${location.pathname}`
) {
  if (!okEmail(email)) return 'Type your email first, then tap Email me a link.';
  await start();
  if (!A.sb) return 'The sign-in could not load. Check your connection and try again.';
  const r = await A.sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, ...(back ? { emailRedirectTo: back } : {}) },
  });
  return r.error ? r.error.message : null;
}
// The address of a page opened from that link ends in "#access_token=..." (or "#error=..." when the link is old).
export const fromLink = hash => /^#(access_token|error|error_code)=/.test(String(hash ?? ''));
let arrived = null;
export function arrive(hash) {
  const q = new URLSearchParams(String(hash).replace(/^#/, ''));
  arrived = {
    access_token: q.get('access_token'),
    refresh_token: q.get('refresh_token'),
    failed: !q.get('access_token'),
  };
  return arrived;
}
export const cameByLink = () => arrived;
// On opening: a sign-in link is taken in before any screen reads the address, and the address is tidied.
export function takeLink() {
  if (!fromLink(location.hash)) return;
  arrive(location.hash);
  history.replaceState(null, '', `${location.pathname}${location.search}#/signin`);
}

// The shortest password a new account may have. Checked here, whatever the sign-in service itself would accept.
export const PW_MIN = 8;

// meta: kept on a new account (the file link's token, so the file can be claimed after the email is confirmed).
export async function signIn(email, password, isNew, meta = null) {
  if (isNew && String(password ?? '').length < PW_MIN)
    return `Use at least ${PW_MIN} letters or numbers for your password.`;
  const r = isNew
    ? await A.sb.auth.signUp({ email, password, ...(meta ? { options: { data: meta } } : {}) })
    : await A.sb.auth.signInWithPassword({ email, password });
  if (r.error) return r.error.message;
  // A new account whose email is not confirmed yet has no session: it is not signed in.
  A.user = r.data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  return A.user ? null : 'Check your email for the link, then sign in.';
}

// clear: also forget what this browser kept beside the plan (the steps seen, the question edits).
export async function signOut(clear = false) {
  await A.sb?.auth.signOut();
  A.user = null;
  A.coach = false;
  try {
    if (clear) for (const k of [SEEN, 'slam_edits']) localStorage.removeItem(k);
  } catch {
    /* storage blocked: nothing was kept */
  }
}

// Whose plan this account works on: its own, or the plan of a household it said yes to (A.plan is that owner).
export async function loadMine() {
  if (!A.user) return null;
  const mine = (await A.sb.rpc('my_plan')).data; // null until the people-on-a-plan tables are in the database
  A.plan = mine?.on ?? A.user.id;
  A.asked = mine?.asked ?? [];
  const q = await A.sb.from('plans').select('data,share_with_coach,updated_at').eq('owner', A.plan).maybeSingle();
  if (q.data) A.seen = q.data.updated_at;
  return q.error ? null : q.data;
}

export async function saveMine(plan, share) {
  if (!A.user) return;
  const mine = (A.plan ?? A.user.id) === A.user.id,
    row = {
      owner: A.plan ?? A.user.id,
      // The names of places from bank files stay on the device unless the person shares them (math/money/actual.js).
      data: { ...forAccount(plan), email: mine ? A.user.email : plan.email },
      updated_at: new Date().toISOString(),
    };
  if (share != null && mine) row.share_with_coach = share;
  // On a household's plan this account changes the row; only its owner makes it or turns the coach on or off.
  const r = mine ? await A.sb.from('plans').upsert(row) : await A.sb.from('plans').update(row).eq('owner', row.owner);
  if (!r.error) {
    step('saved');
    A.seen = row.updated_at;
  }
  return r.error?.message ?? null;
}

// Both people on the same file: has the plan changed since this browser last read or saved it? Gives the new row
// (data and time) or null. owner: whose plan (a coach passes the client's id).
export async function newer(owner = A.plan ?? A.user?.id, since = A.seen) {
  if (!A.user || !owner) return null;
  const q = await A.sb.from('plans').select('updated_at').eq('owner', owner).maybeSingle();
  if (q.error || !q.data || !(q.data.updated_at > (since ?? ''))) return null;
  const full = await A.sb.from('plans').select('data,updated_at').eq('owner', owner).maybeSingle();
  if (full.data && owner === (A.plan ?? A.user.id)) A.seen = full.data.updated_at;
  return full.data ?? null;
}
// A coach saves what they changed in a client's shared plan, or in a file they started (start: its id).
export async function saveFor(owner, plan, start = null) {
  const q = start
    ? await A.sb.from('plan_starts').update({ data: plan }).eq('id', start).select('id')
    : await A.sb
        .from('plans')
        .update({ data: plan, updated_at: new Date().toISOString() })
        .eq('owner', owner)
        .select('owner');
  // The database says nothing when its rules kept the change out: no row came back.
  return q.error?.message ?? (q.data?.length ? null : 'This plan cannot be changed from here yet. Nothing was saved.');
}

// The files a coach made for people, and removing one. A file made by email before file links is still claimed
// by that email (claimStarts).
export async function starts() {
  const read = cols => A.sb.from('plan_starts').select(cols).order('made_at', { ascending: false });
  const q = await read('id,name,email,data,made_at,claimed_at');
  // Until the file links are in the database (migration 20261220100000) a file has no name: read it the old way.
  return (q.error ? (await read('id,email,data,made_at,claimed_at')).data : q.data) ?? [];
}
export const dropStart = async id => (await A.sb.from('plan_starts').delete().eq('id', id)).error?.message ?? null;
export const claimStarts = async () => (A.user ? ((await A.sb.rpc('claim_starts')).data ?? []) : []);
// Coach: everyone's progress with no numbers in it, and (admin) the totals of what brought people here.
export const progress = async () => (await A.sb.rpc('plan_progress')).data ?? [];
export const wantsTotals = async () => (A.admin ? ((await A.sb.rpc('admin_wants_totals')).data ?? null) : null);

// People on my plan: add one by email, list them, remove one; and saying yes to a plan I was added to.
export const people = async () =>
  (await A.sb.from('plan_members').select('email,name,joined_at').eq('plan', A.user.id).order('invited_at')).data ?? [];
export const addPerson = async (email, name) =>
  (await A.sb.from('plan_members').insert({ plan: A.user.id, email: email.trim().toLowerCase(), name })).error
    ?.message ?? null;
export const dropPerson = async email =>
  (await A.sb.from('plan_members').delete().eq('plan', A.user.id).eq('email', email)).error?.message ?? null;
export const joinPlan = async owner => (await A.sb.rpc('join_plan', { o: owner })).data === true;

// The share link: the copy the app made is all the link can show. Off stops it at once.
export const saveLink = async (token, view, off = false) =>
  (await A.sb.from('plan_links').upsert({ owner: A.user.id, token, view, off })).error?.message ?? null;
export const readLink = async token => (await A.sb?.rpc('plan_link_read', { t: token }))?.data ?? null;

// The changes the admin made to the questions. Anyone reads them; a copy is kept in this browser for when the
// database cannot be reached.
export async function edits() {
  const q = A.sb ? await A.sb.from('question_edits').select('id,at,question,change,undone_at').order('id') : null;
  try {
    if (q?.data) localStorage.setItem('slam_edits', JSON.stringify(q.data));
    return q?.data ?? JSON.parse(localStorage.getItem('slam_edits') || '[]');
  } catch {
    return q?.data ?? [];
  }
}
export const addEdit = async (question, change) =>
  (await A.sb.from('question_edits').insert({ question, change })).error?.message ?? null;
export const undoEdit = async (id, undo = true) =>
  (
    await A.sb
      .from('question_edits')
      .update({ undone_at: undo ? new Date().toISOString() : null })
      .eq('id', id)
  ).error?.message ?? null;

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
  if (!A.user) return []; // nobody signed in: no list, and no error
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

// ---- File links (math/people/invite.js): the admin makes a file with a name and texts a one-time link to claim it. ----
const KEEP = 'slam_claim';
export const addFile = async name =>
  (await A.sb.from('plan_starts').insert({ name: name.trim() }).select('id,name,data').single()).data ?? null;
export const invites = async () =>
  A.admin ? ((await A.sb.from('file_invites').select('*').order('created_at', { ascending: false })).data ?? []) : [];
// Cancel the links of a file that are still waiting. Gives back the error's words, or null.
export const cancelInvites = async file =>
  (
    await A.sb
      .from('file_invites')
      .update({ revoked_at: new Date().toISOString() })
      .eq('file_id', file)
      .is('claimed_at', null)
      .is('revoked_at', null)
  ).error?.message ?? null;
// A new link for a file: the one before it stops working. The token is given back once and kept nowhere.
export async function newInvite(file, name) {
  if (await cancelInvites(file)) return null;
  const token = newToken();
  const row = { file_id: file, display_name: name, token_hash: await hashToken(token) };
  return (await A.sb.from('file_invites').insert(row)).error ? null : token;
}
export const peekInvite = async token => (await A.sb?.rpc('peek_invite', { raw_token: token }))?.data ?? null;
export const claimFile = async token => (await A.sb.rpc('claim_file', { raw_token: token })).data ?? null;
// The token waits in this tab and, for a new account, on the account itself (another device, after the email).
export function keepClaim(token) {
  try {
    sessionStorage.setItem(KEEP, token);
  } catch {
    /* storage blocked: the account's copy still holds it */
  }
}
export function pendingClaim() {
  try {
    return sessionStorage.getItem(KEEP) || A.user?.user_metadata?.claim_token || null;
  } catch {
    return A.user?.user_metadata?.claim_token ?? null;
  }
}
export async function clearClaim() {
  try {
    sessionStorage.removeItem(KEEP);
  } catch {
    /* nothing was kept */
  }
  if (!A.user?.user_metadata?.claim_token) return;
  const r = await A.sb.auth.updateUser({ data: { claim_token: null } });
  if (r.data?.user) A.user = r.data.user;
}
