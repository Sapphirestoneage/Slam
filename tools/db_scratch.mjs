// SPDX-License-Identifier: AGPL-3.0-only
// A scratch copy of the SLAM database, inside this process, for tests. Nothing here reaches the live database.
// It is built from supabase/schema.sql (the live structure and rules on the day it was written) plus every migration
// in supabase/migrations that is newer than the marker in that file. Supabase's own parts are stood in for by the
// little that the rules lean on: the two roles (anon for a visitor, authenticated for a signed-in person), the table
// of accounts (auth.users), and auth.uid(), which says who is asking.
//   import { scratch } from '../tools/db_scratch.mjs';
//   const db = await scratch();                 // schema.sql + newer migrations
//   const db = await scratch({ migrations: false });   // the live structure as it was written down, nothing newer
//   await db.as(person, sql)     run sql as that person (null: a visitor). Gives { rows } or { refused: 'why' }.
//   await db.root(sql)           run sql as the owner of the database (to set a scene)
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../supabase/', import.meta.url));

const STAND_IN = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  email_confirmed_at timestamptz,
  banned_until timestamptz,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'
);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
set check_function_bodies = off;
`;

export function newerMigrations() {
  const marker = readFileSync(DIR + 'schema.sql', 'utf8').match(/includes-migrations-through: (\S+)/)[1];
  return readdirSync(DIR + 'migrations').filter(f => f.endsWith('.sql') && f.replace(/\.sql$/, '') > marker).sort();
}

export async function scratch({ migrations = true } = {}) {
  const pg = new PGlite();
  await pg.exec(STAND_IN);
  await pg.exec(readFileSync(DIR + 'schema.sql', 'utf8'));
  if (migrations) for (const f of newerMigrations()) await pg.exec(readFileSync(DIR + 'migrations/' + f, 'utf8'));
  const run = async sql => {
    try {
      const out = await pg.exec(sql);
      return { rows: out.at(-1)?.rows ?? [], count: out.at(-1)?.affectedRows ?? 0 };
    } catch (e) {
      return { refused: e.message };
    }
  };
  return {
    pg,
    root: async sql => {
      await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
      const r = await run(sql);
      if (r.refused) throw new Error(`the scene could not be set: ${r.refused}\n${sql}`);
      return r;
    },
    // person: the id of an account, or null for a visitor who has not signed in
    as: async (person, sql) => {
      await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '${person ?? ''}', false); set role ${person ? 'authenticated' : 'anon'};`);
      const r = await run(sql);
      await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
      return r;
    },
    close: () => pg.close(),
  };
}

// node tools/db_scratch.mjs --fingerprint           the fingerprint of schema.sql alone, to hold against the live
//                                                   database's (tools/db_fingerprint.sql, run in the Supabase SQL editor)
// node tools/db_scratch.mjs --fingerprint --newer   the same with the migrations newer than schema.sql: what the live
//                                                   database gives once every one of them has run there
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--fingerprint')) {
  const db = await scratch({ migrations: process.argv.includes('--newer') });
  const { rows } = await db.root(readFileSync(fileURLToPath(new URL('./db_fingerprint.sql', import.meta.url)), 'utf8'));
  for (const r of rows) console.log(r.k.padEnd(9), String(r.n).padStart(3), r.h);
  await db.close();
}
