-- A file the coach starts for someone, by email (ticket 13). When that person signs up with that email, confirmed,
-- the file is theirs: claim_starts() hands it over and ties them to the coach who started it.
-- Add only: one table, three functions. Undo: supabase/undo/20261213110000_plan_starts.sql. Safe to run twice.
create table if not exists public.plan_starts (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 200 and email = lower(email)),
  coach uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (char_length(data::text) <= 200000),
  made_at timestamptz not null default now(),
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz
);
create index if not exists plan_starts_email on public.plan_starts (email) where claimed_by is null;
alter table public.plan_starts enable row level security;
revoke all on public.plan_starts from public, anon, authenticated;
grant select, insert, delete on public.plan_starts to authenticated;
grant update (data) on public.plan_starts to authenticated;

drop policy if exists "a coach starts a file" on public.plan_starts;
create policy "a coach starts a file" on public.plan_starts for insert to authenticated
  with check (coach = auth.uid() and claimed_by is null and claimed_at is null and (is_coach() or is_admin()));
drop policy if exists "a coach reads own starts" on public.plan_starts;
create policy "a coach reads own starts" on public.plan_starts for select to authenticated using (coach = auth.uid() or is_admin());
drop policy if exists "a coach fills an unclaimed start" on public.plan_starts;
create policy "a coach fills an unclaimed start" on public.plan_starts for update to authenticated
  using (coach = auth.uid() and claimed_by is null) with check (coach = auth.uid() and claimed_by is null);
drop policy if exists "a coach removes own start" on public.plan_starts;
create policy "a coach removes own start" on public.plan_starts for delete to authenticated using (coach = auth.uid());

-- At most 200 files waiting for each coach.
create or replace function public.plan_starts_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.made_at := now();
  if (select count(*) from plan_starts where coach = new.coach and claimed_by is null) >= 200 then
    raise exception 'too many files waiting';
  end if;
  return new;
end $$;
revoke execute on function public.plan_starts_guard() from public, anon, authenticated;
drop trigger if exists plan_starts_guard on public.plan_starts;
create trigger plan_starts_guard before insert on public.plan_starts for each row execute function public.plan_starts_guard();

-- The person claims what was started for their email. Only a confirmed email counts. Gives back the files, oldest
-- first, and ties the person to each coach who started one (so a shared plan reaches that coach).
create or replace function public.claim_starts() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  mail text;
  got jsonb;
begin
  if me is null then raise exception 'sign in first'; end if;
  select lower(email) into mail from auth.users where id = me and email_confirmed_at is not null;
  if mail is null then return '[]'::jsonb; end if;
  with mine as (
    update plan_starts set claimed_by = me, claimed_at = now() where email = mail and claimed_by is null
    returning coach, data, made_at
  ), tied as (
    insert into coach_clients (coach, client)
    select distinct m.coach, me from mine m where m.coach <> me and exists (select 1 from coaches c where c.user_id = m.coach)
    on conflict do nothing
  )
  select coalesce(jsonb_agg(data order by made_at), '[]'::jsonb) into got from mine;
  return got;
end $$;
revoke execute on function public.claim_starts() from public, anon;
grant execute on function public.claim_starts() to authenticated;
