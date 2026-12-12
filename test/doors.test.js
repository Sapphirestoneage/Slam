// Every door of the database, tried by the wrong person.
// A scratch copy of the database is built in this process (tools/db_scratch.mjs): the live structure and rules as
// written down in supabase/schema.sql, plus the migrations newer than it. Nothing here reaches the live database.
// The cast: a visitor (not signed in), an outsider (signed in, tied to nobody), three clients, two coaches, the admin.
//   Ana   is a client of coach Cal and shares with her coach.
//   Ben   is a client of coach Cal and does not share.
//   Dee   is a client of coach Eve.
// Each line says who tries what and what must happen. A door that opens for the wrong person fails the run.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { scratch } from '../tools/db_scratch.mjs';

const id = n => `${String(n).repeat(8)}-0000-4000-8000-000000000000`;
const P = { out: id(1), ana: id(2), ben: id(3), dee: id(4), cal: id(5), eve: id(6), admin: id(7), soon: id(8) };
const VISITOR = null;

const SCENE = `
insert into auth.users (id, email, email_confirmed_at) values
  ('${P.out}', 'out@example.com', now()), ('${P.ana}', 'ana@example.com', now()), ('${P.ben}', 'ben@example.com', now()),
  ('${P.dee}', 'dee@example.com', now()), ('${P.cal}', 'cal@example.com', now()), ('${P.eve}', 'eve@example.com', now()),
  ('${P.admin}', 'Owner@Example.com', now()), ('${P.soon}', 'soon@example.com', null);
insert into app_admins (email) values ('owner@example.com'), ('soon@example.com');
insert into coaches (user_id) values ('${P.cal}'), ('${P.eve}');
insert into coach_clients (coach, client) values ('${P.cal}', '${P.ana}'), ('${P.cal}', '${P.ben}'), ('${P.eve}', '${P.dee}');
insert into games (id, owner, name, data, share_with_coach) values
  ('${id('a')}', '${P.ana}', 'Ana', '{"cash": 1}', true), ('${id('b')}', '${P.ben}', 'Ben', '{"cash": 2}', false),
  ('${id('d')}', '${P.dee}', 'Dee', '{"cash": 3}', true), ('${id('c')}', '${P.cal}', 'Cal', '{}', true);
insert into plans (owner, data, share_with_coach) values
  ('${P.ana}', '{"a": {"age": 30}}', true), ('${P.ben}', '{"a": {"age": 40}}', false), ('${P.dee}', '{"a": {"age": 50}}', true);
insert into homework (id, coach, client, body) values ('${id('e')}', '${P.cal}', '${P.ana}', 'List your debts');
insert into coach_notes (coach, client, kind, body) values ('${P.cal}', '${P.ana}', 'note', 'Private note about Ana'), ('${P.eve}', '${P.dee}', 'note', 'Private note about Dee');
insert into live_invites (id, token, coach, coach_name, client_name) values ('${id('f')}', 'tok-of-cal-0123456789', '${P.cal}', 'Cal', 'New client');
insert into live_sessions (id, coach, client, state) values ('${id(9)}', '${P.cal}', '${P.ana}', 'live');
insert into live_lines (id, session, side, by, body, at) values ('${id(0)}', '${id(9)}', 'coach', '${P.cal}', 'Hello Ana', now());
insert into content_packs (pack, payload) values ('extra', '{"t": "Extra"}');
insert into player_entitlements (user_id, pack, granted_by) values ('${P.ana}', 'extra', '${P.admin}');
insert into account_setup (user_id, founding_no, share_code) values ('${P.ana}', 1, 'anacode1');
insert into reports (owner, type, note) values ('${P.ana}', 'bug', 'From Ana'), (null, 'idea', 'From a visitor');
insert into save_failures (user_id, msg) values ('${P.ana}', 'failed once');
insert into admin_audit (actor, action) values ('${P.admin}', 'backup');
insert into card_library (id, data) values ('card1', '{}');
insert into first_numbers (id, secs, taps) values ('${id('a')}', 10, 5);
insert into link_opens (id, ref) values ('${id('a')}', 'abc');
insert into app_steps (session, step) values ('session-1', 'start');
insert into reg_modules (id, name, status) values ('m1', 'Module', 'working');
`;

let db;
before(async () => {
  db = await scratch();
});
after(async () => {
  await db?.close();
});

// Sets the scene afresh, tries one thing as one person, and gives back what happened.
async function attempt(who, sql) {
  await db.root(`truncate auth.users, app_admins, content_packs, admin_audit, card_library, first_numbers, link_opens, app_steps, reg_modules, save_failures, coach_notes restart identity cascade; ${SCENE}`);
  return db.as(who, sql);
}
const rows = r => (r.refused ? `refused: ${r.refused}` : r.rows.length);
const changed = r => (r.refused ? `refused: ${r.refused}` : r.count);
// "kept out": the database said no, or said yes and touched nothing (row security hides the row).
const keptOut = r => Boolean(r.refused) || (r.rows.length === 0 && r.count === 0);

const TABLES = ['account_setup', 'admin_audit', 'ai_passes', 'app_admins', 'app_steps', 'card_library', 'coach_clients', 'coach_notes', 'coaches', 'content_packs',
  'first_numbers', 'games', 'homework', 'link_opens', 'live_invites', 'live_lines', 'live_sessions', 'plans', 'player_entitlements', 'reg_features',
  'reg_fields', 'reg_flow_steps', 'reg_links', 'reg_modules', 'reports', 'save_failures'];

test('the list of tables here is the list in the database (a new table needs its doors tried)', async () => {
  const { rows: found } = await db.root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`);
  assert.deepEqual(found.map(r => r.relname), TABLES);
  const { rows: open } = await db.root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(open, [], 'a table without row security');
});

test('a visitor reads the card library and nothing else', async () => {
  for (const t of TABLES) {
    const r = await attempt(VISITOR, `select * from ${t}`);
    if (t === 'card_library') assert.equal(rows(r), 1);
    else assert.ok(r.refused, `a visitor read ${t}`);
  }
});

test('a visitor adds a report, a step, a first number and a link open, and nothing else', async () => {
  assert.equal(changed(await attempt(VISITOR, `insert into reports (type, note) values ('bug', 'hello')`)), 1);
  assert.equal(changed(await attempt(VISITOR, `insert into app_steps (session, step) values ('session-2', 'start')`)), 1);
  assert.equal(changed(await attempt(VISITOR, `insert into first_numbers (id, secs, taps) values ('${id('b')}', 5, 3)`)), 1);
  assert.equal(changed(await attempt(VISITOR, `insert into link_opens (id, ref) values ('${id('b')}', 'x')`)), 1);
  // not in someone's name, not already marked fixed
  assert.ok((await attempt(VISITOR, `insert into reports (type, note, owner) values ('bug', 'as Ana', '${P.ana}')`)).refused);
  assert.ok((await attempt(VISITOR, `insert into reports (type, note, status) values ('bug', 'x', 'fixed')`)).refused);
  for (const t of TABLES.filter(x => !['reports', 'app_steps', 'first_numbers', 'link_opens'].includes(x)))
    assert.ok((await attempt(VISITOR, `insert into ${t} default values`)).refused, `a visitor added to ${t}`);
});

test('nobody but the owner of the database can empty a table (truncate ignores row security)', async () => {
  for (const who of [VISITOR, P.out, P.cal])
    for (const t of TABLES) assert.ok((await attempt(who, `truncate ${t} cascade`)).refused, `${who ?? 'a visitor'} emptied ${t}`);
});

test('nobody changes or removes a row in the tables a visitor can add to', async () => {
  for (const who of [VISITOR, P.out, P.cal])
    for (const t of ['reports', 'app_steps', 'first_numbers', 'link_opens', 'save_failures', 'admin_audit', 'app_admins']) {
      assert.ok(keptOut(await attempt(who, `delete from ${t}`)), `${who ?? 'a visitor'} deleted from ${t}`);
      assert.ok(keptOut(await attempt(who, `update ${t} set ${t === 'app_admins' ? 'email' : 'id'} = ${t === 'app_admins' ? 'email' : 'id'}`)), `${who ?? 'a visitor'} updated ${t}`);
    }
});

test('a visitor can call one function: the check of an invite link', async () => {
  const { rows: fns } = await db.root(`select p.oid::regprocedure::text as sig, has_function_privilege('anon', p.oid, 'execute') as anon,
    has_function_privilege('authenticated', p.oid, 'execute') as signed, p.prosecdef as definer, coalesce(p.proconfig::text, '') as config
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' order by 1`);
  assert.deepEqual(fns.filter(f => f.anon).map(f => f.sig), ['live_invite_check(text)']);
  // A function that runs with the owner's rights pins where it looks names up.
  for (const f of fns.filter(x => x.definer)) assert.match(f.config, /search_path=public, pg_temp/, `${f.sig} does not pin its search path`);
  // Trigger and helper functions are called by nobody.
  const closed = ['audit_row', 'first_numbers_guard', 'link_opens_guard', 'reports_guard', 'reg_touch', 'share_code_of', 'games_keep_owner', 'games_guard', 'app_steps_guard', 'save_failures_guard'];
  for (const f of fns.filter(x => closed.some(c => x.sig.startsWith(c + '(')))) assert.equal(f.signed, false, `${f.sig} can be called by a signed-in person`);
  const r = await attempt(VISITOR, `select live_invite_check('tok-of-cal-0123456789') as c`);
  assert.equal(r.rows[0].c.state, 'open');
  assert.equal((await attempt(VISITOR, `select live_invite_check('a-guess') as c`)).rows[0].c.state, 'none');
});

test('every admin function refuses everyone who is not the admin', async () => {
  const calls = [`admin_account('${P.ana}', 'block')`, `admin_account('${P.ana}', 'delete')`, 'admin_audit_list(10)', 'admin_backup()', 'admin_founding()', 'admin_health()',
    `admin_set_coach('${P.out}', true)`, `admin_set_pack('${P.out}', 'extra', true)`];
  for (const who of [P.out, P.ana, P.cal, P.soon])
    for (const c of calls) assert.match((await attempt(who, `select ${c}`)).refused ?? '', /admin only/, `${c} ran for ${who}`);
  for (const who of [P.out, P.ana, P.cal, P.soon]) assert.deepEqual((await attempt(who, 'select admin_overview() as o')).rows[0].o, { admin: false });
  // The admin is the confirmed account whose email is on the list, whatever the capitals.
  assert.equal((await attempt(P.admin, 'select is_admin() as a')).rows[0].a, true);
  assert.equal((await attempt(P.soon, 'select is_admin() as a')).rows[0].a, false, 'an email on the list that was never confirmed is not the admin');
  assert.equal((await attempt(P.admin, 'select admin_overview() as o')).rows[0].o.admin, true);
  assert.ok((await attempt(P.admin, 'select delete_my_account()')).refused, 'the admin account is not deleted from the app');
});

test('nobody makes themselves a coach, an admin, a client of a coach, or the holder of a pack', async () => {
  for (const who of [P.out, P.ana, P.cal]) {
    assert.ok((await attempt(who, `insert into coaches (user_id) values ('${who}')`)).refused);
    assert.ok((await attempt(who, `insert into app_admins (email) values ('out@example.com')`)).refused);
    assert.ok((await attempt(who, `insert into coach_clients (coach, client) values ('${who}', '${P.dee}')`)).refused);
    assert.ok((await attempt(who, `insert into player_entitlements (user_id, pack) values ('${who}', 'extra')`)).refused);
    assert.ok((await attempt(who, `insert into account_setup (user_id, share_code) values ('${who}', 'mine1234')`)).refused);
    assert.ok((await attempt(who, `insert into live_sessions (coach, client) values ('${who}', '${P.dee}')`)).refused);
    assert.ok((await attempt(who, `insert into live_invites (token, coach) values ('t', '${who}')`)).refused);
  }
  assert.match((await attempt(P.out, `select audit_write('export')`)).refused, /coach or admin only/);
  assert.match((await attempt(P.out, `select live_invite_make('x', 'y')`)).refused, /coach or admin only/);
  assert.match((await attempt(P.out, `select live_session_open('${P.ana}')`)).refused, /coach or admin only/);
});

test('a plan: its owner reads and writes it; a coach reads it only when it is shared with them; nobody else', async () => {
  assert.equal(rows(await attempt(P.ana, 'select * from plans')), 1);
  assert.equal(rows(await attempt(P.out, 'select * from plans')), 0);
  assert.equal(rows(await attempt(P.dee, 'select * from plans')), 1);
  const seen = await attempt(P.cal, 'select owner from plans');
  assert.deepEqual(seen.rows.map(r => r.owner), [P.ana], 'Cal sees Ana (shared), not Ben (not shared), not Dee (another coach)');
  assert.equal(rows(await attempt(P.eve, 'select * from plans')), 1);
  assert.equal(rows(await attempt(P.admin, 'select * from plans')), 3);
  // a coach reads, never writes
  assert.ok(keptOut(await attempt(P.cal, `update plans set data = '{}' where owner = '${P.ana}'`)));
  assert.ok(keptOut(await attempt(P.cal, `delete from plans where owner = '${P.ana}'`)));
  assert.ok((await attempt(P.out, `insert into plans (owner, data) values ('${P.ana}', '{}')`)).refused, 'a plan in someone else\'s name');
  assert.ok(keptOut(await attempt(P.out, `update plans set owner = '${P.out}' where owner = '${P.ana}'`)));
  // when Ana stops sharing, Cal stops seeing
  await db.root(`update plans set share_with_coach = false where owner = '${P.ana}'`);
  assert.equal(rows(await db.as(P.cal, 'select * from plans')), 0);
  assert.ok((await attempt(P.ana, `update plans set data = jsonb_build_object('x', repeat('x', 2100000))`)).refused, 'a plan over the size limit');
});

test('a saved game: the same, and a coach who edits a shared game cannot hand it to someone else', async () => {
  assert.equal(rows(await attempt(P.out, 'select * from games')), 0);
  assert.deepEqual((await attempt(P.cal, 'select name from games order by name')).rows.map(r => r.name), ['Ana', 'Cal']);
  assert.ok(keptOut(await attempt(P.out, `update games set data = '{}'`)));
  assert.ok(keptOut(await attempt(P.out, `delete from games`)));
  assert.ok(keptOut(await attempt(P.cal, `update games set data = '{}' where owner = '${P.ben}'`)), 'Ben does not share');
  assert.ok(keptOut(await attempt(P.cal, `update games set data = '{}' where owner = '${P.dee}'`)), 'Dee is not Cal\'s client');
  assert.ok(keptOut(await attempt(P.cal, `delete from games where owner = '${P.ana}'`)), 'a coach does not delete a client\'s game');
  // By design a coach edits a client's shared game: that is how a quest is assigned.
  assert.equal(changed(await attempt(P.cal, `update games set data = '{"quest": 1}' where owner = '${P.ana}'`)), 1);
  // ... but the row stays Ana's.
  assert.ok((await attempt(P.cal, `update games set owner = '${P.ben}' where owner = '${P.ana}'`)).refused, 'a coach moved a game to another client');
  assert.ok((await attempt(P.cal, `update games set owner = '${P.cal}' where owner = '${P.ana}'`)).refused, 'a coach took a game');
  assert.ok((await attempt(P.out, `insert into games (owner, name) values ('${P.ana}', 'planted')`)).refused);
  assert.ok((await attempt(P.ana, `update games set data = jsonb_build_object('x', repeat('x', 2100000))`)).refused, 'a game over the size limit');
  await db.root(`insert into games (owner, name) select '${P.out}', 'g' || n from generate_series(1, 50) n`);
  assert.ok((await db.as(P.out, `insert into games (name) values ('one more')`)).refused, 'more than 50 saved games on one account');
});

test('homework: the coach gives it to their own client, the client ticks it and changes nothing else', async () => {
  assert.equal(rows(await attempt(P.ana, 'select * from homework')), 1);
  assert.equal(rows(await attempt(P.cal, 'select * from homework')), 1);
  for (const who of [P.out, P.ben, P.dee, P.eve]) assert.equal(rows(await attempt(who, 'select * from homework')), 0);
  assert.equal(changed(await attempt(P.ana, `update homework set done_at = now()`)), 1);
  assert.ok((await attempt(P.ana, `update homework set body = 'Changed by the client'`)).refused);
  assert.ok((await attempt(P.ana, `update homework set coach = '${P.ana}'`)).refused);
  assert.ok(keptOut(await attempt(P.ana, 'delete from homework')));
  assert.ok(keptOut(await attempt(P.ben, `update homework set done_at = now()`)));
  assert.equal(changed(await attempt(P.cal, `insert into homework (client, body) values ('${P.ben}', 'For Ben')`)), 1);
  assert.ok((await attempt(P.cal, `insert into homework (client, body) values ('${P.dee}', 'For another coach\\'s client')`)).refused);
  assert.ok((await attempt(P.cal, `insert into homework (coach, client, body) values ('${P.eve}', '${P.ana}', 'In another coach\\'s name')`)).refused);
  assert.ok((await attempt(P.ana, `insert into homework (client, body) values ('${P.ana}', 'For myself')`)).refused);
  assert.ok((await attempt(P.cal, `insert into homework (client, body) values ('${P.ana}', repeat('x', 601))`)).refused);
  assert.ok(keptOut(await attempt(P.eve, 'delete from homework')));
});

test('a coach\'s notes are the coach\'s alone, and are about their own clients', async () => {
  assert.equal(rows(await attempt(P.cal, 'select * from coach_notes')), 1);
  for (const who of [P.out, P.ana, P.dee]) assert.equal(rows(await attempt(who, 'select * from coach_notes')), 0, 'the client does not read the notes about them');
  assert.equal(rows(await attempt(P.admin, 'select * from coach_notes')), 2);
  assert.ok(keptOut(await attempt(P.eve, `delete from coach_notes where client = '${P.ana}'`)));
  assert.equal(changed(await attempt(P.cal, `insert into coach_notes (client, body) values ('${P.ana}', 'more')`)), 1);
  assert.equal(changed(await attempt(P.cal, `insert into coach_notes (body) values ('a note to self')`)), 1);
  assert.ok((await attempt(P.cal, `insert into coach_notes (client, body) values ('${P.dee}', 'about someone else\\'s client')`)).refused);
  assert.ok((await attempt(P.cal, `insert into coach_notes (coach, client, body) values ('${P.eve}', '${P.ana}', 'in another name')`)).refused);
  assert.ok((await attempt(P.ana, `insert into coach_notes (body) values ('not a coach')`)).refused);
  assert.ok((await attempt(P.cal, `insert into coach_notes (body) values (repeat('x', 8001))`)).refused);
});

test('a live session and its lines belong to its two members', async () => {
  for (const who of [P.out, P.ben, P.eve]) {
    assert.equal(rows(await attempt(who, 'select * from live_sessions')), 0);
    assert.equal(rows(await attempt(who, 'select * from live_lines')), 0);
    assert.match((await attempt(who, `select live_session_set('${id(9)}', 'end')`)).refused, /not a member/);
    assert.ok((await attempt(who, `insert into live_lines (id, session, side, body, at) values ('${id('b')}', '${id(9)}', 'client', 'butting in', now())`)).refused);
  }
  assert.equal(rows(await attempt(P.ana, 'select * from live_lines')), 1);
  assert.equal(changed(await attempt(P.ana, `insert into live_lines (id, session, side, body, at) values ('${id('b')}', '${id(9)}', 'client', 'hi', now())`)), 1);
  assert.ok((await attempt(P.ana, `insert into live_lines (id, session, side, body, at) values ('${id('b')}', '${id(9)}', 'coach', 'as the coach', now())`)).refused);
  assert.ok((await attempt(P.ana, `insert into live_lines (id, session, side, by, body, at) values ('${id('b')}', '${id(9)}', 'client', '${P.cal}', 'in the coach\\'s name', now())`)).refused);
  assert.ok((await attempt(P.ana, 'update live_lines set body = \'edited\'')).refused);
  assert.match((await attempt(P.cal, `select live_session_open('${P.dee}')`)).refused, /not your client/);
  assert.equal(rows(await attempt(P.eve, 'select * from live_invites')), 0, 'a coach does not see another coach\'s invites');
});

test('an invite link works once, for the person who used it', async () => {
  const first = await attempt(P.out, `select live_invite_use('tok-of-cal-0123456789') as u`);
  assert.equal(first.rows[0].u.state, 'ok');
  assert.equal((await db.as(P.dee, `select live_invite_use('tok-of-cal-0123456789') as u`)).rows[0].u.state, 'used');
  assert.equal((await db.as(P.cal, `select live_invite_use('tok-of-cal-0123456789') as u`)).rows[0].u.state, 'own');
  await db.root(`update live_invites set used_at = null, used_by = null, expires_at = now() - interval '1 minute'`);
  assert.equal((await db.as(P.ben, `select live_invite_use('tok-of-cal-0123456789') as u`)).rows[0].u.state, 'expired');
  assert.ok((await attempt(VISITOR, `select live_invite_use('tok-of-cal-0123456789')`)).refused, 'a visitor must sign in to use an invite');
  // The token cannot be guessed: 64 characters from two random ids.
  const made = await attempt(P.cal, `select live_invite_make('A', 'B') as m`);
  assert.match(made.rows[0].m.token, /^[0-9a-f]{64}$/);
});

test('the AI pass and new invite links have a limit for each coach', async () => {
  // Only a coach or the admin starts a pass, and the count is closed to everyone.
  assert.ok((await attempt(VISITOR, `select ai_pass_start('${id(9)}')`)).refused);
  assert.match((await attempt(P.ana, `select ai_pass_start('${id(9)}')`)).refused, /coach or admin only/);
  const first = await attempt(P.cal, `select ai_pass_start('${id(9)}') as p`);
  assert.deepEqual(first.rows[0].p, { ok: true, left: 19 });
  for (const who of [VISITOR, P.ana, P.cal, P.admin]) {
    assert.ok(keptOut(await db.as(who, 'select * from ai_passes')), `${who} read the count of passes`);
    assert.ok((await db.as(who, `insert into ai_passes (who) values ('${P.cal}')`)).refused, `${who} wrote the count of passes`);
    assert.ok(keptOut(await db.as(who, 'delete from ai_passes')), `${who} cleared the count of passes`);
  }
  // Six in an hour, then wait. The seventh is not counted.
  for (let i = 0; i < 5; i++) await db.as(P.cal, `select ai_pass_start('${id(9)}')`);
  assert.deepEqual((await db.as(P.cal, `select ai_pass_start('${id(9)}') as p`)).rows[0].p, { ok: false, wait: 'hour' });
  assert.equal((await db.root('select count(*)::int as n from ai_passes')).rows[0].n, 6);
  // One coach at the limit does not stop another.
  assert.equal((await db.as(P.eve, `select ai_pass_start(null) as p`)).rows[0].p.ok, true);
  // Twenty in a day, then wait until tomorrow.
  await db.root(`update ai_passes set at = now() - interval '2 hours' where who = '${P.cal}'`);
  await db.root(`insert into ai_passes (who, at) select '${P.cal}', now() - interval '3 hours' from generate_series(1, 14)`);
  assert.deepEqual((await db.as(P.cal, `select ai_pass_start('${id(9)}') as p`)).rows[0].p, { ok: false, wait: 'day' });
  await db.root(`update ai_passes set at = now() - interval '25 hours' where who = '${P.cal}'`);
  assert.equal((await db.as(P.cal, `select ai_pass_start('${id(9)}') as p`)).rows[0].p.ok, true);
  // Deleting the account takes its count with it.
  await db.as(P.cal, 'select delete_my_account()');
  assert.equal((await db.root(`select count(*)::int as n from ai_passes where who = '${P.cal}'`)).rows[0].n, 0);

  // Invite links: 40 in a day for one coach.
  await attempt(P.eve, 'select 1');
  await db.root(`insert into live_invites (token, coach) select 'flood-' || n, '${P.eve}' from generate_series(1, 39) n`);
  assert.equal((await db.as(P.eve, `select live_invite_make('A', 'B') as m`)).rows.length, 1);
  assert.match((await db.as(P.eve, `select live_invite_make('A', 'B')`)).refused, /too many invite links today/);
  assert.equal((await db.as(P.cal, `select live_invite_make('A', 'B') as m`)).rows.length, 1);
});

test('reports, failed saves, packs, the setup row: each person sees their own', async () => {
  assert.equal(rows(await attempt(P.ana, 'select * from reports')), 1);
  assert.equal(rows(await attempt(P.out, 'select * from reports')), 0);
  assert.equal(rows(await attempt(P.admin, 'select * from reports')), 2);
  assert.ok((await attempt(P.out, `insert into reports (type, note, owner) values ('bug', 'as Ana', '${P.ana}')`)).refused);
  assert.ok(keptOut(await attempt(P.ana, `update reports set status = 'fixed'`)), 'only the admin marks a report fixed');
  assert.equal(rows(await attempt(P.ana, 'select * from save_failures')), 0, 'failed saves are read by the admin');
  assert.ok((await attempt(P.out, `insert into save_failures (user_id, msg) values ('${P.ana}', 'in her name')`)).refused);
  assert.equal(rows(await attempt(P.ana, 'select * from content_packs')), 1);
  assert.equal(rows(await attempt(P.out, 'select * from content_packs')), 0, 'a pack is read by its holders');
  assert.equal(rows(await attempt(P.out, 'select * from player_entitlements')), 0);
  assert.equal(rows(await attempt(P.out, 'select * from account_setup')), 0);
  assert.equal(rows(await attempt(P.out, 'select * from coach_clients')), 0);
  assert.equal(rows(await attempt(P.cal, 'select * from coach_clients')), 2);
  assert.equal(rows(await attempt(P.cal, 'select * from coaches')), 1, 'a coach sees that they are a coach, not who else is');
  for (const t of ['admin_audit', 'app_admins']) for (const who of [P.out, P.cal, P.admin]) assert.ok((await attempt(who, `select * from ${t}`)).refused, `${t} is reached only through the admin functions`);
  for (const t of ['reg_modules', 'app_steps', 'first_numbers', 'link_opens']) {
    assert.equal(rows(await attempt(P.cal, `select * from ${t}`)), 0);
    assert.equal(rows(await attempt(P.admin, `select * from ${t}`)), 1);
  }
});

test('the tables anyone can add to refuse a flood', async () => {
  await attempt(VISITOR, 'select 1');
  await db.root(`insert into app_steps (session, step) select 'session-flood', 's' || n from generate_series(1, 4999) n`);
  assert.match((await db.as(VISITOR, `insert into app_steps (session, step) values ('session-3', 'start')`)).refused, /too many rows/);
  await db.root(`insert into save_failures (user_id, msg) select '${P.out}', 'm' from generate_series(1, 30)`);
  assert.match((await db.as(P.out, `insert into save_failures (msg) values ('one more')`)).refused, /too many rows/);
  // A row's time is the database's, not the sender's (the hourly count cannot be dodged with an old date).
  await db.root('delete from app_steps');
  await db.as(VISITOR, `insert into app_steps (session, step, at) values ('session-4', 'start', '2020-01-01')`);
  assert.equal((await db.root(`select count(*)::int as n from app_steps where at > now() - interval '1 minute'`)).rows[0].n, 1);
});

test('deleting your account takes everything of yours and nothing of anyone else', async () => {
  const r = await attempt(P.ana, 'select delete_my_account() as d');
  assert.equal(r.rows[0].d.account, true);
  const left = await db.root(`select
    (select count(*) from auth.users where id = '${P.ana}')::int as account, (select count(*) from games where owner = '${P.ana}')::int as games,
    (select count(*) from plans where owner = '${P.ana}')::int as plans, (select count(*) from homework where client = '${P.ana}')::int as homework,
    (select count(*) from coach_notes where client = '${P.ana}')::int as notes, (select count(*) from reports where note = 'From Ana')::int as reports,
    (select count(*) from live_sessions where client = '${P.ana}')::int as sessions, (select count(*) from live_lines)::int as lines,
    (select count(*) from coach_clients where client = '${P.ana}')::int as ties, (select count(*) from save_failures)::int as fails,
    (select count(*) from games)::int as other_games, (select count(*) from plans)::int as other_plans, (select count(*) from auth.users)::int as other_accounts`);
  assert.deepEqual(left.rows[0], { account: 0, games: 0, plans: 0, homework: 0, notes: 0, reports: 0, sessions: 0, lines: 0, ties: 0, fails: 0, other_games: 3, other_plans: 2, other_accounts: 7 });
  assert.ok((await attempt(VISITOR, 'select delete_my_account()')).refused);
});
