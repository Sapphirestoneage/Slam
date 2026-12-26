// The doors of guilds between accounts (supabase/migrations/20261126120000_guilds.sql), tried by the wrong person.
// That file is run by the owner by hand, so the scratch database (tools/db_scratch.mjs) does not hold it: this test
// adds it, two times (it must be safe to run again). Nothing here reaches the live database.
// The cast: a visitor (not signed in); Mia made the guild; Noa joined with a code; Oli is signed in and in no guild.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scratch } from '../tools/db_scratch.mjs';

const id = n => `${String(n).repeat(8)}-0000-4000-8000-000000000000`;
const P = { mia: id(1), noa: id(2), oli: id(3) };
const G = id('a');
const VISITOR = null;
const FILE = readFileSync(new URL('../supabase/migrations/20261126120000_guilds.sql', import.meta.url), 'utf8');
const TABLES = ['guilds', 'guild_members', 'guild_invites'];
const SCENE = `
truncate auth.users restart identity cascade;
insert into auth.users (id, email, email_confirmed_at) values
  ('${P.mia}', 'mia@example.com', now()), ('${P.noa}', 'noa@example.com', now()), ('${P.oli}', 'oli@example.com', now());
insert into guilds (id, name, date_day, made_by) values ('${G}', 'Home', 5, '${P.mia}');
insert into guild_members (guild_id, user_id) values ('${G}', '${P.mia}'), ('${G}', '${P.noa}');
insert into guild_invites (code, guild_id, made_by) values ('code-open-1', '${G}', '${P.mia}');
`;

let db;
before(async () => {
  db = await scratch();
  assert.equal((await db.root(FILE)).refused, undefined, 'the file runs');
  assert.equal((await db.root(FILE)).refused, undefined, 'and it runs a second time');
});
after(async () => {
  await db?.close();
});

// Sets the scene afresh, tries one thing as one person, and gives back what happened.
async function attempt(who, sql) {
  await db.root(SCENE);
  return db.as(who, sql);
}
// "kept out": the database said no, or said yes and touched nothing (row security hides the row).
const keptOut = r => Boolean(r.refused) || (r.rows.length === 0 && r.count === 0);
const maker = async () => (await db.root(`select made_by from guilds where id = '${G}'`)).rows[0]?.made_by;

test('each guild table has row security on', async () => {
  const { rows } = await db.root(`select relname from pg_class where relname in ('guilds','guild_members','guild_invites') and not relrowsecurity`);
  assert.deepEqual(rows, []);
});

test('a visitor reads, adds, changes and removes nothing, and calls neither function', async () => {
  for (const t of TABLES) {
    assert.ok((await attempt(VISITOR, `select * from ${t}`)).refused, `a visitor read ${t}`);
    assert.ok((await attempt(VISITOR, `insert into ${t} default values`)).refused, `a visitor added to ${t}`);
    assert.ok((await attempt(VISITOR, `delete from ${t}`)).refused, `a visitor deleted from ${t}`);
  }
  assert.ok((await attempt(VISITOR, `select join_guild('code-open-1')`)).refused);
  assert.ok((await attempt(VISITOR, `select is_guild_member('${G}')`)).refused);
});

test('a signed-in person outside the guild sees none of it and changes none of it', async () => {
  for (const t of TABLES) assert.equal((await attempt(P.oli, `select * from ${t}`)).rows.length, 0, `an outsider read ${t}`);
  assert.ok(keptOut(await attempt(P.oli, `update guilds set name = 'Mine'`)));
  assert.ok(keptOut(await attempt(P.oli, `delete from guilds`)));
  assert.ok(keptOut(await attempt(P.oli, `delete from guild_members`)));
  assert.ok((await attempt(P.oli, `insert into guild_members (guild_id, user_id) values ('${G}', '${P.oli}')`)).refused, 'no joining without a code');
  assert.ok((await attempt(P.oli, `insert into guild_invites (code, guild_id, made_by) values ('own-code', '${G}', '${P.oli}')`)).refused);
  assert.ok((await attempt(P.oli, `insert into guilds (name, made_by) values ('Fake', '${P.mia}')`)).refused, 'no guild in another name');
});

test('who made a guild cannot be changed, so a member cannot take it and delete it', async () => {
  for (const who of [P.noa, P.mia]) {
    assert.ok((await attempt(who, `update guilds set made_by = '${P.noa}' where id = '${G}'`)).refused, 'made_by is locked');
    assert.equal(await maker(), P.mia);
  }
  assert.ok(keptOut(await attempt(P.noa, `delete from guilds where id = '${G}'`)), 'a member who did not make it cannot delete it');
  assert.equal(await maker(), P.mia, 'the guild is still there');
  assert.ok((await attempt(P.noa, `update guilds set made_at = now() where id = '${G}'`)).refused);
});

test('a member changes the name and the day, their own switches, and nobody else\'s row', async () => {
  assert.equal((await attempt(P.noa, `update guilds set name = 'Us', date_day = 9 where id = '${G}'`)).count, 1);
  assert.equal((await attempt(P.noa, `update guild_members set shown = '{"era": true}', mentor = true where user_id = '${P.noa}'`)).count, 1);
  assert.ok(keptOut(await attempt(P.noa, `update guild_members set mentor = true where user_id = '${P.mia}'`)));
  assert.ok(keptOut(await attempt(P.noa, `delete from guild_members where user_id = '${P.mia}'`)), 'a member removes only themself');
  assert.ok((await attempt(P.noa, `update guild_members set guild_id = gen_random_uuid() where user_id = '${P.noa}'`)).refused, 'a row cannot move to another guild');
  assert.ok((await attempt(P.noa, `update guild_members set user_id = '${P.oli}' where user_id = '${P.noa}'`)).refused);
  assert.equal((await attempt(P.noa, `delete from guild_members where user_id = '${P.noa}'`)).count, 1, 'a member leaves');
});

test('invites: members read and make them, nobody changes or removes them, and a code works one time', async () => {
  assert.equal((await attempt(P.noa, `select * from guild_invites`)).rows.length, 1);
  assert.equal((await attempt(P.noa, `insert into guild_invites (code, guild_id, made_by) values ('code-2', '${G}', '${P.noa}')`)).count, 1);
  assert.ok((await attempt(P.noa, `insert into guild_invites (code, guild_id, made_by) values ('code-3', '${G}', '${P.mia}')`)).refused);
  assert.ok((await attempt(P.noa, `update guild_invites set used_by = null`)).refused);
  assert.ok((await attempt(P.noa, `delete from guild_invites`)).refused);
  assert.equal((await attempt(P.oli, `select join_guild('code-open-1') as g`)).rows[0].g, G, 'Oli joins with the code');
  assert.equal((await db.as(P.oli, `select * from guild_members`)).rows.length, 3, 'and now reads the members');
  assert.match((await db.as(P.mia, `select join_guild('code-open-1')`)).refused ?? '', /used or unknown/, 'the code is spent');
  assert.match((await attempt(P.oli, `select join_guild('no-such-code')`)).refused ?? '', /used or unknown/);
});

test('the maker reads the guild right after making it, and deleting an account takes its guild rows with it', async () => {
  const made = await attempt(P.oli, `insert into guilds (name, made_by) values ('New', '${P.oli}') returning id`);
  assert.equal(made.rows.length, 1);
  assert.equal((await db.as(P.oli, `insert into guild_members (guild_id, user_id) values ('${made.rows[0].id}', '${P.oli}')`)).count, 1);
  await db.root(`${SCENE} delete from auth.users where id = '${P.noa}'`);
  assert.equal((await db.root(`select * from guild_members where user_id = '${P.noa}'`)).rows.length, 0);
  assert.equal(await maker(), P.mia, 'the guild of another person stays');
});
