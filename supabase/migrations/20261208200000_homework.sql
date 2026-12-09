-- Homework a coach gives a client, shown inside the client's own SLAM app (Today), where the client ticks it off.
-- (Eli, Dec 8 2026: QUESTIONS.md 675.) Until now homework lived in coach_notes, which the client cannot read, so it
-- reached them only in the recap the coach sent.
--
-- Who can do what:
--   the coach   writes homework for their own clients (coach_clients), reads and removes what they wrote;
--   the client  reads their own homework and sets done_at (nothing else: the grant below is on that one column);
--   the admin   reads everything, like the other coach tables.
-- Deleting an account removes its rows on both sides (the foreign keys cascade from auth.users).

create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  coach uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  done_at timestamptz
);
create index if not exists homework_client on public.homework (client, at desc);
create index if not exists homework_coach on public.homework (coach, client);

alter table public.homework enable row level security;

revoke all on public.homework from anon;
revoke all on public.homework from authenticated;
grant select, insert, delete on public.homework to authenticated;
grant update (done_at) on public.homework to authenticated;

drop policy if exists "coach gives homework to own clients" on public.homework;
create policy "coach gives homework to own clients" on public.homework for insert to authenticated
  with check (coach = auth.uid() and (is_my_player(client) or is_admin()));

drop policy if exists "coach or client reads homework" on public.homework;
create policy "coach or client reads homework" on public.homework for select to authenticated
  using (coach = auth.uid() or client = auth.uid() or is_admin());

drop policy if exists "coach removes own homework" on public.homework;
create policy "coach removes own homework" on public.homework for delete to authenticated
  using (coach = auth.uid());

drop policy if exists "client ticks own homework" on public.homework;
create policy "client ticks own homework" on public.homework for update to authenticated
  using (client = auth.uid()) with check (client = auth.uid());
