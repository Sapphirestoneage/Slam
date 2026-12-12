-- Both people on the same file in a session (ticket 25). A coach may change a plan that its owner shares with them,
-- so what either one enters reaches the other. The coach never creates, removes, takes or un-shares a plan
-- (plans_keep_owner, from 20261213120000, holds the last two). The app marks what the coach entered as
-- "Filled in for you. Is this right?" and each save carries who made it.
-- Add only: one rule. Undo: supabase/undo/20261213130000_coach_edits_plans.sql. Safe to run twice.
drop policy if exists "a coach changes a shared plan" on public.plans;
create policy "a coach changes a shared plan" on public.plans for update to authenticated
  using (share_with_coach and (is_my_player(owner) or is_admin()))
  with check (share_with_coach and (is_my_player(owner) or is_admin()));
