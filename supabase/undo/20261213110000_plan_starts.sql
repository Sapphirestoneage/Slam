-- Undo of migrations/20261213110000_plan_starts.sql. CAUTION: this removes the table of started files and what is in
-- it. Ties already made between a coach and a client (coach_clients) stay.
drop function if exists public.claim_starts();
drop trigger if exists plan_starts_guard on public.plan_starts;
drop function if exists public.plan_starts_guard();
drop table if exists public.plan_starts;
