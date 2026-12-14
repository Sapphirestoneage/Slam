-- 1) Fix: signed-in people could not save their plan. The plans table had its access rules but no grants,
--    so every save was refused before the rules ran. Owners need to read, write and delete their own row.
grant select, insert, update, delete on public.plans to authenticated;

-- 2) Where people stop in the app: one row each time a session reaches a new step. No numbers, no answers,
--    no account: a random session id, the step's name, and when. Anyone can add a row; only the admin reads them.
create table if not exists public.app_steps (
  id uuid primary key default gen_random_uuid(),
  session text not null check (length(session) between 8 and 40),
  step text not null check (length(step) between 1 and 40),
  at timestamptz not null default now()
);
alter table public.app_steps enable row level security;
create policy "anyone adds a step" on public.app_steps for insert to anon, authenticated with check (true);
create policy "admin reads steps" on public.app_steps for select using (is_admin());
grant insert on public.app_steps to anon, authenticated;
grant select on public.app_steps to authenticated;
