// SPDX-License-Identifier: AGPL-3.0-only
// Accounts (Supabase, the same project as the game). Each person has one row in "plans". The database rules let only
// the owner, their coach (when shared) and the admin read it. The two keys below are public by design.
const URL = 'https://twuxggigsfsdczsyvupk.supabase.co';
const KEY = 'sb_publishable_tSWobVdlrb-I5pTiGORWHA_z9JD5K-Z';

export const A = { sb: null, user: null, coach: false };

export async function start() {
  if (!globalThis.supabase?.createClient) return A; // the library did not load: the app still works, saved here only
  A.sb = globalThis.supabase.createClient(URL, KEY);
  const { data } = await A.sb.auth.getSession();
  A.user = data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  return A;
}

async function isCoach() {
  const q = await A.sb.from('coaches').select('user_id').eq('user_id', A.user.id);
  return !q.error && q.data.length > 0;
}

export async function signIn(email, password, isNew) {
  const r = isNew ? await A.sb.auth.signUp({ email, password }) : await A.sb.auth.signInWithPassword({ email, password });
  if (r.error) return r.error.message;
  A.user = r.data.user ?? r.data.session?.user ?? null;
  if (A.user) A.coach = await isCoach();
  return A.user ? null : 'Check your email for the link, then sign in.';
}

export async function signOut() { await A.sb?.auth.signOut(); A.user = null; A.coach = false; }

export async function loadMine() {
  if (!A.user) return null;
  const q = await A.sb.from('plans').select('data,share_with_coach').eq('owner', A.user.id).maybeSingle();
  return q.error ? null : q.data;
}

export async function saveMine(plan, share) {
  if (!A.user) return;
  const row = { owner: A.user.id, data: { ...plan, email: A.user.email }, updated_at: new Date().toISOString() };
  if (share != null) row.share_with_coach = share;
  await A.sb.from('plans').upsert(row);
}

// Coach: every plan shared with me (the database only returns those).
export async function shared() {
  const q = await A.sb.from('plans').select('owner,data,updated_at').neq('owner', A.user.id).order('updated_at', { ascending: false });
  return q.error ? [] : q.data;
}
