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

const TABLES = ['account_setup', 'accounts', 'admin_audit', 'ai_passes', 'app_admins', 'app_steps', 'call_requests', 'card_library', 'coach_clients', 'coach_notes', 'coaches', 'content_packs', 'content_packs_shelf', 'email_list',
  'file_invites', 'first_numbers', 'funnel_events', 'games', 'homework', 'link_opens', 'live_invites', 'live_lines', 'live_sessions', 'plan_links', 'plan_members', 'plan_starts', 'plans',
  'player_entitlements', 'question_edits', 'reg_features',
  'reg_fields', 'reg_flow_steps', 'reg_links', 'reg_modules', 'reports', 'save_failures', 'sent_tips', 'site_settings', 'space_members', 'spaces', 'tip_queue', 'tip_waiting',
  'together_fields', 'together_invites', 'together_members', 'together_plans'];

test('the list of tables here is the list in the database (a new table needs its doors tried)', async () => {
  const { rows: found } = await db.root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`);
  assert.deepEqual(found.map(r => r.relname), TABLES);
  const { rows: open } = await db.root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(open, [], 'a table without row security');
});

test('a visitor reads the card library, the changes to the questions and the tips that were sent, and nothing else', async () => {
  for (const t of TABLES) {
    const r = await attempt(VISITOR, `select * from ${t}`);
    if (t === 'card_library') assert.equal(rows(r), 1);
    else if (t === 'question_edits') assert.equal(rows(r), 0, 'the questions are public; no change is in the scene');
    else if (t === 'sent_tips') assert.equal(rows(r), 0, 'sent tips are public; none is in the scene');
    else if (t === 'site_settings') assert.deepEqual(r.rows.map(x => x.key), ['founding_spots_left'], 'a visitor reads the founding spots left and no other key');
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
  for (const t of TABLES.filter(x => !['reports', 'app_steps', 'first_numbers', 'link_opens', 'funnel_events', 'call_requests'].includes(x)))
    assert.ok((await attempt(VISITOR, `insert into ${t} default values`)).refused, `a visitor added to ${t}`);
});

test('nobody but the owner of the database can empty a table (truncate ignores row security)', async () => {
  for (const who of [VISITOR, P.out, P.cal])
    for (const t of TABLES) assert.ok((await attempt(who, `truncate ${t} cascade`)).refused, `${who ?? 'a visitor'} emptied ${t}`);
});

test('nobody changes or removes a row in the tables a visitor can add to', async () => {
  for (const who of [VISITOR, P.out, P.cal])
    for (const t of ['reports', 'app_steps', 'first_numbers', 'link_opens', 'save_failures', 'admin_audit', 'app_admins', 'funnel_events', 'call_requests', 'email_list']) {
      assert.ok(keptOut(await attempt(who, `delete from ${t}`)), `${who ?? 'a visitor'} deleted from ${t}`);
      assert.ok(keptOut(await attempt(who, `update ${t} set ${t === 'app_admins' ? 'email' : 'id'} = ${t === 'app_admins' ? 'email' : 'id'}`)), `${who ?? 'a visitor'} updated ${t}`);
    }
});

test('a visitor can call four functions: the check of an invite link, the name on a file link, the read of a share link, and the counts of the tools page', async () => {
  const { rows: fns } = await db.root(`select p.oid::regprocedure::text as sig, has_function_privilege('anon', p.oid, 'execute') as anon,
    has_function_privilege('authenticated', p.oid, 'execute') as signed, p.prosecdef as definer, coalesce(p.proconfig::text, '') as config
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' order by 1`);
  assert.deepEqual(fns.filter(f => f.anon).map(f => f.sig), ['live_invite_check(text)', 'peek_invite(text)', 'plan_link_read(text)', 'tool_counts(integer)']);
  // A function that runs with the owner's rights pins where it looks names up.
  for (const f of fns.filter(x => x.definer)) assert.match(f.config, /search_path=public, pg_temp/, `${f.sig} does not pin its search path`);
  // Trigger and helper functions are called by nobody.
  const closed = ['spaces_sweep', 'funnel_events_guard', 'call_requests_guard', 'audit_row', 'first_numbers_guard', 'link_opens_guard', 'reports_guard', 'reg_touch', 'share_code_of', 'games_keep_owner', 'games_guard', 'app_steps_guard', 'save_failures_guard',
    'shelve_pack', 'unshelve_pack', 'plan_starts_guard', 'plan_members_guard', 'plans_keep_owner', 'plan_links_touch', 'question_edits_stamp', 'file_invite_status'];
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

test('"Export all data": the admin gets one file with every table that holds what a person saved', async () => {
  const file = (await attempt(P.admin, 'select admin_backup() as b')).rows[0].b;
  for (const k of ['accounts', 'games', 'plans', 'plan_members', 'plan_starts', 'homework', 'coach_clients', 'coach_notes', 'account_setup', 'reports', 'entitlements', 'audit'])
    assert.ok(Array.isArray(file[k]), `the file has ${k}`);
  assert.equal(file.plans.length, (await db.root('select count(*)::int as n from plans')).rows[0].n, 'every plan');
  assert.equal(file.games.length, (await db.root('select count(*)::int as n from games')).rows[0].n, 'every game');
  assert.equal(JSON.stringify(file).includes('"k":'), false, 'no key of an add-on is in the file');
  const { readFileSync } = await import('node:fs');
  const undo = readFileSync(new URL('../supabase/undo/20261219110000_export_all_data.sql', import.meta.url), 'utf8');
  const mig = readFileSync(new URL('../supabase/migrations/20261219110000_export_all_data.sql', import.meta.url), 'utf8');
  assert.equal((await db.root(undo)).refused, undefined, 'the undo runs');
  assert.equal((await db.as(P.admin, 'select admin_backup() as b')).rows[0].b.plans, undefined, 'after the undo the file is the old one');
  assert.equal((await db.root(mig)).refused, undefined, 'and the migration runs again');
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

test('a plan: its owner reads and writes it; a coach and the admin read it only when it is shared; nobody else', async () => {
  assert.equal(rows(await attempt(P.ana, 'select * from plans')), 1);
  assert.equal(rows(await attempt(P.out, 'select * from plans')), 0);
  assert.equal(rows(await attempt(P.dee, 'select * from plans')), 1);
  const seen = await attempt(P.cal, 'select owner from plans');
  assert.deepEqual(seen.rows.map(r => r.owner), [P.ana], 'Cal sees Ana (shared), not Ben (not shared), not Dee (another coach)');
  assert.equal(rows(await attempt(P.eve, 'select * from plans')), 1);
  assert.equal(rows(await attempt(P.admin, 'select * from plans')), 2, 'the admin reads the plans that are shared, not Ben\'s');
  // a coach reads a shared plan and, since 2026-12-13, changes it in a session (tried further down); never removes it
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

test('a shelved add-on is served to nobody, and only the owner of the database shelves one or brings it back', async () => {
  await attempt(P.admin, 'select 1');
  for (const who of [VISITOR, P.out, P.ana, P.cal, P.admin]) {
    assert.ok((await db.as(who, 'select * from content_packs_shelf')).refused, 'the shelf is closed');
    assert.ok((await db.as(who, `select shelve_pack('extra')`)).refused, 'the app cannot shelve');
    assert.ok((await db.as(who, `select unshelve_pack('extra')`)).refused, 'the app cannot bring one back');
  }
  await db.root(`select shelve_pack('extra', 'a test')`);
  assert.equal(rows(await db.as(P.ana, 'select * from content_packs')), 0, 'the holder no longer gets it');
  assert.equal(rows(await db.as(P.admin, 'select * from content_packs')), 0, 'nor does the admin');
  assert.equal((await db.root('select payload from content_packs_shelf')).rows.length, 1, 'the row and its key are kept');
  await db.root(`select unshelve_pack('extra')`);
  assert.equal(rows(await db.as(P.admin, 'select * from content_packs')), 1);
  const { readFileSync } = await import('node:fs');
  const undo = readFileSync(new URL('../supabase/undo/20261219100000_packs_shelf.sql', import.meta.url), 'utf8');
  await db.root(`select shelve_pack('extra', 'a test')`);
  assert.equal((await db.root(undo)).refused, undefined, 'the undo runs');
  assert.equal(rows(await db.as(P.admin, 'select * from content_packs')), 1, 'the undo brings a shelved add-on back');
  const mig = readFileSync(new URL('../supabase/migrations/20261219100000_packs_shelf.sql', import.meta.url), 'utf8');
  assert.equal((await db.root(mig)).refused, undefined, 'and the migration runs again after it');
});

// ---- The seven additions of 2026-12-13 (supabase/migrations/202612131*.sql). Each has its undo in supabase/undo. ----

test('private by default: a new plan is not shared, and a plan that is not shared is read by its owner alone', async () => {
  // A new row takes the default: not shared.
  assert.equal(changed(await attempt(P.out, `insert into plans (data) values ('{"a": {"age": 20}}')`)), 1);
  assert.equal((await db.root(`select share_with_coach as s from plans where owner = '${P.out}'`)).rows[0].s, false);
  // People sharing before the change stay shared: the scene's rows are as they were.
  assert.equal((await db.root('select count(*)::int as n from plans where share_with_coach')).rows[0].n, 2);
  // Ben does not share: his coach and the admin read nothing of his. He reads and saves as before.
  for (const who of [P.cal, P.admin]) assert.equal(rows(await attempt(who, `select * from plans where owner = '${P.ben}'`)), 0);
  assert.equal(rows(await attempt(P.ben, 'select * from plans')), 1);
  assert.equal(changed(await attempt(P.ben, `insert into plans (owner, data) values ('${P.ben}', '{"a": {"age": 41}}')
    on conflict (owner) do update set data = excluded.data`)), 1, 'the save the app makes (an upsert) still works');
  assert.equal(changed(await attempt(P.ben, `update plans set share_with_coach = true where owner = '${P.ben}'`)), 1, 'the owner turns coach on');
  assert.equal(rows(await db.as(P.cal, `select * from plans where owner = '${P.ben}'`)), 1);
});

test('progress without numbers: the admin sees everyone, a coach their own clients, and no answer is in it', async () => {
  const all = await attempt(P.admin, 'select * from plan_progress() order by email');
  assert.deepEqual(all.rows.map(r => [r.email, r.shared, r.answered]), [['ana@example.com', true, 1], ['ben@example.com', false, 1], ['dee@example.com', true, 1]]);
  assert.deepEqual(Object.keys(all.rows[0]).sort(), ['answered', 'email', 'owner', 'revealed', 'shared', 'signed_up', 'stopped_at', 'updated_at']);
  assert.equal(rows(await attempt(P.cal, 'select * from plan_progress()')), 2, 'Cal: Ana and Ben');
  for (const who of [P.out, P.ana]) assert.equal(rows(await attempt(who, 'select * from plan_progress()')), 0);
  assert.ok((await attempt(VISITOR, 'select * from plan_progress()')).refused);
  // Totals of what brought people here and how money feels: the admin only.
  await db.root(`update plans set data = '{"a": {"why": ["debt", "save"], "feel": 2}}' where owner = '${P.ben}'`);
  const t = (await db.as(P.admin, 'select admin_wants_totals() as t')).rows[0].t;
  assert.deepEqual(t, { people: 3, why: { debt: 1, save: 1 }, feel: { 2: 1 } });
  for (const who of [P.out, P.ana, P.cal]) assert.match((await attempt(who, 'select admin_wants_totals()')).refused ?? '', /admin only/);
});

test('a file the coach starts: only a coach starts one, and only the person with that confirmed email claims it', async () => {
  const start = `insert into plan_starts (email, data) values ('new@example.com', '{"a": {"age": 33}}')`;
  for (const who of [VISITOR, P.out, P.ana]) assert.ok((await attempt(who, start)).refused, 'not a coach');
  assert.equal(changed(await attempt(P.cal, start)), 1);
  assert.ok((await db.as(P.cal, `insert into plan_starts (email, coach) values ('x@example.com', '${P.eve}')`)).refused, 'in another coach\'s name');
  assert.ok((await db.as(P.cal, `insert into plan_starts (email, claimed_by) values ('x@example.com', '${P.cal}')`)).refused, 'already claimed');
  assert.ok((await db.as(P.cal, `insert into plan_starts (email) values ('New@Example.com')`)).refused, 'the email is kept in small letters');
  // Its coach reads and fills it; another coach, a client and an outsider do not.
  assert.equal(rows(await db.as(P.cal, 'select * from plan_starts')), 1);
  for (const who of [P.eve, P.ana, P.out]) {
    assert.equal(rows(await db.as(who, 'select * from plan_starts')), 0);
    assert.ok(keptOut(await db.as(who, `update plan_starts set data = '{}'`)));
    assert.ok(keptOut(await db.as(who, 'delete from plan_starts')));
  }
  assert.equal(changed(await db.as(P.cal, `update plan_starts set data = '{"a": {"age": 34}}'`)), 1);
  assert.ok((await db.as(P.cal, `update plan_starts set claimed_by = '${P.cal}'`)).refused, 'a coach cannot claim a file');
  // Someone else claims nothing. An account with that email, not confirmed, claims nothing.
  assert.deepEqual((await db.as(P.out, 'select claim_starts() as c')).rows[0].c, []);
  await db.root(`insert into auth.users (id, email, email_confirmed_at) values ('${id('c')}', 'new@example.com', null)`);
  assert.deepEqual((await db.as(id('c'), 'select claim_starts() as c')).rows[0].c, []);
  // Confirmed: the file is theirs, once, and they are tied to the coach who started it.
  await db.root(`update auth.users set email_confirmed_at = now() where id = '${id('c')}'`);
  assert.deepEqual((await db.as(id('c'), 'select claim_starts() as c')).rows[0].c, [{ a: { age: 34 } }]);
  assert.deepEqual((await db.as(id('c'), 'select claim_starts() as c')).rows[0].c, []);
  assert.equal((await db.root(`select count(*)::int as n from coach_clients where coach = '${P.cal}' and client = '${id('c')}'`)).rows[0].n, 1);
  assert.ok(keptOut(await db.as(P.cal, `update plan_starts set data = '{}'`)), 'a claimed file is no longer the coach\'s to change');
  assert.ok((await db.as(VISITOR, 'select claim_starts()')).refused);
});

test('pick your coach: a coach lists themselves by a name, a player picks a listed coach for themselves only, and can leave', async () => {
  // Nobody is on the list at the start, and a visitor cannot call any of the four functions.
  for (const q of ['select coach_directory()', `select pick_coach('${P.eve}')`, `select leave_coach('${P.eve}')`, `select coach_listing(true, 'x')`])
    assert.ok((await attempt(VISITOR, q)).refused, `a visitor ran: ${q}`);
  assert.deepEqual((await db.as(P.out, 'select coach_directory() as d')).rows[0].d, []);
  // Only a coach lists themselves, with a name, and only their own row changes.
  assert.ok((await db.as(P.out, `select coach_listing(true, 'Not a coach')`)).refused);
  assert.ok((await db.as(P.eve, `select coach_listing(true, '  ')`)).refused, 'a listing needs a name');
  assert.ok(!(await db.as(P.eve, `select coach_listing(true, 'Coach Eve')`)).refused);
  assert.deepEqual((await db.root('select user_id::text as u, listed, display from coaches order by listed desc, 1')).rows.filter(r => r.listed), [{ u: P.eve, listed: true, display: 'Coach Eve' }]);
  // A player sees the name, not the email, and that the coach is not theirs yet.
  const d1 = (await db.as(P.out, 'select coach_directory() as d')).rows[0].d;
  assert.deepEqual(d1, [{ coach: P.eve, name: 'Coach Eve', mine: false }]);
  assert.ok(!JSON.stringify(d1).includes('@'));
  // A coach who is not on the list cannot be picked. Nobody picks themselves.
  assert.ok((await db.as(P.out, `select pick_coach('${P.cal}')`)).refused, 'Cal is not on the list');
  assert.ok((await db.as(P.eve, `select pick_coach('${P.eve}')`)).refused);
  // The pick ties the player to that coach, one time, and nobody else.
  assert.ok(!(await db.as(P.out, `select pick_coach('${P.eve}')`)).refused);
  assert.ok(!(await db.as(P.out, `select pick_coach('${P.eve}')`)).refused, 'a second pick changes nothing');
  assert.equal((await db.root(`select count(*)::int as n from coach_clients where coach = '${P.eve}' and client = '${P.out}'`)).rows[0].n, 1);
  assert.equal((await db.root(`select count(*)::int as n from coach_clients where client = '${P.ana}' and coach = '${P.eve}'`)).rows[0].n, 0);
  assert.equal((await db.as(P.out, 'select coach_directory() as d')).rows[0].d[0].mine, true);
  // Ana still sees her own coach Cal in her list, by no name (Cal gave none), and Eve from the list.
  const dAna = (await db.as(P.ana, 'select coach_directory() as d')).rows[0].d;
  assert.deepEqual(dAna.map(x => [x.coach, x.mine]).sort(), [[P.cal, true], [P.eve, false]].sort());
  // Leaving removes the player's own tie and no other.
  assert.ok(!(await db.as(P.out, `select leave_coach('${P.eve}')`)).refused);
  assert.equal((await db.root(`select count(*)::int as n from coach_clients where client = '${P.out}'`)).rows[0].n, 0);
  assert.equal((await db.root(`select count(*)::int as n from coach_clients where coach = '${P.eve}' and client = '${P.dee}'`)).rows[0].n, 1, 'Dee stays with Eve');
  // The coach turns the listing off: the list is empty again for someone with no coach.
  assert.ok(!(await db.as(P.eve, 'select coach_listing(false)')).refused);
  assert.deepEqual((await db.as(P.out, 'select coach_directory() as d')).rows[0].d, []);
});

test('people on one plan: the owner adds them by email, each says yes, and then reads and changes the same plan', async () => {
  const add = `insert into plan_members (plan, email, name) values ('${P.dee}', 'out@example.com', 'Sam')`;
  for (const who of [VISITOR, P.out, P.cal, P.admin]) assert.ok((await attempt(who, add)).refused, 'only the owner adds people');
  assert.equal(changed(await attempt(P.dee, add)), 1);
  assert.equal(changed(await db.as(P.dee, `insert into plan_members (plan, email) values ('${P.dee}', 'ben@example.com')`)), 1, 'a third person');
  assert.ok((await db.as(P.dee, `insert into plan_members (plan, email, member) values ('${P.dee}', 'x@example.com', '${P.ana}')`)).refused, 'nobody is put on a plan without saying yes');
  // Being added does nothing until the person says yes.
  assert.equal(rows(await db.as(P.out, 'select * from plans')), 0);
  assert.deepEqual((await db.as(P.out, 'select my_plan() as m')).rows[0].m, { on: null, asked: [{ plan: P.dee, by: 'dee@example.com' }] });
  assert.equal((await db.as(P.ana, `select join_plan('${P.dee}') as j`)).rows[0].j, false, 'Ana was not asked');
  assert.equal((await db.as(P.out, `select join_plan('${P.dee}') as j`)).rows[0].j, true);
  assert.equal((await db.as(P.out, 'select my_plan() as m')).rows[0].m.on, P.dee);
  // On the plan: reads it and changes it; cannot take it, remove it, or turn the coach on or off.
  assert.deepEqual((await db.as(P.out, 'select owner from plans')).rows.map(r => r.owner), [P.dee]);
  assert.equal(changed(await db.as(P.out, `update plans set data = '{"a": {"age": 51}}' where owner = '${P.dee}'`)), 1);
  assert.ok((await db.as(P.out, `update plans set owner = '${P.out}' where owner = '${P.dee}'`)).refused, 'a plan keeps its owner');
  assert.ok((await db.as(P.out, `update plans set share_with_coach = false where owner = '${P.dee}'`)).refused, 'only the owner turns sharing off');
  assert.ok(keptOut(await db.as(P.out, `delete from plans where owner = '${P.dee}'`)));
  // Ben was added and has not said yes: nothing. Ana was never added: nothing.
  for (const who of [P.ben, P.ana]) assert.ok(keptOut(await db.as(who, `update plans set data = '{}' where owner = '${P.dee}'`)));
  // A plan that is not shared with the coach is still open to its people, and to nobody else.
  await db.root(`update plans set share_with_coach = false where owner = '${P.dee}'`);
  assert.equal(rows(await db.as(P.out, 'select * from plans')), 1);
  for (const who of [P.eve, P.admin]) assert.equal(rows(await db.as(who, `select * from plans where owner = '${P.dee}'`)), 0);
  // Each person sees their own line of the list; the owner sees all of it. A person can leave; the owner can remove.
  assert.equal(rows(await db.as(P.out, 'select * from plan_members')), 1);
  assert.equal(rows(await db.as(P.dee, 'select * from plan_members')), 2);
  assert.equal(rows(await db.as(P.cal, 'select * from plan_members')), 0);
  assert.equal(changed(await db.as(P.out, 'delete from plan_members')), 1);
  assert.equal(rows(await db.as(P.out, 'select * from plans')), 0, 'after leaving, the plan is closed again');
  await db.root(`insert into plan_members (plan, email) select '${P.dee}', 'p' || n || '@example.com' from generate_series(1, 7) n`);
  assert.match((await db.as(P.dee, `insert into plan_members (plan, email) values ('${P.dee}', 'one-more@example.com')`)).refused, /too many people/);
});

test('in a session: a coach changes a plan that is shared with them, and nothing else about it', async () => {
  assert.equal(changed(await attempt(P.cal, `update plans set data = '{"a": {"age": 31}}' where owner = '${P.ana}'`)), 1);
  assert.ok(keptOut(await attempt(P.cal, `update plans set data = '{}' where owner = '${P.ben}'`)), 'Ben does not share');
  assert.ok(keptOut(await attempt(P.cal, `update plans set data = '{}' where owner = '${P.dee}'`)), 'Dee is another coach\'s client');
  assert.ok(keptOut(await attempt(P.out, `update plans set data = '{}' where owner = '${P.ana}'`)));
  assert.ok((await attempt(P.cal, `update plans set owner = '${P.cal}' where owner = '${P.ana}'`)).refused, 'a coach took a plan');
  assert.ok((await attempt(P.cal, `update plans set share_with_coach = false where owner = '${P.ana}'`)).refused, 'a coach un-shared a plan');
  assert.ok(keptOut(await attempt(P.cal, `delete from plans where owner = '${P.ana}'`)));
  assert.ok((await attempt(P.cal, `insert into plans (owner, data) values ('${P.out}', '{}')`)).refused, 'a coach made a plan for someone');
  assert.equal(changed(await attempt(P.admin, `update plans set data = '{"a": {"age": 31}}' where owner = '${P.ana}'`)), 1, 'the admin, on a shared plan');
  assert.ok(keptOut(await attempt(P.admin, `update plans set data = '{}' where owner = '${P.ben}'`)), 'the admin, on a plan that is not shared');
  // The owner still saves, and still turns sharing off; then the coach is out again.
  assert.equal(changed(await attempt(P.ana, `update plans set share_with_coach = false, data = '{"a": {"age": 32}}'`)), 1);
  assert.ok(keptOut(await db.as(P.cal, `update plans set data = '{}' where owner = '${P.ana}'`)));
});

test('the share link: whoever has it reads the copy the owner made, and only while it is on', async () => {
  const token = 'tok_ana_0123456789abcdefgh';
  assert.equal(changed(await attempt(P.ana, `insert into plan_links (token, view) values ('${token}', '{"road": ["Little e"]}')`)), 1);
  assert.ok((await db.as(P.out, `insert into plan_links (owner, token) values ('${P.ana}', 'tok_out_0123456789abcdefgh')`)).refused, 'a link in someone else\'s name');
  assert.ok((await db.as(P.out, `insert into plan_links (token) values ('short')`)).refused, 'a link that could be guessed');
  // The table is its owner's alone: not the coach's, not the admin's. A visitor does not read the table at all.
  assert.equal(rows(await db.as(P.ana, 'select * from plan_links')), 1);
  for (const who of [P.out, P.cal, P.admin]) {
    assert.equal(rows(await db.as(who, 'select * from plan_links')), 0);
    assert.ok(keptOut(await db.as(who, `update plan_links set off = true`)));
    assert.ok(keptOut(await db.as(who, 'delete from plan_links')));
  }
  assert.ok((await db.as(VISITOR, 'select * from plan_links')).refused);
  // The link gives the copy and when it was last made, nothing of the plan. A guess gives nothing.
  const got = (await db.as(VISITOR, `select plan_link_read('${token}') as v`)).rows[0].v;
  assert.deepEqual(Object.keys(got).sort(), ['updated_at', 'view']);
  assert.deepEqual(got.view, { road: ['Little e'] });
  assert.equal((await db.as(VISITOR, `select plan_link_read('tok_guess_0123456789abcdef') as v`)).rows[0].v, null);
  // Off: it stops at once. On again: it works again.
  assert.equal(changed(await db.as(P.ana, 'update plan_links set off = true')), 1);
  assert.equal((await db.as(VISITOR, `select plan_link_read('${token}') as v`)).rows[0].v, null);
  assert.equal(changed(await db.as(P.ana, 'update plan_links set off = false')), 1);
  assert.ok((await db.as(P.out, `select plan_link_read('${token}') as v`)).rows[0].v.view);
  assert.ok((await db.as(P.ana, `update plan_links set view = jsonb_build_object('x', repeat('x', 210000))`)).refused, 'a copy over the size limit');
});

test('the question editor: anyone reads the changes, only the admin makes or undoes one, and nothing is removed', async () => {
  const edit = `insert into question_edits (question, change) values ('age', '{"ask": "How old are you today?"}')`;
  for (const who of [VISITOR, P.out, P.ana, P.cal, P.soon]) assert.ok((await attempt(who, edit)).refused, 'not the admin');
  assert.equal(changed(await attempt(P.admin, edit)), 1);
  const row = (await db.as(VISITOR, 'select * from question_edits')).rows[0];
  assert.equal(row.by, P.admin, 'the author is the one who is signed in');
  assert.deepEqual(row.change, { ask: 'How old are you today?' });
  assert.ok((await db.as(P.admin, `insert into question_edits (question, change, by) values ('age', '{}', '${P.cal}')`)).refused, 'in another name');
  assert.ok((await db.as(P.admin, `insert into question_edits (question, change) values ('Not An Id', '{}')`)).refused);
  assert.ok((await db.as(P.admin, `insert into question_edits (question, change) values ('age', '[1]')`)).refused, 'a change is a set of fields');
  // Undo marks the row; the wording of a past change and its author cannot be rewritten, and no row is removed.
  for (const who of [VISITOR, P.out, P.cal]) assert.ok(keptOut(await db.as(who, 'update question_edits set undone_at = now()')));
  assert.equal(changed(await db.as(P.admin, 'update question_edits set undone_at = now()')), 1);
  assert.ok((await db.as(P.admin, `update question_edits set change = '{"ask": "Rewritten"}'`)).refused);
  for (const who of [VISITOR, P.out, P.admin]) assert.ok(keptOut(await db.as(who, 'delete from question_edits')));
  assert.equal(rows(await db.as(P.out, 'select * from question_edits')), 1);
});

test('each of the seven additions has an undo that runs, and puts the rules back', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../supabase/', import.meta.url);
  const added = readdirSync(new URL('migrations/', dir)).filter(f => f > '20261213' && f < '20261214').sort();
  assert.equal(added.length, 7);
  const one = await scratch();
  try {
    // The file links of 2026-12-20 lean on plan_starts, so their undo runs first.
    const later = '20261220100000_file_invites.sql';
    await one.root(readFileSync(new URL(`undo/${later}`, dir), 'utf8'));
    for (const f of [...added].reverse()) {
      const r = await one.root(readFileSync(new URL(`undo/${f}`, dir), 'utf8'));
      assert.equal(r.refused, undefined, `the undo of ${f}`);
    }
    const { rows: left } = await one.root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname in ('plan_links', 'plan_members', 'plan_starts', 'question_edits')`);
    assert.deepEqual(left, []);
    const { rows: rules } = await one.root(`select policyname from pg_policies where tablename = 'plans' order by 1`);
    assert.deepEqual(rules.map(r => r.policyname), ['admin reads all plans', 'coach reads shared plans', 'players own their plan']);
    assert.equal((await one.root(`select column_default as d from information_schema.columns where table_name = 'plans' and column_name = 'share_with_coach'`)).rows[0].d, 'true');
    // And each runs again after its undo.
    for (const f of [...added, later]) assert.equal((await one.root(readFileSync(new URL(`migrations/${f}`, dir), 'utf8'))).refused, undefined, f);
  } finally {
    await one.close();
  }
});

test('plans change live on a call (2026-12-15): the file only adds plans to the realtime list, and changes no rule', async () => {
  const { readFileSync } = await import('node:fs');
  const file = n => readFileSync(new URL(`../supabase/${n}/20261215000000_plans_realtime.sql`, import.meta.url), 'utf8');
  const one = await scratch();
  try {
    const before = (await one.root(`select policyname from pg_policies where tablename = 'plans' order by 1`)).rows;
    for (const n of ['migrations', 'migrations', 'undo']) assert.equal((await one.root(file(n))).refused, undefined, n);
    assert.deepEqual((await one.root(`select policyname from pg_policies where tablename = 'plans' order by 1`)).rows, before);
  } finally {
    await one.close();
  }
});

// ---- The public site (supabase/migrations/20261219120000_public_site.sql) ----
const SITE = `
insert into accounts (owner, data) values ('${P.ana}', '{"name": "Ana"}'), ('${P.ben}', '{"name": "Ben"}');
insert into spaces (id, packed) values ('space-of-ana-0001', 'ana-plan'), ('space-ana-and-cal', 'shared-plan'), ('space-of-ben-0001', 'ben-plan');
insert into space_members (space_id, member) values ('space-of-ana-0001', '${P.ana}'), ('space-ana-and-cal', '${P.ana}'), ('space-ana-and-cal', '${P.cal}'), ('space-of-ben-0001', '${P.ben}');
insert into site_settings (key, value) values ('private_note', '"x"');
insert into email_list (email, item, result) values ('ana@example.com', 'personality', 'water');
`;
const site = async (who, sql) => { await db.root(`truncate auth.users, app_admins, content_packs, admin_audit, card_library, first_numbers, link_opens, app_steps, reg_modules, save_failures, coach_notes, spaces, funnel_events, call_requests, email_list restart identity cascade; delete from site_settings where key <> 'founding_spots_left'; ${SCENE} ${SITE}`); return db.as(who, sql); };

test('the site account: yours alone; a plan opens for its members (a partner or a coach who joined) and nobody else', async () => {
  assert.equal(rows(await site(P.ana, 'select * from accounts')), 1);
  assert.equal(rows(await site(P.ben, 'select * from accounts')), 1);
  assert.equal(rows(await site(P.out, 'select * from accounts')), 0);
  assert.equal(rows(await site(P.admin, 'select * from accounts')), 0, 'the admin does not read accounts through the site');
  assert.ok(keptOut(await site(P.ben, `update accounts set data = '{}' where owner = '${P.ana}'`)));
  assert.ok((await site(P.out, `insert into accounts (owner, data) values ('${P.ana}', '{}')`)).refused, 'an account in someone else\'s name');
  assert.equal(rows(await site(P.ana, 'select * from spaces')), 2);
  assert.equal(rows(await site(P.cal, 'select * from spaces')), 1, 'the coach reads the plan shared with him, and only that one');
  assert.equal((await site(P.cal, 'select packed from spaces')).rows[0].packed, 'shared-plan');
  assert.equal(rows(await site(P.eve, 'select * from spaces')), 0, 'another coach reads nothing');
  assert.equal(rows(await site(P.out, 'select * from spaces')), 0);
  assert.equal(changed(await site(P.cal, `update spaces set packed = 'by-coach' where id = 'space-ana-and-cal'`)), 1, 'a member writes');
  assert.ok(keptOut(await site(P.cal, `update spaces set packed = 'x' where id = 'space-of-ana-0001'`)), 'a coach does not write a plan that was not shared');
  assert.ok(keptOut(await site(P.out, `update spaces set packed = 'x'`)));
  assert.ok(keptOut(await site(P.out, 'delete from spaces')), 'nobody deletes a plan through the API');
  assert.ok((await site(P.out, `insert into space_members (space_id, member) values ('space-of-ana-0001', '${P.ben}')`)).refused, 'nobody adds someone else to a plan');
  assert.equal(rows(await site(P.cal, 'select * from space_members')), 1, 'a member sees their own memberships only');
  assert.ok((await site(VISITOR, 'select is_space_member(\'space-of-ana-0001\')')).refused);
});

test('the site account: leaving a plan, and deleting the account, take the plans nobody else is on', async () => {
  assert.equal(changed(await site(P.cal, `delete from space_members where space_id = 'space-ana-and-cal'`)), 1, 'a coach leaves');
  assert.equal((await db.root('select count(*)::int as n from spaces')).rows[0].n, 3, 'the plan stays for its other member');
  assert.ok(keptOut(await site(P.cal, `delete from space_members where member = '${P.ana}'`)), 'nobody removes another member');
  await site(P.ana, 'select delete_my_account()');
  const left = (await db.root(`select (select count(*) from accounts)::int as accounts, (select string_agg(id, ',' order by id) from spaces) as spaces, (select count(*) from space_members)::int as members`)).rows[0];
  assert.deepEqual(left, { accounts: 1, spaces: 'space-ana-and-cal,space-of-ben-0001', members: 2 }, 'her own plan is gone; the shared one stays for the coach; Ben is untouched');
});

test('the funnel: anyone adds a step, nobody adds one in another name or with a step that is not on the list, only the admin reads', async () => {
  const row = `'${id('a')}', 'tool_opened', 'rent'`;
  assert.equal(changed(await site(VISITOR, `insert into funnel_events (anonymous_id, step, item) values (${row})`)), 1);
  assert.equal(changed(await site(P.ana, `insert into funnel_events (anonymous_id, step, item, user_id, ref) values (${row}, '${P.ana}', 'moishehouse')`)), 1);
  assert.ok((await site(VISITOR, `insert into funnel_events (anonymous_id, step, item, user_id) values (${row}, '${P.ana}')`)).refused, 'a step in someone\'s name');
  assert.ok((await site(P.out, `insert into funnel_events (anonymous_id, step, item, user_id) values (${row}, '${P.ana}')`)).refused);
  assert.ok((await site(VISITOR, `insert into funnel_events (anonymous_id, step) values ('${id('a')}', 'made_up')`)).refused);
  assert.ok((await site(VISITOR, `insert into funnel_events (anonymous_id, step, item) values ('${id('a')}', 'tool_opened', 'My rent is $2,000')`)).refused, 'free text as the item');
  assert.ok((await site(VISITOR, `insert into funnel_events (anonymous_id, step, ref) values ('${id('a')}', 'tool_opened', 'Not A Ref!')`)).refused);
  await site(VISITOR, `insert into funnel_events (anonymous_id, step, created_at) values ('${id('a')}', 'tool_opened', '2020-01-01')`);
  assert.equal((await db.root(`select count(*)::int as n from funnel_events where created_at > now() - interval '1 minute'`)).rows[0].n, 1, 'the time is the database\'s');
  assert.equal(rows(await db.as(P.admin, 'select * from funnel_events')), 1);
  for (const who of [VISITOR, P.out, P.cal]) assert.ok(keptOut(await db.as(who, 'select * from funnel_events')), `${who ?? 'a visitor'} read the funnel`);
  // the admin's counts (20261219130000_admin_funnel.sql): steps, items and partner links, and no id of a device
  const f = (await db.as(P.admin, 'select admin_funnel(7) as f')).rows[0].f;
  assert.deepEqual(f.steps, [{ step: 'tool_opened', people: 1, events: 1 }]);
  assert.equal(f.items.length, 0); assert.equal(f.refs.length, 0); assert.doesNotMatch(JSON.stringify(f), /[0-9a-f]{8}-[0-9a-f]{4}-/);
  for (const who of [VISITOR, P.out, P.cal]) assert.ok((await db.as(who, 'select admin_funnel(7)')).refused, `${who ?? 'a visitor'} read the funnel's counts`);
  // the tools page's Most used (20261219140000_tool_counts.sql): anyone reads a tool's code and a count, and nothing else
  await db.root(`insert into funnel_events (anonymous_id, step, item, ref) values ('${id('b')}', 'tool_opened', 'fire', 'moishehouse'), ('${id('b')}', 'tool_opened', 'fire', null), ('${id('b')}', 'quiz_started', 'twins', null)`);
  await db.root(`insert into funnel_events (anonymous_id, step, item) values ('${id('b')}', 'tool_opened', 'efund')`); await db.root(`update funnel_events set created_at = now() - interval '45 days' where item = 'efund'`);
  for (const who of [VISITOR, P.out, P.admin]) {
    const got = await db.as(who, 'select * from tool_counts()');
    assert.deepEqual(got.rows, [{ item: 'fire', opens: 2 }, { item: 'twins', opens: 1 }], `${who ?? 'a visitor'}: tools opened and quizzes started in the last 30 days; no step without a tool, no tool opened 45 days ago`);
    assert.deepEqual(Object.keys(got.rows[0]), ['item', 'opens']); assert.doesNotMatch(JSON.stringify(got.rows), /[0-9a-f]{8}-[0-9a-f]{4}-|moishehouse/, 'no id of a device, no partner word');
  }
  assert.equal(rows(await db.as(VISITOR, 'select * from tool_counts(90)')), 3, 'a longer look, 90 days at most');
  assert.equal(rows(await db.as(VISITOR, 'select * from tool_counts(100000)')), 3); assert.equal(rows(await db.as(VISITOR, 'select * from tool_counts(null)')), 2);
  for (const who of [VISITOR, P.out]) assert.ok(keptOut(await db.as(who, 'select * from funnel_events')), 'the rows themselves stay closed');
  await db.root(`delete from funnel_events where anonymous_id = '${id('b')}'`);
  await db.root(`insert into funnel_events (anonymous_id, step) select '${id('a')}', 'tool_opened' from generate_series(1, 19999)`);
  assert.match((await db.as(VISITOR, `insert into funnel_events (anonymous_id, step) values ('${id('a')}', 'tool_opened')`)).refused, /too many rows/);
});

test('the site settings: a visitor reads the founding spots left, the admin sets it, nobody else changes anything', async () => {
  assert.deepEqual((await site(VISITOR, `select value from site_settings where key = 'founding_spots_left'`)).rows, [{ value: 10 }]);
  assert.equal(rows(await site(P.out, 'select * from site_settings')), 1, 'a signed-in person sees the public key only');
  assert.equal(rows(await site(P.admin, 'select * from site_settings')), 2);
  assert.equal(changed(await site(P.admin, `update site_settings set value = '7' where key = 'founding_spots_left'`)), 1);
  for (const who of [VISITOR, P.out, P.cal]) {
    assert.ok(keptOut(await site(who, `update site_settings set value = '0'`)), `${who ?? 'a visitor'} changed a setting`);
    assert.ok((await site(who, `insert into site_settings (key, value) values ('x', '1')`)).refused);
    assert.ok(keptOut(await site(who, 'delete from site_settings')));
  }
});

test('the email list and the call requests: nobody reads an address but the admin; anyone asks for a call', async () => {
  for (const who of [VISITOR, P.out, P.ana, P.cal]) {
    assert.ok(keptOut(await site(who, 'select * from email_list')), `${who ?? 'a visitor'} read the email list`);
    assert.ok((await site(who, `insert into email_list (email) values ('x@example.com')`)).refused, 'only the mail function adds an address');
  }
  assert.equal(rows(await site(P.admin, 'select * from email_list')), 1);
  assert.ok((await site(VISITOR, `insert into call_requests (anonymous_id, answers, user_id) values ('${id('a')}', '{}', '${P.ana}')`)).refused);
  assert.equal(changed(await site(VISITOR, `insert into call_requests (anonymous_id, answers) values ('${id('a')}', '{"worry": "debt"}')`)), 1);
  for (const who of [VISITOR, P.out, P.cal]) assert.ok(keptOut(await db.as(who, 'select * from call_requests')), `${who ?? 'a visitor'} read the call requests`);
  assert.equal(rows(await db.as(P.admin, 'select * from call_requests')), 1);
  const file = (await site(P.admin, 'select admin_backup_site() as b')).rows[0].b;
  for (const k of ['site_accounts', 'spaces', 'space_members', 'site_settings', 'email_list', 'call_requests']) assert.ok(Array.isArray(file[k]), `the site file has ${k}`);
  for (const who of [VISITOR, P.out, P.cal]) assert.ok((await site(who, 'select admin_backup_site()')).refused);
});

// SLAM-INVITE-1: a file made with a name, and the one-time link that hands it over.
test('a file link: the admin makes it, a visitor learns only the name, one signed-in person claims it once', async () => {
  const hash = t => `encode(sha256(convert_to('${t}', 'UTF8')), 'hex')`, TOK = 'tok-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const peek = async (who, t = TOK) => (await db.as(who, `select peek_invite('${t}') as c`)).rows[0].c;
  const claim = async (who, t = TOK) => (await db.as(who, `select claim_file('${t}') as c`)).rows?.[0].c;
  const file = async (name, data = '{"a": {"age": 41}}') => (await db.as(P.admin, `insert into plan_starts (name, data) values ('${name}', '${data}') returning id`)).rows[0].id;
  const link = (f, name, t, extra = '', vals = '') => `insert into file_invites (file_id, display_name, token_hash${extra}) values ('${f}', '${name}', ${hash(t)}${vals})`;
  await attempt(P.admin, 'select 1'); // a fresh scene
  // a file needs a name or an email
  assert.ok((await db.as(P.admin, `insert into plan_starts (data) values ('{}')`)).refused, 'a file with no name and no email');
  const f1 = await file('Sam');
  // only the admin makes a link, in their own name, unopened and unclaimed, for 14 days at most
  for (const who of [VISITOR, P.out, P.ana, P.cal]) assert.ok((await db.as(who, link(f1, 'Sam', 'x'))).refused, `${who ?? 'a visitor'} made a link`);
  assert.equal(changed(await db.as(P.admin, link(f1, 'Sam', TOK))), 1);
  assert.ok((await db.as(P.admin, link(f1, 'Sam', 'y', ', claimed_by', `, '${P.out}'`))).refused, 'a link made already claimed');
  assert.ok((await db.as(P.admin, link(f1, 'Sam', 'y', ', expires_at', `, now() + interval '90 days'`))).refused, 'a link good for longer than 14 days');
  assert.ok((await db.as(P.admin, link(f1, 'Sam', 'y', ', token_hash', `, 'tok-raw'`))).refused, 'a raw token where the hash goes');
  // the table: the admin only
  assert.equal(rows(await db.as(P.admin, 'select * from file_invites')), 1);
  for (const who of [VISITOR, P.out, P.ana, P.cal, P.eve]) {
    assert.ok(keptOut(await db.as(who, 'select * from file_invites')), `${who ?? 'a visitor'} read the links`);
    assert.ok(keptOut(await db.as(who, 'update file_invites set revoked_at = now()')), `${who ?? 'a visitor'} cancelled a link`);
    assert.ok(keptOut(await db.as(who, 'delete from file_invites')));
  }
  assert.ok((await db.as(P.admin, `update file_invites set claimed_by = '${P.admin}'`)).refused, 'the admin cannot mark a link claimed');
  assert.ok((await db.as(P.admin, `update file_invites set expires_at = now() + interval '1 year'`)).refused, 'nor make it last longer');
  const kept = (await db.root('select token_hash from file_invites')).rows[0].token_hash;
  assert.match(kept, /^[0-9a-f]{64}$/); assert.ok(!kept.includes('AAAA'), 'the raw token is not in the table');
  // a visitor: the name and the status, nothing else; the first look is noted
  assert.deepEqual(await peek(VISITOR, 'no-such-token'), { status: 'not_found' });
  assert.deepEqual(await peek(VISITOR, kept), { status: 'not_found' }, 'the hash from the table is not a working token');
  assert.equal((await db.root('select opened_at from file_invites')).rows[0].opened_at, null);
  assert.deepEqual(await peek(VISITOR), { display_name: 'Sam', status: 'ok' });
  const opened = (await db.root('select opened_at from file_invites')).rows[0].opened_at; assert.ok(opened);
  assert.deepEqual(await peek(P.out), { display_name: 'Sam', status: 'ok' });
  assert.equal(String((await db.root('select opened_at from file_invites')).rows[0].opened_at), String(opened), 'only the first look is stamped');
  // claiming: signed in only
  assert.ok((await db.as(VISITOR, `select claim_file('${TOK}')`)).refused, 'a visitor claimed a file');
  assert.deepEqual(await claim(P.out, 'no-such-token'), { status: 'not_found' });
  // a new person (no plan yet): the file is theirs, coach on, and what was filled in comes back
  assert.deepEqual(await claim(P.out), { status: 'ok', display_name: 'Sam', merged: false, data: { a: { age: 41 } } });
  assert.deepEqual((await db.root(`select share_with_coach as s, data from plans where owner = '${P.out}'`)).rows[0], { s: true, data: {} });
  const row = (await db.root('select claimed_by, claimed_email, claimed_at is not null as at from file_invites')).rows[0];
  assert.deepEqual(row, { claimed_by: P.out, claimed_email: 'out@example.com', at: true });
  assert.equal((await db.root(`select claimed_by from plan_starts where id = '${f1}'`)).rows[0].claimed_by, P.out, 'the coach-made file is archived: it left the waiting list');
  // claim twice: someone else gets "used"; the same person gets the same answer again (a claim cut off can finish)
  assert.deepEqual(await claim(P.ben), { status: 'used' });
  assert.deepEqual(await peek(VISITOR), { display_name: 'Sam', status: 'used' });
  assert.equal((await claim(P.out)).status, 'ok'); assert.deepEqual((await claim(P.out)).data, { a: { age: 41 } });
  assert.equal((await db.root(`select count(*)::int as n from plans where owner = '${P.ben}' and share_with_coach`)).rows[0].n, 0, 'a refused claim changed nothing');
  // expired
  const f2 = await file('Old'); await db.as(P.admin, link(f2, 'Old', 'tok-old'));
  await db.root(`update file_invites set expires_at = now() - interval '1 minute' where display_name = 'Old'`);
  assert.deepEqual(await peek(VISITOR, 'tok-old'), { display_name: 'Old', status: 'expired' }); assert.deepEqual(await claim(P.ben, 'tok-old'), { status: 'expired' });
  // revoked by the admin (New link, Cancel link)
  const f3 = await file('Gone'); await db.as(P.admin, link(f3, 'Gone', 'tok-gone'));
  assert.equal(changed(await db.as(P.admin, `update file_invites set revoked_at = now() where display_name = 'Gone'`)), 1);
  assert.deepEqual(await peek(VISITOR, 'tok-gone'), { display_name: 'Gone', status: 'revoked' }); assert.deepEqual(await claim(P.ben, 'tok-gone'), { status: 'revoked' });
  await db.as(P.admin, link(f3, 'Gone', 'tok-gone-2'));
  assert.deepEqual(await peek(VISITOR, 'tok-gone-2'), { display_name: 'Gone', status: 'ok' }, 'the new link works; the old one does not');
  // someone who already has a plan (Ben keeps coach off): their plan and their choice stay; the app merges what comes back
  assert.deepEqual(await claim(P.ben, 'tok-gone-2'), { status: 'ok', display_name: 'Gone', merged: true, data: { a: { age: 41 } } });
  assert.deepEqual((await db.root(`select share_with_coach as s, data from plans where owner = '${P.ben}'`)).rows[0], { s: false, data: { a: { age: 40 } } });
  // the old way, by email, still hands over a file started before
  assert.ok((await db.as(P.out, 'select * from file_invites')).rows.length === 0);
});

// SLAM-INVITE-2: the tips that were sent. Anyone reads them; only the mail function (the project's own key) adds one.
test('sent tips: anyone reads them, and nobody but the mail function adds, changes or removes one', async () => {
  await attempt(P.admin, 'select 1');
  await db.root(`insert into sent_tips (title, body, sent_on) values ('Older', 'One.', '2026-12-01'), ('Newer', 'Two.', '2026-12-15')`);
  for (const who of [VISITOR, P.out, P.cal, P.admin]) {
    const r = await db.as(who, 'select title, body, sent_on from sent_tips order by sent_on desc');
    assert.deepEqual(r.rows.map(x => x.title), ['Newer', 'Older'], `${who ?? 'a visitor'} reads the sent tips`);
    assert.ok((await db.as(who, `insert into sent_tips (title, body) values ('Mine', 'Words.')`)).refused, `${who ?? 'a visitor'} added a tip`);
    assert.ok(keptOut(await db.as(who, `update sent_tips set title = 'Changed'`)), `${who ?? 'a visitor'} changed a tip`);
    assert.ok(keptOut(await db.as(who, 'delete from sent_tips')), `${who ?? 'a visitor'} removed a tip`);
  }
  assert.equal((await db.root('select count(*)::int as n from sent_tips')).rows[0].n, 2);
  assert.ok((await db.root(`select 1`)).rows, 'the owner of the database (the function\'s key) is not held back by these rules');
  await db.root('delete from sent_tips');
});

// SLAM-INVITE-6: an account that is deleted gets no more tips.
test('deleting your account takes your address off the weekly tip (the waiting table and the tip list), and nobody else\'s', async () => {
  await attempt(P.admin, 'select 1');
  const mail = (await db.root(`select email from auth.users where id = '${P.ana}'`)).rows[0].email;
  await db.root(`delete from tip_waiting; delete from email_list;
    insert into tip_waiting (email, status) values ('${mail}', 'confirmed'), ('other@example.com', 'waiting');
    insert into email_list (email, item) values ('${mail}', 'weeklytip'), ('other@example.com', 'weeklytip')`);
  await db.as(P.ana, 'select delete_my_account()');
  const left = (await db.root(`select (select string_agg(email, ',') from tip_waiting) as waiting, (select string_agg(email, ',') from email_list where item = 'weeklytip') as tips,
    (select count(*) from auth.users where id = '${P.ana}')::int as account`)).rows[0];
  assert.deepEqual(left, { waiting: 'other@example.com', tips: 'other@example.com', account: 0 });
  await db.root('delete from tip_waiting; delete from email_list');
});

// SLAM-INVITE-5: the addresses waiting for the weekly tip. Only the mail function writes; only the admin reads.
test('the waiting tip list: nobody but the mail function adds, changes or removes an address, and only the admin reads it', async () => {
  await attempt(P.admin, 'select 1');
  await db.root(`insert into tip_waiting (email) values ('waiting@example.com')`);
  for (const who of [VISITOR, P.out, P.cal]) {
    assert.ok(keptOut(await db.as(who, 'select * from tip_waiting')), `${who ?? 'a visitor'} read the waiting list`);
    assert.ok((await db.as(who, `insert into tip_waiting (email) values ('mine@example.com')`)).refused, `${who ?? 'a visitor'} added an address`);
    assert.ok(keptOut(await db.as(who, `update tip_waiting set status = 'confirmed'`)), `${who ?? 'a visitor'} confirmed an address`);
    assert.ok(keptOut(await db.as(who, 'delete from tip_waiting')), `${who ?? 'a visitor'} removed an address`);
  }
  assert.deepEqual((await db.as(P.admin, 'select email, status from tip_waiting')).rows, [{ email: 'waiting@example.com', status: 'waiting' }]);
  assert.ok((await db.as(P.admin, `insert into tip_waiting (email) values ('admin@example.com')`)).refused, 'the admin reads and does not write');
  assert.ok(keptOut(await db.as(P.admin, `update tip_waiting set status = 'confirmed'`)));
  assert.ok((await db.root(`insert into tip_waiting (email) values ('waiting@example.com')`).catch(e => ({ refused: String(e) }))).refused, 'one row for an address');
  assert.ok((await db.root(`insert into tip_waiting (email, status) values ('b@example.com', 'sent')`).catch(e => ({ refused: String(e) }))).refused, 'a status is waiting, asked or confirmed');
  await db.root('delete from tip_waiting');
  // The mail function works as the project's own role, which holds only what a migration grants it by name.
  const may = async (t, what) => (await db.root(`select has_table_privilege('service_role', 'public.${t}', '${what}') as ok`)).rows[0].ok;
  for (const what of ['select', 'insert', 'update', 'delete']) assert.ok(await may('tip_waiting', what), `the mail function may ${what} tip_waiting`);
  for (const [t, what] of [['email_list', 'select'], ['email_list', 'insert'], ['email_list', 'update'], ['call_requests', 'select'], ['sent_tips', 'insert']]) assert.ok(await may(t, what), `the mail function may ${what} ${t}`);
  for (const [t, what] of [['email_list', 'delete'], ['sent_tips', 'update'], ['sent_tips', 'delete'], ['call_requests', 'insert'], ['plans', 'select'], ['tip_queue', 'select'], ['file_invites', 'select']]) assert.ok(!(await may(t, what)), `the mail function may not ${what} ${t}`);
});

// SLAM-INVITE-3: the queue of weekly tips. Only the admin reads, adds, changes or removes one; a sent tip keeps its link.
test('the tip queue: only the admin reads, adds, changes or removes a tip, and it starts with twelve', async () => {
  await attempt(P.admin, 'select 1');
  const { readFileSync, existsSync } = await import('node:fs');
  const first = (await db.root('select title, body, link from tip_queue order by position')).rows;
  if (first.length) { // the twelve first tips: plain words, and each points to a public page that exists
    assert.equal(first.length, 12);
    for (const t of first) {
      assert.ok(existsSync(new URL(`../${t.link}`, import.meta.url)), `${t.title}: ${t.link} is a page of the site`);
      assert.ok(!/[\u2014\u2013]/.test(t.title + t.body), `${t.title}: no long dashes`);
      const n = t.body.split(/(?<=[.?!])\s+/).length;
      assert.ok(n >= 2 && n <= 4, `${t.title}: ${n} sentences`);
    }
  }
  await db.root(`delete from tip_queue; insert into tip_queue (position, title, body, link) values (1, 'One', 'Words. More words.', 'fire-number.html'), (2, 'Two', 'Words. More words.', null)`);
  for (const who of [VISITOR, P.out, P.cal]) {
    const r = await db.as(who, 'select * from tip_queue');
    assert.ok(r.refused || r.rows.length === 0, `${who ?? 'a visitor'} read the queue`);
    assert.ok((await db.as(who, `insert into tip_queue (title, body) values ('Mine', 'Words.')`)).refused, `${who ?? 'a visitor'} added a tip`);
    assert.ok(keptOut(await db.as(who, `update tip_queue set title = 'Changed'`)), `${who ?? 'a visitor'} changed a tip`);
    assert.ok(keptOut(await db.as(who, 'delete from tip_queue')), `${who ?? 'a visitor'} removed a tip`);
  }
  assert.deepEqual((await db.as(P.admin, 'select title from tip_queue order by position')).rows.map(r => r.title), ['One', 'Two']);
  assert.equal(changed(await db.as(P.admin, `insert into tip_queue (position, title, body, link) values (3, 'Three', 'Words.', 'money-twins.html')`)), 1);
  assert.equal(changed(await db.as(P.admin, `update tip_queue set position = 0 where title = 'Three'`)), 1);
  assert.equal(changed(await db.as(P.admin, `delete from tip_queue where title = 'Two'`)), 1);
  assert.ok((await db.as(P.admin, `insert into tip_queue (title, body, link) values ('Bad', 'Words.', 'https://elsewhere.example/x')`)).refused, 'a link is a page of the site, never another address');
  assert.ok((await db.as(P.admin, `insert into tip_queue (title, body) values (E'Two\\nlines', 'Words.')`)).refused, 'a title is one line');
  await db.root(`insert into sent_tips (title, body, link) values ('Sent', 'Words.', 'fire-number.html')`);
  assert.deepEqual((await db.as(VISITOR, 'select link from sent_tips')).rows, [{ link: 'fire-number.html' }]);
  const undo = readFileSync(new URL('../supabase/undo/20261220140000_tip_queue.sql', import.meta.url), 'utf8'), again = readFileSync(new URL('../supabase/migrations/20261220140000_tip_queue.sql', import.meta.url), 'utf8');
  assert.equal((await db.root(undo)).refused, undefined, 'the undo runs');
  assert.equal((await db.root(again)).refused, undefined, 'and the migration runs again after it');
  await db.root('delete from sent_tips');
});
