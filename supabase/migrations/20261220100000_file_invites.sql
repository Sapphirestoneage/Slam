-- A file the admin makes for someone with just a name, and the one-time link that hands it over (SLAM-INVITE-1,
-- 2026-12-20). The file is a row of plan_starts, as before; what is new is that it needs no email. The link holds a
-- random token. Only the token's sha256 is kept here, so reading this table does not give anyone a working link.
-- Add only: two columns, one table, two functions. Undo: supabase/undo/20261220100000_file_invites.sql.

-- 1. A file can have a name and no email.
alter table public.plan_starts alter column email drop not null;
alter table public.plan_starts add column if not exists name text check (name is null or char_length(name) between 1 and 80);
alter table public.plan_starts drop constraint if exists plan_starts_who;
alter table public.plan_starts add constraint plan_starts_who check (email is not null or name is not null);

-- 2. The links. One row for each link ever made; a new link revokes the one before it.
create table if not exists public.file_invites (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.plan_starts(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  opened_at timestamptz,
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_email text, -- the email they joined with, for the admin's list (kept here so the list needs no extra call)
  claimed_at timestamptz,
  revoked_at timestamptz
);
create index if not exists file_invites_file on public.file_invites (file_id);

-- Admin only. Nobody else reads, adds or changes a row. The admin adds a link and can cancel one; that is all.
alter table public.file_invites enable row level security;
revoke all on public.file_invites from public, anon, authenticated;
grant select, insert on public.file_invites to authenticated;
grant update (revoked_at) on public.file_invites to authenticated;
drop policy if exists "the admin reads the links" on public.file_invites;
create policy "the admin reads the links" on public.file_invites for select to authenticated using (is_admin());
drop policy if exists "the admin makes a link" on public.file_invites;
create policy "the admin makes a link" on public.file_invites for insert to authenticated
  with check (is_admin() and created_by = auth.uid() and opened_at is null and claimed_by is null and claimed_email is null
    and claimed_at is null and revoked_at is null and expires_at <= now() + interval '14 days');
drop policy if exists "the admin cancels a link" on public.file_invites;
create policy "the admin cancels a link" on public.file_invites for update to authenticated using (is_admin()) with check (is_admin());

-- What a link is worth right now. Called by the two functions below only.
create or replace function public.file_invite_status(r public.file_invites) returns text
language sql stable set search_path = public, pg_temp as $$
  select case when r.revoked_at is not null then 'revoked' when r.claimed_at is not null then 'used'
    when r.expires_at <= now() then 'expired' else 'ok' end
$$;
revoke execute on function public.file_invite_status(public.file_invites) from public, anon, authenticated;

-- 3. The join page asks: is this link good, and whose name is on it? Open to a visitor. It gives back the name and
--    the status and nothing else, and notes the first time the link was opened.
create or replace function public.peek_invite(raw_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r file_invites;
begin
  select * into r from file_invites where token_hash = encode(sha256(convert_to(coalesce(raw_token, ''), 'UTF8')), 'hex');
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if r.opened_at is null then update file_invites set opened_at = now() where id = r.id; end if;
  return jsonb_build_object('display_name', r.display_name, 'status', file_invite_status(r));
end $$;
revoke execute on function public.peek_invite(text) from public;
grant execute on function public.peek_invite(text) to anon, authenticated;

-- 4. The person, signed in, takes the file. The link works once. The file leaves the coach's waiting list, the person
--    is tied to the coach who made it, and a person with no plan yet gets one with coach on. What the coach filled
--    in comes back to the app, which lays it under the person's own answers (theirs win; it fills only the blanks).
--    The same person asking again gets the same answer, so a claim cut off half way can be finished.
create or replace function public.claim_file(raw_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  r file_invites;
  f plan_starts;
  st text;
  had boolean;
begin
  if me is null then raise exception 'sign in first'; end if;
  select * into r from file_invites
    where token_hash = encode(sha256(convert_to(coalesce(raw_token, ''), 'UTF8')), 'hex') for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  st := file_invite_status(r);
  select * into f from plan_starts where id = r.file_id;
  if st = 'used' and r.claimed_by = me then
    return jsonb_build_object('status', 'ok', 'display_name', r.display_name, 'merged', true, 'data', f.data);
  end if;
  if st <> 'ok' then return jsonb_build_object('status', st); end if;
  update file_invites set claimed_by = me, claimed_at = now(), opened_at = coalesce(opened_at, now()),
    claimed_email = (select email from auth.users where id = me) where id = r.id;
  update plan_starts set claimed_by = me, claimed_at = now() where id = f.id;
  insert into coach_clients (coach, client)
    select f.coach, me where f.coach <> me and exists (select 1 from coaches c where c.user_id = f.coach)
    on conflict do nothing;
  had := exists (select 1 from plans where owner = me);
  if not had then insert into plans (owner, data, share_with_coach) values (me, '{}'::jsonb, true); end if;
  return jsonb_build_object('status', 'ok', 'display_name', r.display_name, 'merged', had, 'data', f.data);
end $$;
revoke execute on function public.claim_file(text) from public, anon;
grant execute on function public.claim_file(text) to authenticated;
