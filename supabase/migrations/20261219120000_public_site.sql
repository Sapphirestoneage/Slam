-- The public site (SLAM-LADDER-1, Runs 6 to 8, 2026-12-19). Seven new tables. Each is closed to everyone until a line
-- below opens one door, and test/doors.test.js tries each door as the wrong person.
--
--   accounts, spaces, space_members   the free account of the site: one row a person (their list of plans), one row a
--                                     plan (packed), and who may open each plan. They were written down in
--                                     docs/cloud-schema.sql and never made. A partner, a household or a coach opens a
--                                     plan only by joining it with its long id, which only a member can hand out.
--   funnel_events                     one small row a step, with a random id from the device. Anyone may add a row.
--                                     Only the admin reads.
--   site_settings                     a few values of the site that Eli changes on the admin page. Visitors read only
--                                     the keys named below (the founding spots left).
--   email_list                        an address someone gave with consent ("Email me my full result"), and where
--                                     its five follow-up emails stand. Nobody reads or writes it through the API: only
--                                     the mail function (supabase/functions/mail) does, with the service key.
--   call_requests                     the tap answers before a free call. Anyone may add one. The admin reads.

-- ---- the account ----
create table public.accounts (owner uuid primary key default auth.uid() references auth.users on delete cascade, data jsonb not null, updated_at timestamptz not null default now());
create table public.spaces (id text primary key check (char_length(id) between 8 and 80), packed text not null check (char_length(packed) < 2000000), updated_at timestamptz not null default now());
create table public.space_members (space_id text not null references public.spaces(id) on delete cascade, member uuid not null default auth.uid() references auth.users on delete cascade, primary key (space_id, member));
alter table public.accounts enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;

-- Is the person signed in a member of this plan? (security definer: the rule on space_members would hide the answer)
create function public.is_space_member(s text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from space_members m where m.space_id = s and m.member = auth.uid()) $$;
revoke execute on function public.is_space_member(text) from public, anon;
grant execute on function public.is_space_member(text) to authenticated;

create policy "own account" on public.accounts for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "member reads space" on public.spaces for select to authenticated using (public.is_space_member(id));
create policy "member writes space" on public.spaces for update to authenticated using (public.is_space_member(id)) with check (public.is_space_member(id));
create policy "signed in creates a space" on public.spaces for insert to authenticated with check (true);
create policy "see own memberships" on public.space_members for select to authenticated using (member = auth.uid());
create policy "join as yourself" on public.space_members for insert to authenticated with check (member = auth.uid());
create policy "leave as yourself" on public.space_members for delete to authenticated using (member = auth.uid());
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update on public.spaces to authenticated;
grant select, insert, delete on public.space_members to authenticated;

-- "Delete my account" is the function that exists (delete_my_account): it already takes the person's account row and
-- their memberships. A plan that nobody is a member of any more goes with its last member, by this trigger.
create function public.spaces_sweep() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from spaces s where s.id = old.space_id and not exists (select 1 from space_members m where m.space_id = old.space_id);
  return old;
end $$;
create trigger spaces_sweep after delete on public.space_members for each row execute function public.spaces_sweep();
revoke execute on function public.spaces_sweep() from public, anon, authenticated;

-- ---- the funnel ----
create table public.funnel_events (
  id bigint generated always as identity primary key,
  anonymous_id uuid not null,
  user_id uuid,
  ref text check (ref ~ '^[a-z0-9_-]{1,40}$'),
  step text not null check (step in ('question_opened', 'quiz_started', 'quiz_finished', 'quiz_shared', 'arrived_from_share', 'invite_sent', 'invite_completed', 'email_given', 'tool_opened', 'result_shown', 'chart_shared', 'save_tapped', 'account_created', 'ratio_unlocked', 'wrapped_viewed', 'coaching_tapped', 'qualify_finished', 'call_booked')),
  item text check (item ~ '^[a-z0-9_.-]{1,60}$'),
  created_at timestamptz not null default now()
);
create index funnel_events_at on public.funnel_events (created_at);
alter table public.funnel_events enable row level security;
create policy "anyone adds a step" on public.funnel_events for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
create policy "admin reads the funnel" on public.funnel_events for select to authenticated using (public.is_admin());
grant insert on public.funnel_events to anon, authenticated;
grant select on public.funnel_events to authenticated;
-- A row's time is the database's, and the table refuses a flood.
create function public.funnel_events_guard() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.created_at := now();
  if (select count(*) from funnel_events where created_at > now() - interval '1 hour') >= 20000 then raise exception 'too many rows this hour'; end if;
  return new;
end $$;
create trigger funnel_events_guard before insert on public.funnel_events for each row execute function public.funnel_events_guard();
revoke execute on function public.funnel_events_guard() from public, anon, authenticated;

-- ---- the site's settings ----
create table public.site_settings (key text primary key check (key ~ '^[a-z_]{1,40}$'), value jsonb not null, updated_at timestamptz not null default now());
alter table public.site_settings enable row level security;
create policy "visitors read the public keys" on public.site_settings for select to anon, authenticated using (key in ('founding_spots_left'));
create policy "admin reads every key" on public.site_settings for select to authenticated using (public.is_admin());
create policy "admin sets a key" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "admin changes a key" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
insert into public.site_settings (key, value) values ('founding_spots_left', '10');

-- ---- the email list (the mail function only) ----
create table public.email_list (
  id bigint generated always as identity primary key,
  email text not null check (email ~ '^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$'),
  consent_at timestamptz not null default now(),
  item text, result text, ref text, anonymous_id uuid,
  step int not null default 0,          -- how many of the five follow-ups have gone
  next_at timestamptz,                  -- when the next one is due; null when none is
  unsub_token uuid not null default gen_random_uuid(),
  unsubscribed_at timestamptz,
  unique (email, item)
);
alter table public.email_list enable row level security;
create policy "admin reads the email list" on public.email_list for select to authenticated using (public.is_admin());
grant select on public.email_list to authenticated;

-- ---- the answers before a free call ----
create table public.call_requests (
  id bigint generated always as identity primary key,
  anonymous_id uuid not null,
  user_id uuid,
  ref text check (ref ~ '^[a-z0-9_-]{1,40}$'),
  answers jsonb not null check (pg_column_size(answers) < 4000),
  brief text check (char_length(brief) < 6000),
  created_at timestamptz not null default now()
);
alter table public.call_requests enable row level security;
create policy "anyone asks for a call" on public.call_requests for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
create policy "admin reads call requests" on public.call_requests for select to authenticated using (public.is_admin());
grant insert on public.call_requests to anon, authenticated;
grant select on public.call_requests to authenticated;
create function public.call_requests_guard() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.created_at := now();
  if (select count(*) from call_requests where created_at > now() - interval '1 hour') >= 200 then raise exception 'too many rows this hour'; end if;
  return new;
end $$;
create trigger call_requests_guard before insert on public.call_requests for each row execute function public.call_requests_guard();
revoke execute on function public.call_requests_guard() from public, anon, authenticated;

-- ---- "Export all data" also holds the site's tables ----
create or replace function public.admin_backup_site() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  perform audit_row('backup_site', null, null);
  return jsonb_build_object('made', now(),
    'site_accounts', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from accounts a),
    'spaces', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from spaces s),
    'space_members', (select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb) from space_members m),
    'site_settings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from site_settings t),
    'email_list', (select coalesce(jsonb_agg(jsonb_build_object('email', email, 'consent_at', consent_at, 'item', item, 'result', result, 'ref', ref, 'step', step, 'unsubscribed_at', unsubscribed_at)), '[]'::jsonb) from email_list),
    'call_requests', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from call_requests c),
    'funnel_events', (select count(*) from funnel_events));
end $$;
revoke all on function public.admin_backup_site() from public, anon;
grant execute on function public.admin_backup_site() to authenticated;
