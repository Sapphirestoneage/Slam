-- Undo of migrations/20261213100000_private_by_default.sql. Puts the rules back as they were; no row is touched.
drop policy if exists "a plan that is not shared is its owner's alone" on public.plans;
drop function if exists public.admin_wants_totals();
drop function if exists public.plan_progress();
drop function if exists public.plan_open_to_me(uuid, boolean);
alter table public.plans alter column share_with_coach set default true;
