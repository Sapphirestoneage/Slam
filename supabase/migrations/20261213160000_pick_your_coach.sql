-- Pick your coach (Eli, 13 December 2026: "Both", the invite link and a step in the game).
-- NOT APPLIED. Run this file one time in the Supabase SQL Editor. Safe to run twice.
-- Undo: supabase/undo/20261213160000_pick_your_coach.sql.
--
-- Until now only an invite link tied a player to a coach (coach_clients). This file adds a second way:
--   1. A coach can put themselves on a list, with a name of their choice. Off by default. No email is shown.
--   2. A signed-in player reads that list (the name only) and picks one coach. The pick ties the player to that
--      coach, and to nobody else. What the coach then sees is decided by the rules that exist: a game only when
--      its owner shares it with the coach.
--   3. A player can leave a coach. That removes the tie.
-- A player cannot pick a coach who is not on the list, cannot tie another person, and cannot put a coach on the list.

-- 1. The list: two columns on the table of coaches. A coach reads their own row (the rule that exists).
alter table public.coaches add column if not exists listed boolean not null default false;
alter table public.coaches add column if not exists display text;

-- A coach turns the listing on or off, with the name to show.
create or replace function public.coach_listing(show boolean, name text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_coach() then raise exception 'coach only'; end if;
  if show and coalesce(btrim(name), '') = '' then raise exception 'a name is needed'; end if;
  update coaches set listed = show, display = case when show then left(btrim(name), 60) else display end where user_id = auth.uid();
end $$;
revoke all on function public.coach_listing(boolean, text) from public, anon;
grant execute on function public.coach_listing(boolean, text) to authenticated;

-- 2. What a signed-in player sees: the coaches on the list by name, and which of them is theirs.
create or replace function public.coach_directory() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('coach', c.user_id, 'name', c.display,
           'mine', exists (select 1 from coach_clients t where t.coach = c.user_id and t.client = auth.uid())) order by c.display), '[]'::jsonb)
  from coaches c
  where auth.uid() is not null and c.user_id <> auth.uid()
    and ((c.listed and c.display is not null)
         or exists (select 1 from coach_clients t where t.coach = c.user_id and t.client = auth.uid()))
$$;
revoke all on function public.coach_directory() from public, anon;
grant execute on function public.coach_directory() to authenticated;

-- The pick: the player ties themselves to one coach of the list.
create or replace function public.pick_coach(c uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if c = auth.uid() then raise exception 'not yourself'; end if;
  if not exists (select 1 from coaches where user_id = c and listed and display is not null) then raise exception 'not on the list'; end if;
  insert into coach_clients (coach, client) values (c, auth.uid()) on conflict do nothing;
end $$;
revoke all on function public.pick_coach(uuid) from public, anon;
grant execute on function public.pick_coach(uuid) to authenticated;

-- 3. Leave a coach: the player removes their own tie, and no other.
create or replace function public.leave_coach(c uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  delete from coach_clients where coach = c and client = auth.uid();
end $$;
revoke all on function public.leave_coach(uuid) from public, anon;
grant execute on function public.leave_coach(uuid) to authenticated;
