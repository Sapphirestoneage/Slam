-- Undo of migrations/20261213130000_coach_edits_plans.sql. A coach reads a shared plan again and cannot change it.
drop policy if exists "a coach changes a shared plan" on public.plans;
