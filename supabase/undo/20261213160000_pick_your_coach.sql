-- Undo of migrations/20261213160000_pick_your_coach.sql. The ties that players made stay (coach_clients); remove
-- them by hand if they must go. The two columns go, with the names the coaches gave.
drop function if exists public.leave_coach(uuid);
drop function if exists public.pick_coach(uuid);
drop function if exists public.coach_directory();
drop function if exists public.coach_listing(boolean, text);
alter table public.coaches drop column if exists display;
alter table public.coaches drop column if exists listed;
