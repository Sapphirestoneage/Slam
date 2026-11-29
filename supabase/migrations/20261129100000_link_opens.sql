-- SLAM the Game: how many people opened the link (the marketing pass, Nov 29 2026).
-- NOT APPLIED. The owner runs this file one time in the Supabase SQL Editor. It is safe to run two times.
-- It needs 20261124170000_roles_audit_coach.sql first (is_admin()).
-- With 20261127150000_first_numbers.sql and the accounts, the admin page shows the funnel:
-- opened the link, reached the first number, made an account.
-- A row holds nothing about the person: a random id (one per device), the time, and the "ref" of the link
-- (for example ?ref=friends), so the owner sees which link brought people. No email, no device, no money number.

create table if not exists public.link_opens (
  id uuid primary key,
  at timestamptz not null default now(),
  ref text not null default '' check (char_length(ref) <= 40)
);
create index if not exists link_opens_at_idx on public.link_opens (at desc);

alter table public.link_opens enable row level security;
revoke all on public.link_opens from public, anon, authenticated;
grant insert (id, ref) on public.link_opens to anon, authenticated;
grant select on public.link_opens to authenticated;

drop policy if exists "anyone adds an open" on public.link_opens;
drop policy if exists "the admin reads the opens" on public.link_opens;
create policy "anyone adds an open" on public.link_opens for insert to anon, authenticated with check (true);
create policy "the admin reads the opens" on public.link_opens for select to authenticated using (is_admin());

-- A ceiling, since no account is needed: 1,000 rows an hour from all together.
create or replace function public.link_opens_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.at := now();
  if (select count(*) from link_opens where at > now() - interval '1 hour') >= 1000 then
    raise exception 'too many rows this hour';
  end if;
  return new;
end $$;
revoke all on function public.link_opens_guard() from public, anon, authenticated;
drop trigger if exists link_opens_guard on public.link_opens;
create trigger link_opens_guard before insert on public.link_opens for each row execute function public.link_opens_guard();
