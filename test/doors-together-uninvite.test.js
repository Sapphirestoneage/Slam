// The door of "cancel an open invite link" (supabase/migrations/20261228100000_together_uninvite.sql), tried by the
// wrong person. The scratch database (tools/db_scratch.mjs) holds the file already, because it is newer than the
// snapshot; this test runs it one more time (it must be safe to run again). Nothing here reaches the live database.
// The cast: a visitor (not signed in); Mia made the plan and one open code; Noa joined and made one open code;
// Oli is signed in and on no plan.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scratch } from '../tools/db_scratch.mjs';

const id = n => `${String(n).repeat(8)}-0000-4000-8000-000000000000`;
const P = { mia: id(1), noa: id(2), oli: id(3) };
const PLAN = id('a');
const VISITOR = null;
const MIAS = 'code-mia-0000000000000001';
const NOAS = 'code-noa-0000000000000002';
const USED = 'code-used-000000000000003';
const BASE = readFileSync(new URL('../supabase/migrations/20261227100000_together_plans.sql', import.meta.url), 'utf8');
const FILE = readFileSync(new URL('../supabase/migrations/20261228100000_together_uninvite.sql', import.meta.url), 'utf8');
const SCENE = `
truncate auth.users restart identity cascade;
delete from together_plans;
insert into auth.users (id, email, email_confirmed_at) values
  ('${P.mia}', 'mia@example.com', now()), ('${P.noa}', 'noa@example.com', now()), ('${P.oli}', 'oli@example.com', now());
insert into together_plans (id, name, made_by) values ('${PLAN}', 'Home', '${P.mia}');
insert into together_members (plan_id, user_id, name) values ('${PLAN}', '${P.mia}', 'Mia'), ('${PLAN}', '${P.noa}', 'Noa');
insert into together_invites (code, plan_id, made_by) values ('${MIAS}', '${PLAN}', '${P.mia}'), ('${NOAS}', '${PLAN}', '${P.noa}');
insert into together_invites (code, plan_id, made_by, used_by) values ('${USED}', '${PLAN}', '${P.mia}', '${P.noa}');
`;

let db;
before(async () => {
  db = await scratch();
  assert.equal((await db.root(BASE)).refused, undefined, 'the file of the shared plan runs');
  assert.equal((await db.root(FILE)).refused, undefined, 'the file runs a second time');
});
after(async () => {
  await db?.close();
});

async function attempt(who, sql) {
  await db.root(SCENE);
  return db.as(who, sql);
}
const codes = async () => (await db.root(`select code from together_invites order by code`)).rows.map(r => r.code);

test('a visitor cannot call it', async () => {
  assert.ok((await attempt(VISITOR, `select together_uninvite('${MIAS}')`)).refused, 'a visitor cancelled a link');
  assert.deepEqual(await codes(), [MIAS, NOAS, USED].sort(), 'each code is as it was');
});

test('the member who made an open code cancels it, and then nobody can join with it', async () => {
  assert.equal((await attempt(P.mia, `select together_uninvite('${MIAS}') as ok`)).rows[0].ok, true);
  assert.deepEqual(await codes(), [NOAS, USED].sort(), 'only that code is gone');
  assert.match((await db.as(P.oli, `select join_together('${MIAS}', 'Oli')`)).refused ?? '', /used, too old or unknown/);
  assert.equal((await db.root(`select * from together_members where plan_id = '${PLAN}'`)).rows.length, 2, 'nobody joined');
  assert.equal((await db.as(P.mia, `select together_uninvite('${MIAS}') as ok`)).rows[0].ok, false, 'a second time: none to remove');
});

test('a member does not cancel the code of another member; a person outside the plan cancels none', async () => {
  assert.equal((await attempt(P.noa, `select together_uninvite('${MIAS}') as ok`)).rows[0].ok, false);
  assert.equal((await attempt(P.oli, `select together_uninvite('${MIAS}') as ok`)).rows[0].ok, false);
  assert.equal((await attempt(P.oli, `select together_uninvite('${NOAS}') as ok`)).rows[0].ok, false);
  assert.deepEqual(await codes(), [MIAS, NOAS, USED].sort());
});

test('a used code stays: it is the record of who joined with it', async () => {
  assert.equal((await attempt(P.mia, `select together_uninvite('${USED}') as ok`)).rows[0].ok, false);
  assert.deepEqual(await codes(), [MIAS, NOAS, USED].sort());
});

test('a person who left the plan cancels nothing on it', async () => {
  await db.root(SCENE);
  await db.as(P.noa, `select leave_together('${PLAN}')`);
  assert.equal((await db.as(P.noa, `select together_uninvite('${NOAS}') as ok`)).rows[0].ok, false);
  assert.ok((await codes()).includes(NOAS));
});

test('the table still has no direct delete, for anyone', async () => {
  for (const who of [P.mia, P.noa, P.oli]) assert.ok((await attempt(who, `delete from together_invites`)).refused);
});

test('the undo runs, takes the function away, and the file runs again after it', async () => {
  const undo = readFileSync(new URL('../supabase/undo/20261228100000_together_uninvite.sql', import.meta.url), 'utf8');
  assert.equal((await db.root(undo)).refused, undefined, 'the undo runs');
  assert.equal((await db.root(`select proname from pg_proc where proname = 'together_uninvite'`)).rows.length, 0);
  assert.equal((await db.root(`select count(*)::int as n from together_invites`)).rows.length, 1, 'no table was touched');
  assert.equal((await db.root(FILE)).refused, undefined, 'the file runs again');
  assert.equal((await attempt(P.mia, `select together_uninvite('${MIAS}') as ok`)).rows[0].ok, true);
});
