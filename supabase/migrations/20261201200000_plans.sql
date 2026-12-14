-- The MVP app (app/): one plan per person. Same access rules as games: the owner, their coach when shared, the admin.
create table if not exists public.plans (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  share_with_coach boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.plans enable row level security;
create policy "players own their plan" on public.plans for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "coach reads shared plans" on public.plans for select using (share_with_coach and is_my_player(owner));
create policy "admin reads all plans" on public.plans for select using (is_admin());
