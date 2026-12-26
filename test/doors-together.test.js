// The doors of one plan on two phones (supabase/migrations/20261227100000_together_plans.sql), tried by the wrong
// person. The scratch database (tools/db_scratch.mjs) holds the file already, because it is newer than the
// snapshot; this test runs it one more time (it must be safe to run again). Nothing here reaches the live database.
// The cast: a visitor (not signed in); Mia made the plan; Noa joined with a code; Oli is signed in and on no plan.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scratch } from '../tools/db_scratch.mjs';

const id = n => `${String(n).repeat(8)}-0000-4000-8000-000000000000`;
const P = { mia: id(1), noa: id(2), oli: id(3) };
const PLAN = id('a');
const VISITOR = null;
const CODE = 'code-open-000000000000001';
const FILE = readFileSync(new URL('../supabase/migrations/20261227100000_together_plans.sql', import.meta.url), 'utf8');
const TABLES = ['together_plans', 'together_members', 'together_invites', 'together_fields'];
const SCENE = `
truncate auth.users restart identity cascade;
delete from together_plans;
insert into auth.users (id, email, email_confirmed_at) values
  ('${P.mia}', 'mia@example.com', now()), ('${P.noa}', 'noa@example.com', now()), ('${P.oli}', 'oli@example.com', now());
insert into together_plans (id, name, made_by) values ('${PLAN}', 'Home', '${P.mia}');
insert into together_members (plan_id, user_id, name) values ('${PLAN}', '${P.mia}', 'Mia'), ('${PLAN}', '${P.noa}', 'Noa');
insert into together_invites (code, plan_id, made_by) values ('${CODE}', '${PLAN}', '${P.mia}');
insert into together_fields (plan_id, key, value, changed_by) values ('${PLAN}', 'spend', '{"v": 3600}', '${P.mia}');
`;

let db;
before(async () => {
  db = await scratch();
  assert.equal((await db.root(FILE)).refused, undefined, 'the file runs a second time');
});
after(async () => {
  await db?.close();
});

// Sets the scene afresh, tries one thing as one person, and gives back what happened.
async function attempt(who, sql) {
  await db.root(SCENE);
  return db.as(who, sql);
}
const field = async k => (await db.root(`select * from together_fields where plan_id = '${PLAN}' and key = '${k}'`)).rows[0];

test('each table of the shared plan has row security on', async () => {
  const { rows } = await db.root(`select relname from pg_class where relname in ('${TABLES.join("','")}') and not relrowsecurity`);
  assert.deepEqual(rows, []);
});

test('a visitor reads, adds, changes and removes nothing, and calls no function', async () => {
  for (const t of TABLES) {
    assert.ok((await attempt(VISITOR, `select * from ${t}`)).refused, `a visitor read ${t}`);
    assert.ok((await attempt(VISITOR, `insert into ${t} default values`)).refused, `a visitor added to ${t}`);
    assert.ok((await attempt(VISITOR, `update ${t} set plan_id = plan_id`)).refused || t === 'together_plans', `a visitor changed ${t}`);
    assert.ok((await attempt(VISITOR, `delete from ${t}`)).refused, `a visitor deleted from ${t}`);
  }
  assert.ok((await attempt(VISITOR, `update together_plans set name = 'x'`)).refused);
  for (const call of [
    `make_together('x', 'y')`,
    `together_invite('${PLAN}')`,
    `join_together('${CODE}', 'y')`,
    `together_put('${PLAN}', '{"spend": {"v": 1}}')`,
    `leave_together('${PLAN}')`,
    `is_together_member('${PLAN}')`,
  ])
    assert.ok((await attempt(VISITOR, `select ${call}`)).refused, `a visitor called ${call}`);
});

test('a signed-in person outside the plan sees none of it and changes none of it', async () => {
  for (const t of TABLES) assert.equal((await attempt(P.oli, `select * from ${t}`)).rows.length, 0, `an outsider read ${t}`);
  assert.match((await attempt(P.oli, `select together_put('${PLAN}', '{"spend": {"v": 1}}')`)).refused ?? '', /not your plan/);
  assert.equal((await field('spend')).value.v, 3600, 'the part is as it was');
  assert.match((await attempt(P.oli, `select together_invite('${PLAN}')`)).refused ?? '', /not your plan/);
  await attempt(P.oli, `select leave_together('${PLAN}')`);
  assert.equal((await db.root(`select * from together_members where plan_id = '${PLAN}'`)).rows.length, 2, 'nobody was removed');
});

test('nobody writes to a table directly, not even a member: every write is a function', async () => {
  for (const who of [P.mia, P.noa, P.oli]) {
    assert.ok((await attempt(who, `insert into together_plans (name, made_by) values ('Mine', '${who}')`)).refused);
    assert.ok((await attempt(who, `insert into together_members (plan_id, user_id) values ('${PLAN}', '${who}')`)).refused);
    assert.ok((await attempt(who, `insert into together_invites (code, plan_id, made_by) values ('code-own-0000000000000002', '${PLAN}', '${who}')`)).refused);
    assert.ok((await attempt(who, `insert into together_fields (plan_id, key, value) values ('${PLAN}', 'take', '{"v": 1}')`)).refused);
    assert.ok((await attempt(who, `update together_fields set value = '{"v": 1}'`)).refused);
    assert.ok((await attempt(who, `update together_fields set changed_by = '${P.oli}'`)).refused, 'who changed a part cannot be faked');
    assert.ok((await attempt(who, `update together_members set name = 'x'`)).refused);
    assert.ok((await attempt(who, `update together_plans set made_by = '${who}'`)).refused);
    assert.ok((await attempt(who, `update together_invites set used_by = null`)).refused);
    for (const t of TABLES) assert.ok((await attempt(who, `delete from ${t}`)).refused, `${t} has no direct delete`);
  }
});

test('members read the plan, its people and its parts; an invite is read only by the member who made it', async () => {
  for (const who of [P.mia, P.noa]) {
    assert.equal((await attempt(who, `select * from together_plans`)).rows.length, 1);
    assert.equal((await attempt(who, `select * from together_members`)).rows.length, 2);
    assert.equal((await attempt(who, `select * from together_fields`)).rows.length, 1);
  }
  assert.equal((await attempt(P.mia, `select * from together_invites`)).rows.length, 1);
  assert.equal((await attempt(P.noa, `select * from together_invites`)).rows.length, 0);
});

test('a write says who made it, keeps the value before it, and leaves an unchanged part alone', async () => {
  await attempt(P.noa, `select together_put('${PLAN}', '{"spend": {"v": 4000}, "take": {"v": 5200}}')`);
  const s = await field('spend');
  assert.equal(s.value.v, 4000);
  assert.equal(s.changed_by, P.noa, 'changed by the person who asked');
  assert.equal(s.prev.v, 3600, 'the value before is kept');
  assert.equal(s.prev_by, P.mia, 'with who wrote it');
  assert.equal((await field('take')).changed_by, P.noa);
  // Mia sends the same value for spend, and a new one for take: only take moves.
  await db.as(P.mia, `select together_put('${PLAN}', '{"spend": {"v": 4000}, "take": {"v": 5000}}')`);
  assert.equal((await field('spend')).changed_by, P.noa, 'the same value does not change who changed it');
  assert.equal((await field('spend')).prev.v, 3600);
  const t = await field('take');
  assert.equal(t.changed_by, P.mia);
  assert.equal(t.prev.v, 5200, 'the later write stays, and the earlier one is kept beside it');
  assert.equal(t.prev_by, P.noa);
});

test('a write has limits: one object, 400 parts, and one part under 120,000 bytes', async () => {
  assert.match((await attempt(P.mia, `select together_put('${PLAN}', '[1, 2]')`)).refused ?? '', /one object/);
  const many = JSON.stringify(Object.fromEntries(Array.from({ length: 401 }, (_, i) => ['k' + i, { v: i }])));
  assert.match((await attempt(P.mia, `select together_put('${PLAN}', '${many}')`)).refused ?? '', /too many parts/);
  assert.equal((await db.root(`select count(*)::int as n from together_fields`)).rows[0].n, 1, 'a refused write leaves nothing behind');
  // Random letters, so the database cannot squeeze them small.
  const big = JSON.stringify({ log: { v: Array.from({ length: 30000 }, () => Math.random().toString(36).slice(2, 12)).join('') } });
  assert.ok((await attempt(P.mia, `select together_put('${PLAN}', '${big}')`)).refused, 'a part that is too large is refused');
});

test('a code works one time, for one person, and makes that person a member', async () => {
  assert.equal((await attempt(P.oli, `select join_together('${CODE}', 'Oli') as p`)).rows[0].p, PLAN);
  assert.equal((await db.as(P.oli, `select * from together_fields`)).rows.length, 1, 'Oli now reads the parts');
  assert.equal((await db.as(P.oli, `select name from together_members where user_id = '${P.oli}'`)).rows[0].name, 'Oli');
  await db.root(`insert into auth.users (id, email) values ('${id(4)}', 'pat@example.com')`);
  assert.match((await db.as(id(4), `select join_together('${CODE}', 'Pat')`)).refused ?? '', /used, too old or unknown/, 'the code is spent');
  assert.match((await attempt(P.oli, `select join_together('no-such-code-00000000000', 'Oli')`)).refused ?? '', /used, too old or unknown/);
  await db.root(`${SCENE} update together_invites set made_at = now() - interval '8 days'`);
  assert.match((await db.as(P.oli, `select join_together('${CODE}', 'Oli')`)).refused ?? '', /used, too old or unknown/, 'a code is good for 7 days');
});

test('a member makes a code; a plan holds 6 people at most', async () => {
  const made = await attempt(P.noa, `select together_invite('${PLAN}') as c`);
  assert.equal(made.rows[0].c.length, 32);
  assert.equal((await db.as(P.noa, `select * from together_invites`)).rows.length, 1, 'Noa reads the code Noa made');
  await db.root(`${SCENE}
    insert into auth.users (id, email) select ('0000000' || g || '-0000-4000-8000-000000000000')::uuid, 'p' || g || '@example.com' from generate_series(4, 7) g;
    insert into together_members (plan_id, user_id) select '${PLAN}', id from auth.users where email like 'p%@example.com';`);
  assert.match((await db.as(P.oli, `select join_together('${CODE}', 'Oli')`)).refused ?? '', /full/);
});

test('making a plan makes its first member; leaving keeps the plan for the others; the last one out removes it', async () => {
  const made = await attempt(P.oli, `select make_together('Ours', 'Oli') as p`);
  const p = made.rows[0].p;
  assert.equal((await db.as(P.oli, `select * from together_plans`)).rows.length, 1);
  assert.equal((await db.as(P.oli, `select together_put('${p}', '{"take": {"v": 1}}')`)).refused, undefined);
  await db.as(P.oli, `select leave_together('${p}')`);
  assert.equal((await db.root(`select * from together_plans where id = '${p}'`)).rows.length, 0, 'the last one out removes the plan');
  assert.equal((await db.root(`select * from together_fields where plan_id = '${p}'`)).rows.length, 0, 'and its parts');
  await attempt(P.noa, `select leave_together('${PLAN}')`);
  assert.equal((await db.root(`select * from together_plans where id = '${PLAN}'`)).rows.length, 1, 'Mia is still on it');
  assert.equal((await db.as(P.noa, `select * from together_fields`)).rows.length, 0, 'Noa reads it no more');
});

test('deleting an account takes the person off the plan and leaves the plan to the other', async () => {
  await db.root(`${SCENE} delete from auth.users where id = '${P.mia}'`);
  assert.equal((await db.root(`select * from together_members where plan_id = '${PLAN}'`)).rows.length, 1);
  const s = await field('spend');
  assert.equal(s.value.v, 3600, 'the part stays');
  assert.equal(s.changed_by, null, 'with no name on it');
  await db.root(`delete from auth.users where id = '${P.noa}'`);
  assert.equal((await db.root(`select * from together_plans`)).rows.length, 0, 'the last account gone, the plan is gone');
});

test('the undo runs, takes the four tables away, and the file runs again after it', async () => {
  const undo = readFileSync(new URL('../supabase/undo/20261227100000_together_plans.sql', import.meta.url), 'utf8');
  assert.equal((await db.root(undo)).refused, undefined, 'the undo runs');
  assert.equal((await db.root(`select relname from pg_class where relname like 'together_%'`)).rows.length, 0);
  assert.equal((await db.root(`select proname from pg_proc where proname like '%together%'`)).rows.length, 0);
  assert.equal((await db.root(FILE)).refused, undefined, 'the file runs again');
  assert.equal((await attempt(P.mia, `select * from together_fields`)).rows.length, 1);
});
