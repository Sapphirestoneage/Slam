-- SLAM-LADDER-1, Run 0 (Dec 19 2026). Two things about add-ons.
--
-- 1. A shelf for a retired add-on. A row moved here is served to nobody: the table has row security on, no
--    rule and no grant, so the app cannot read it. The row keeps its key, so an archived sealed file can still
--    be opened later by the owner of the database. Nothing in this file names an add-on.
-- 2. The sealed text of an add-on now lives in the database, in its own row (payload.d), next to its key.
--    The rule that was already there decides who reads a row: the account that has the add-on, and the admin.
--    So no sealed file is on the website any more. No rule changes for that; the app reads payload.d.
--
-- Undo: supabase/undo/20261219100000_packs_shelf.sql. Safe to run twice.

create table if not exists public.content_packs_shelf (
  pack text primary key,
  kind text not null,
  payload jsonb not null,
  shelved_at timestamptz not null default now(),
  why text not null default ''
);
alter table public.content_packs_shelf enable row level security;
revoke all on public.content_packs_shelf from public, anon, authenticated;

-- Moves one add-on to the shelf, with the permissions for it (there is nobody left to hold a retired add-on).
-- Only the owner of the database runs this (the SQL editor). The app cannot call it.
create or replace function public.shelve_pack(p text, reason text default '') returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  with gone as (delete from content_packs where pack = p returning pack, kind, payload)
  insert into content_packs_shelf (pack, kind, payload, why) select pack, kind, payload, reason from gone;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.shelve_pack(text, text) from public, anon, authenticated;

-- The way back, for the undo file and for the owner.
create or replace function public.unshelve_pack(p text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  with back as (delete from content_packs_shelf where pack = p returning pack, kind, payload)
  insert into content_packs (pack, kind, payload) select pack, kind, payload from back;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.unshelve_pack(text) from public, anon, authenticated;
