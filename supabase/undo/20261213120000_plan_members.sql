-- Undo of migrations/20261213120000_plan_members.sql. CAUTION: this removes the list of people added to plans. The
-- plans themselves are not touched. plan_open_to_me goes back to what 20261213100000 made it.
drop trigger if exists plans_keep_owner on public.plans;
drop function if exists public.plans_keep_owner();
drop policy if exists "the people on a plan change it" on public.plans;
drop policy if exists "the people on a plan read it" on public.plans;
create or replace function public.plan_open_to_me(o uuid, shared boolean) returns boolean
language sql stable security definer set search_path = public, pg_temp as
$$ select o = auth.uid() or coalesce(shared, false) $$;
drop function if exists public.join_plan(uuid);
drop function if exists public.my_plan();
drop function if exists public.plan_member(uuid);
drop trigger if exists plan_members_guard on public.plan_members;
drop function if exists public.plan_members_guard();
drop table if exists public.plan_members;
