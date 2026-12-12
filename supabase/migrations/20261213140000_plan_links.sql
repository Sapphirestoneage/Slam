-- The share link (ticket 27). Whoever has the link sees a read-only copy of the plan page, with no sign-in.
-- The copy is made by the owner's own app from what they switched on, and only that copy is stored here: the link
-- never reads the plan itself, so it cannot show what was left off. Turning the link off stops it at once.
-- Add only: one table, two functions. Undo: supabase/undo/20261213140000_plan_links.sql. Safe to run twice.
create table if not exists public.plan_links (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  view jsonb not null default '{}'::jsonb check (char_length(view::text) <= 200000),
  updated_at timestamptz not null default now(),
  off boolean not null default false
);
alter table public.plan_links enable row level security;
revoke all on public.plan_links from public, anon, authenticated;
grant select, insert, update, delete on public.plan_links to authenticated;
drop policy if exists "a person owns their link" on public.plan_links;
create policy "a person owns their link" on public.plan_links for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- The time of a change is the database's.
create or replace function public.plan_links_touch() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.plan_links_touch() from public, anon, authenticated;
drop trigger if exists plan_links_touch on public.plan_links;
create trigger plan_links_touch before insert or update on public.plan_links for each row execute function public.plan_links_touch();

-- Anyone with the link reads the copy. A link that is off, or a guess, gives nothing.
create or replace function public.plan_link_read(t text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as
$$ select jsonb_build_object('view', view, 'updated_at', updated_at) from plan_links where token = t and not off $$;
revoke execute on function public.plan_link_read(text) from public;
grant execute on function public.plan_link_read(text) to anon, authenticated;
