-- SLAM the Game: cancel an open invite link of a shared plan (run SLAM-GAME-ALL-1, the tester's finding 10).
-- APPLIED to the live database on Dec 27 2026, with Eli's yes. Add only: one function. Undo: supabase/undo/20261228100000_together_uninvite.sql. It changes no
-- table, no column, no rule and no row that exists, and it is safe to run two times. It needs the file
-- 20261227100000_together_plans.sql to have run first. Until it runs, the game says that cancelling a link is not
-- switched on yet, and a link still stops working by itself after 7 days.
--
-- Closed by default: a visitor cannot call it. A signed-in person removes only a code that they made themselves,
-- that nobody has used, on a plan they are still a member of. A used code stays as it is (it is the record of who
-- joined with it). The answer is true when a code was removed and false when there was none to remove; it says
-- nothing about a code of another person.
create or replace function public.together_uninvite(code_in text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  n int;
begin
  if me is null then raise exception 'sign in first'; end if;
  delete from together_invites i
    where i.code = code_in and i.made_by = me and i.used_by is null
      and exists (select 1 from together_members m where m.plan_id = i.plan_id and m.user_id = me);
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.together_uninvite(text) from public, anon;
grant execute on function public.together_uninvite(text) to authenticated;
