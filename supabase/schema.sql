-- The public schema of the SLAM database, as it stood in the live project on 2026-12-12.
-- Structure and rules only: tables, limits, row security, policies, grants, functions, triggers. No rows.
-- Why it is here: test/doors.test.js builds a scratch database from this file (and from any migration in
-- supabase/migrations that is newer than the marker below), then tries every table and function as a
-- stranger, a client, a coach and an admin. Nothing in the test touches the live database.
-- To refresh it after the live database changes: SECURITY.md, "The schema snapshot".
-- includes-migrations-through: 20261208200000_homework

-- ---------------------------------------------------------------- tables
create table public.account_setup (
  user_id uuid not null,
  finished_at timestamp with time zone not null default now(),
  founding_no integer,
  share_code text not null,
  arrived_with text
);
create table public.admin_audit (
  id bigint generated always as identity not null,
  at timestamp with time zone not null default now(),
  actor uuid,
  actor_email text,
  role text,
  action text not null,
  target uuid,
  target_email text,
  note text
);
create table public.app_admins (
  email text not null
);
create table public.app_steps (
  id uuid not null default gen_random_uuid(),
  session text not null,
  step text not null,
  at timestamp with time zone not null default now()
);
create table public.card_library (
  id text not null,
  data jsonb not null,
  updated_at timestamp with time zone not null default now(),
  updated_by uuid default auth.uid()
);
create table public.coach_clients (
  coach uuid not null,
  client uuid not null,
  since timestamp with time zone not null default now(),
  invite uuid
);
create table public.coach_notes (
  id bigint generated always as identity not null,
  at timestamp with time zone not null default now(),
  coach uuid not null default auth.uid(),
  client uuid,
  kind text not null default 'note'::text,
  body text not null default ''::text
);
create table public.coaches (
  user_id uuid not null
);
create table public.content_packs (
  pack text not null,
  kind text not null default 'sealed'::text,
  payload jsonb not null
);
create table public.first_numbers (
  id uuid not null,
  got_at timestamp with time zone not null default now(),
  secs integer not null,
  taps integer not null,
  version text not null default ''::text,
  signed boolean not null default false
);
create table public.games (
  id uuid not null default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  name text not null default 'My game'::text,
  data jsonb not null default '{}'::jsonb,
  share_with_coach boolean not null default true,
  updated_at timestamp with time zone not null default now()
);
create table public.homework (
  id uuid not null default gen_random_uuid(),
  at timestamp with time zone not null default now(),
  coach uuid not null default auth.uid(),
  client uuid not null,
  body text not null,
  done_at timestamp with time zone
);
create table public.link_opens (
  id uuid not null,
  at timestamp with time zone not null default now(),
  ref text not null default ''::text
);
create table public.live_invites (
  id uuid not null default gen_random_uuid(),
  token text not null,
  coach uuid not null,
  coach_name text not null default ''::text,
  client_name text not null default ''::text,
  made_at timestamp with time zone not null default now(),
  expires_at timestamp with time zone not null default (now() + '7 days'::interval),
  used_at timestamp with time zone,
  used_by uuid
);
create table public.live_lines (
  id uuid not null,
  session uuid not null,
  side text not null,
  by uuid not null default auth.uid(),
  body text not null,
  at timestamp with time zone not null,
  saved_at timestamp with time zone not null default now()
);
create table public.live_sessions (
  id uuid not null default gen_random_uuid(),
  coach uuid not null,
  client uuid not null,
  invite uuid,
  state text not null default 'waiting'::text,
  made_at timestamp with time zone not null default now(),
  started_at timestamp with time zone,
  ended_at timestamp with time zone,
  paused_at timestamp with time zone,
  paused_ms bigint not null default 0,
  coach_ok_at timestamp with time zone,
  client_ok_at timestamp with time zone,
  coach_headphones boolean,
  client_headphones boolean,
  coach_listens boolean,
  client_listens boolean,
  coach_seen_at timestamp with time zone,
  client_seen_at timestamp with time zone
);
create table public.plans (
  owner uuid not null default auth.uid(),
  data jsonb not null default '{}'::jsonb,
  share_with_coach boolean not null default true,
  updated_at timestamp with time zone not null default now()
);
create table public.player_entitlements (
  user_id uuid not null,
  pack text not null,
  granted_by uuid not null default auth.uid(),
  granted_at timestamp with time zone not null default now(),
  confirmed_at timestamp with time zone
);
create table public.reg_features (
  id text not null,
  module_id text not null,
  name text not null,
  status text not null,
  field_ids jsonb not null default '[]'::jsonb,
  sort_order integer,
  enabled boolean not null default true,
  placement_tab text,
  placement_area text,
  admin_note text,
  updated_at timestamp with time zone not null default now()
);
create table public.reg_fields (
  id text not null,
  module_id text,
  label text,
  what text,
  io text,
  status text,
  confidence text,
  why text,
  help text,
  where_subtab text,
  facts jsonb not null default '[]'::jsonb,
  who jsonb not null default '[]'::jsonb,
  options jsonb,
  "when" jsonb,
  how jsonb,
  source jsonb,
  missing_behavior jsonb,
  depends_on jsonb not null default '[]'::jsonb,
  feeds_into jsonb not null default '[]'::jsonb,
  note text,
  sort_order integer,
  enabled boolean not null default true,
  placement_tab text,
  placement_area text,
  admin_note text,
  updated_at timestamp with time zone not null default now()
);
create table public.reg_flow_steps (
  id text not null,
  module_id text not null,
  step integer not null,
  screen_id text,
  does text,
  field_ids jsonb not null default '[]'::jsonb,
  sort_order integer,
  enabled boolean not null default true,
  placement_tab text,
  placement_area text,
  admin_note text,
  updated_at timestamp with time zone not null default now()
);
create table public.reg_links (
  from_type text not null,
  from_id text not null,
  to_type text not null,
  to_id text not null,
  kind text not null,
  sort_order integer,
  enabled boolean not null default true,
  placement_tab text,
  placement_area text,
  admin_note text,
  updated_at timestamp with time zone not null default now()
);
create table public.reg_modules (
  id text not null,
  name text not null,
  purpose text,
  status text not null,
  evidence jsonb not null default '[]'::jsonb,
  who jsonb not null default '[]'::jsonb,
  addon_gate text,
  screen_ids jsonb not null default '[]'::jsonb,
  entry_points jsonb not null default '[]'::jsonb,
  files jsonb not null default '[]'::jsonb,
  field_count integer not null default 0,
  sort_order integer,
  enabled boolean not null default true,
  placement_tab text,
  placement_area text,
  admin_note text,
  updated_at timestamp with time zone not null default now()
);
create table public.reports (
  id uuid not null default gen_random_uuid(),
  made_at timestamp with time zone not null default now(),
  got_at timestamp with time zone not null default now(),
  owner uuid default auth.uid(),
  type text not null,
  note text not null default ''::text,
  app text not null default 'game'::text,
  screen text not null default ''::text,
  taps jsonb not null default '[]'::jsonb,
  width integer,
  device text not null default ''::text,
  browser text not null default ''::text,
  version text not null default ''::text,
  shot text,
  has_shot boolean generated always as (shot is not null) stored,
  status text not null default 'open'::text,
  fixed_at timestamp with time zone
);
create table public.save_failures (
  id bigint generated always as identity not null,
  at timestamp with time zone not null default now(),
  user_id uuid not null default auth.uid(),
  msg text not null default ''::text
);

-- ---------------------------------------------------------------- keys and limits
alter table account_setup add constraint account_setup_pkey PRIMARY KEY (user_id);
alter table account_setup add constraint account_setup_founding_no_key UNIQUE (founding_no);
alter table account_setup add constraint account_setup_share_code_key UNIQUE (share_code);
alter table account_setup add constraint account_setup_founding_no_check CHECK (((founding_no >= 1) AND (founding_no <= 50)));
alter table admin_audit add constraint admin_audit_pkey PRIMARY KEY (id);
alter table app_admins add constraint app_admins_pkey PRIMARY KEY (email);
alter table app_steps add constraint app_steps_pkey PRIMARY KEY (id);
alter table app_steps add constraint app_steps_session_check CHECK (((length(session) >= 8) AND (length(session) <= 40)));
alter table app_steps add constraint app_steps_step_check CHECK (((length(step) >= 1) AND (length(step) <= 40)));
alter table card_library add constraint card_library_pkey PRIMARY KEY (id);
alter table coach_clients add constraint coach_clients_pkey PRIMARY KEY (coach, client);
alter table coach_notes add constraint coach_notes_pkey PRIMARY KEY (id);
alter table coach_notes add constraint coach_notes_kind_check CHECK ((kind = ANY (ARRAY['note'::text, 'seen'::text, 'invite'::text, 'quest'::text])));
alter table coaches add constraint coaches_pkey PRIMARY KEY (user_id);
alter table content_packs add constraint content_packs_pkey PRIMARY KEY (pack);
alter table first_numbers add constraint first_numbers_pkey PRIMARY KEY (id);
alter table first_numbers add constraint first_numbers_secs_check CHECK (((secs >= 0) AND (secs <= 86400)));
alter table first_numbers add constraint first_numbers_taps_check CHECK (((taps >= 1) AND (taps <= 500)));
alter table first_numbers add constraint first_numbers_version_check CHECK ((char_length(version) <= 40));
alter table games add constraint games_pkey PRIMARY KEY (id);
alter table homework add constraint homework_pkey PRIMARY KEY (id);
alter table homework add constraint homework_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 600)));
alter table link_opens add constraint link_opens_pkey PRIMARY KEY (id);
alter table link_opens add constraint link_opens_ref_check CHECK ((char_length(ref) <= 40));
alter table live_invites add constraint live_invites_pkey PRIMARY KEY (id);
alter table live_invites add constraint live_invites_token_key UNIQUE (token);
alter table live_lines add constraint live_lines_pkey PRIMARY KEY (id);
alter table live_lines add constraint live_lines_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000)));
alter table live_lines add constraint live_lines_side_check CHECK ((side = ANY (ARRAY['coach'::text, 'client'::text])));
alter table live_sessions add constraint live_sessions_pkey PRIMARY KEY (id);
alter table live_sessions add constraint live_sessions_check CHECK ((coach <> client));
alter table live_sessions add constraint live_sessions_state_check CHECK ((state = ANY (ARRAY['waiting'::text, 'live'::text, 'paused'::text, 'ended'::text])));
alter table plans add constraint plans_pkey PRIMARY KEY (owner);
alter table player_entitlements add constraint player_entitlements_pkey PRIMARY KEY (user_id, pack);
alter table reg_features add constraint reg_features_pkey PRIMARY KEY (id);
alter table reg_features add constraint reg_features_status_check CHECK ((status = ANY (ARRAY['working'::text, 'partial'::text, 'broken'::text, 'unfinished'::text, 'dead'::text, 'unsure'::text])));
alter table reg_fields add constraint reg_fields_pkey PRIMARY KEY (id);
alter table reg_flow_steps add constraint reg_flow_steps_pkey PRIMARY KEY (id);
alter table reg_links add constraint reg_links_pkey PRIMARY KEY (from_type, from_id, to_type, to_id, kind);
alter table reg_links add constraint reg_links_from_type_check CHECK ((from_type = ANY (ARRAY['module'::text, 'field'::text, 'screen'::text])));
alter table reg_links add constraint reg_links_kind_check CHECK ((kind = ANY (ARRAY['depends_on'::text, 'feeds_into'::text])));
alter table reg_links add constraint reg_links_to_type_check CHECK ((to_type = ANY (ARRAY['module'::text, 'field'::text, 'screen'::text])));
alter table reg_modules add constraint reg_modules_pkey PRIMARY KEY (id);
alter table reg_modules add constraint reg_modules_status_check CHECK ((status = ANY (ARRAY['working'::text, 'partial'::text, 'broken'::text, 'unfinished'::text, 'dead'::text, 'unsure'::text])));
alter table reports add constraint reports_pkey PRIMARY KEY (id);
alter table reports add constraint reports_app_check CHECK ((app = ANY (ARRAY['game'::text, 'web'::text])));
alter table reports add constraint reports_browser_check CHECK ((char_length(browser) <= 60));
alter table reports add constraint reports_device_check CHECK ((char_length(device) <= 60));
alter table reports add constraint reports_note_check CHECK ((char_length(note) <= 1000));
alter table reports add constraint reports_screen_check CHECK ((char_length(screen) <= 120));
alter table reports add constraint reports_shot_check CHECK (((shot IS NULL) OR ((char_length(shot) <= 200000) AND (shot ~~ 'data:image/%'::text))));
alter table reports add constraint reports_status_check CHECK ((status = ANY (ARRAY['open'::text, 'fixed'::text])));
alter table reports add constraint reports_taps_check CHECK ( CASE WHEN (jsonb_typeof(taps) = 'array'::text) THEN ((jsonb_array_length(taps) <= 3) AND (char_length((taps)::text) <= 200)) ELSE false END);
alter table reports add constraint reports_type_check CHECK ((type = ANY (ARRAY['bug'::text, 'idea'::text, 'confusing'::text])));
alter table reports add constraint reports_version_check CHECK ((char_length(version) <= 40));
alter table reports add constraint reports_width_check CHECK (((width IS NULL) OR ((width >= 0) AND (width <= 20000))));
alter table save_failures add constraint save_failures_pkey PRIMARY KEY (id);

alter table account_setup add constraint account_setup_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table coach_clients add constraint coach_clients_client_fkey FOREIGN KEY (client) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table coach_clients add constraint coach_clients_coach_fkey FOREIGN KEY (coach) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table coach_clients add constraint coach_clients_invite_fkey FOREIGN KEY (invite) REFERENCES live_invites(id) ON DELETE SET NULL;
alter table coaches add constraint coaches_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table games add constraint games_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table homework add constraint homework_client_fkey FOREIGN KEY (client) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table homework add constraint homework_coach_fkey FOREIGN KEY (coach) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table live_invites add constraint live_invites_coach_fkey FOREIGN KEY (coach) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table live_invites add constraint live_invites_used_by_fkey FOREIGN KEY (used_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table live_lines add constraint live_lines_by_fkey FOREIGN KEY (by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table live_lines add constraint live_lines_session_fkey FOREIGN KEY (session) REFERENCES live_sessions(id) ON DELETE CASCADE;
alter table live_sessions add constraint live_sessions_client_fkey FOREIGN KEY (client) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table live_sessions add constraint live_sessions_coach_fkey FOREIGN KEY (coach) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table live_sessions add constraint live_sessions_invite_fkey FOREIGN KEY (invite) REFERENCES live_invites(id) ON DELETE SET NULL;
alter table plans add constraint plans_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table player_entitlements add constraint player_entitlements_pack_fkey FOREIGN KEY (pack) REFERENCES content_packs(pack) ON DELETE CASCADE;
alter table player_entitlements add constraint player_entitlements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table reg_features add constraint reg_features_module_id_fkey FOREIGN KEY (module_id) REFERENCES reg_modules(id) ON DELETE CASCADE;
alter table reg_fields add constraint reg_fields_module_id_fkey FOREIGN KEY (module_id) REFERENCES reg_modules(id) ON DELETE SET NULL;
alter table reg_flow_steps add constraint reg_flow_steps_module_id_fkey FOREIGN KEY (module_id) REFERENCES reg_modules(id) ON DELETE CASCADE;
alter table reports add constraint reports_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX first_numbers_got_idx ON public.first_numbers USING btree (got_at DESC);
CREATE INDEX homework_client ON public.homework USING btree (client, at DESC);
CREATE INDEX homework_coach ON public.homework USING btree (coach, client);
CREATE INDEX link_opens_at_idx ON public.link_opens USING btree (at DESC);
CREATE INDEX live_lines_session ON public.live_lines USING btree (session, at);
CREATE INDEX live_sessions_client ON public.live_sessions USING btree (client, made_at DESC);
CREATE INDEX live_sessions_coach ON public.live_sessions USING btree (coach, made_at DESC);
CREATE INDEX reg_features_module ON public.reg_features USING btree (module_id);
CREATE INDEX reg_fields_module ON public.reg_fields USING btree (module_id);
CREATE INDEX reg_flow_steps_module ON public.reg_flow_steps USING btree (module_id, step);
CREATE INDEX reg_links_to ON public.reg_links USING btree (to_type, to_id);
CREATE INDEX reports_made_idx ON public.reports USING btree (made_at DESC);
CREATE INDEX reports_owner_idx ON public.reports USING btree (owner);

-- ---------------------------------------------------------------- functions
-- Who someone is.
create function public.is_admin() returns boolean language sql stable security definer set search_path to 'public' as
$$ select exists (select 1 from auth.users u join app_admins a on lower(a.email) = lower(u.email) where u.id = auth.uid() and u.email_confirmed_at is not null) $$;

create function public.is_coach() returns boolean language sql stable security definer set search_path to 'public' as
$$ select exists (select 1 from coaches where user_id = auth.uid()) $$;

create function public.is_my_player(o uuid) returns boolean language sql stable security definer set search_path to 'public' as
$$ select is_coach() and exists (select 1 from coach_clients where coach = auth.uid() and client = o) $$;

create function public.game_shared(o uuid) returns boolean language sql stable security definer set search_path to 'public' as
$$ select is_admin() or (is_my_player(o) and exists (select 1 from games where owner = o and share_with_coach)) $$;

create function public.my_roles() returns jsonb language sql stable security definer set search_path to 'public' as
$$ select jsonb_build_object('admin', is_admin(), 'coach', is_coach()) $$;

create function public.share_code_of(u uuid, n integer default 8) returns text language sql immutable set search_path to 'public' as
$$ select substr(encode(sha256(convert_to(u::text, 'UTF8')), 'hex'), 1, least(greatest(n, 8), 32)) $$;

-- The audit trail.
create function public.audit_row(act text, tgt uuid, nt text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  insert into admin_audit (actor, actor_email, role, action, target, target_email, note)
  values (auth.uid(), (select email from auth.users where id = auth.uid()),
          case when is_admin() then 'admin' when is_coach() then 'coach' else 'player' end,
          left(act, 60), tgt, (select email from auth.users where id = tgt), left(nt, 500));
end $$;

create function public.audit_write(act text, tgt uuid default null, nt text default null) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not (is_admin() or is_coach()) then raise exception 'coach or admin only'; end if;
  if act not in ('open_game', 'view_roster', 'assign_quest', 'session_note', 'invite', 'export', 'reset_password') then raise exception 'unknown action'; end if;
  perform audit_row(act, tgt, nt);
end $$;

-- The admin's tools.
create function public.admin_account(target uuid, what text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if target = auth.uid() then raise exception 'not on your own account'; end if;
  if what not in ('confirm', 'block', 'unblock', 'delete') then raise exception 'unknown action'; end if;
  perform audit_row('account_' || what, target, null);
  if what = 'confirm' then update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = target;
  elsif what = 'block' then update auth.users set banned_until = 'infinity' where id = target;
  elsif what = 'unblock' then update auth.users set banned_until = null where id = target;
  else
    delete from games where owner = target; delete from player_entitlements where user_id = target; delete from coaches where user_id = target; delete from auth.users where id = target;
  end if;
end $$;

create function public.admin_audit_list(n integer default 200) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(a) order by a.at desc), '[]'::jsonb)
          from (select at, actor_email, role, action, target_email, note from admin_audit order by at desc limit least(greatest(n, 1), 1000)) a);
end $$;

create function public.admin_backup() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  perform audit_row('backup', null, null);
  return jsonb_build_object(
    'made', now(),
    'accounts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'joined', created_at, 'seen', last_sign_in_at, 'confirmed', email_confirmed_at is not null, 'blocked', banned_until is not null and banned_until > now()) order by created_at), '[]'::jsonb) from auth.users),
    'coaches', (select coalesce(jsonb_agg(user_id), '[]'::jsonb) from coaches),
    'entitlements', (select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from player_entitlements e),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('owner', owner, 'name', name, 'data', data, 'updated_at', updated_at, 'share_with_coach', share_with_coach)), '[]'::jsonb) from games),
    'coach_notes', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) from coach_notes n),
    'card_library', (select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from card_library k),
    'audit', (select coalesce(jsonb_agg(to_jsonb(a) order by a.at), '[]'::jsonb) from admin_audit a));
end $$;

create function public.admin_founding() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'limit', 50,
    'count', (select count(*) from account_setup where founding_no is not null),
    'finished', (select count(*) from account_setup),
    'founders', (select coalesce(jsonb_agg(jsonb_build_object('no', a.founding_no, 'at', a.finished_at,
                   'email', (select email from auth.users where id = a.user_id)) order by a.founding_no), '[]'::jsonb)
                 from account_setup a where a.founding_no is not null),
    'joined', (select coalesce(jsonb_agg(jsonb_build_object('at', a.finished_at, 'code', a.arrived_with,
                 'email', (select email from auth.users where id = a.user_id),
                 'through', (select u.email from account_setup b join auth.users u on u.id = b.user_id
                             where b.share_code = a.arrived_with and b.user_id <> a.user_id limit 1)) order by a.finished_at desc), '[]'::jsonb)
               from account_setup a where a.arrived_with is not null));
end $$;

create function public.admin_health() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users),
    'confirmed', (select count(*) from auth.users where email_confirmed_at is not null),
    'signups7', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'signups30', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'with_game', (select count(distinct owner) from games),
    'no_game', (select count(*) from auth.users u where not exists (select 1 from games g where g.owner = u.id)),
    'last_save', (select max(updated_at) from games),
    'fails7', (select count(*) from save_failures where at > now() - interval '7 days'),
    'fails', (select coalesce(jsonb_agg(jsonb_build_object('at', f.at, 'email', (select email from auth.users where id = f.user_id), 'msg', f.msg) order by f.at desc), '[]'::jsonb)
              from (select * from save_failures order by at desc limit 20) f));
end $$;

create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not is_admin() then return jsonb_build_object('admin', false); end if;
  return jsonb_build_object('admin', true, 'me', auth.uid(),
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('pack', pack, 'title', payload->>'t', 'asks', payload ? 'gate') order by pack), '[]'::jsonb) from content_packs),
    'users', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'joined', u.created_at, 'seen', u.last_sign_in_at, 'confirmed', u.email_confirmed_at is not null,
        'blocked', coalesce(u.banned_until > now(), false),
        'coach', exists (select 1 from coaches c where c.user_id = u.id),
        'packs', (select coalesce(jsonb_object_agg(e.pack, jsonb_build_object('yes', e.confirmed_at)), '{}'::jsonb) from player_entitlements e where e.user_id = u.id)) order by u.created_at), '[]'::jsonb) from auth.users u));
end $$;

create function public.admin_set_coach(target uuid, make boolean) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if make then insert into coaches (user_id) values (target) on conflict do nothing; else delete from coaches where user_id = target; end if;
  perform audit_row(case when make then 'coach_on' else 'coach_off' end, target, null);
end $$;

create function public.admin_set_pack(target uuid, p text, make boolean) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if make then insert into player_entitlements (user_id, pack, granted_by) values (target, p, auth.uid()) on conflict do nothing; else delete from player_entitlements where user_id = target and pack = p; end if;
  perform audit_row(case when make then 'pack_on' else 'pack_off' end, target, p);
end $$;

-- What a signed-in person does for themselves.
create function public.confirm_pack(p text) returns void language sql security definer set search_path to 'public' as
$$ update player_entitlements set confirmed_at = now() where user_id = auth.uid() and pack = p and confirmed_at is null $$;

create function public.delete_my_account() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  me uuid := auth.uid();
  n_games int := 0;
begin
  if me is null then raise exception 'sign in first'; end if;
  if is_admin() then raise exception 'the admin account is not deleted from the app'; end if;
  delete from games where owner = me;
  get diagnostics n_games = row_count;
  delete from player_entitlements where user_id = me;
  delete from coaches where user_id = me;
  delete from coach_notes where coach = me or client = me;
  delete from save_failures where user_id = me;
  if to_regclass('public.reports') is not null then execute 'delete from public.reports where owner = $1' using me; end if;
  if to_regclass('public.account_setup') is not null then execute 'delete from public.account_setup where user_id = $1' using me; end if;
  if to_regclass('public.space_members') is not null then execute 'delete from public.space_members where member = $1' using me; end if;
  if to_regclass('public.accounts') is not null then execute 'delete from public.accounts where owner = $1' using me; end if;
  if to_regclass('public.live_lines') is not null then execute 'delete from public.live_lines where by = $1 or session in (select id from public.live_sessions where coach = $1 or client = $1)' using me; end if;
  if to_regclass('public.live_sessions') is not null then execute 'delete from public.live_sessions where coach = $1 or client = $1' using me; end if;
  if to_regclass('public.coach_clients') is not null then execute 'delete from public.coach_clients where coach = $1 or client = $1' using me; end if;
  if to_regclass('public.live_invites') is not null then execute 'delete from public.live_invites where coach = $1' using me; end if;
  update admin_audit set actor_email = null where actor = me;
  update admin_audit set target_email = null where target = me;
  insert into admin_audit (actor, role, action) values (me, 'player', 'account_self_delete');
  delete from auth.users where id = me;
  return jsonb_build_object('games', n_games, 'account', true);
end $$;

create function public.setup_finished(ref text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  me uuid := auth.uid();
  r public.account_setup;
  code text;
  len int := 8;
  num int;
  came text;
begin
  if me is null then raise exception 'sign in first'; end if;
  select * into r from account_setup where user_id = me;
  if not found then
    perform pg_advisory_xact_lock(hashtext('slam_account_setup'));
    select * into r from account_setup where user_id = me;
  end if;
  if not found then
    came := lower(nullif(trim(coalesce(ref, (select raw_user_meta_data ->> 'ref' from auth.users where id = me), '')), ''));
    if came is not null and came !~ '^[a-z0-9]{4,32}$' then came := null; end if;
    loop
      code := share_code_of(me, len);
      exit when not exists (select 1 from account_setup where share_code = code) or len >= 32;
      len := len + 1;
    end loop;
    if came = code then came := null; end if;
    if is_admin() then
      num := null;
    else
      select min(n) into num from generate_series(1, 50) n
        where not exists (select 1 from account_setup a where a.founding_no = n);
    end if;
    insert into account_setup (user_id, founding_no, share_code, arrived_with) values (me, num, code, came)
      returning * into r;
  end if;
  return jsonb_build_object('at', r.finished_at, 'no', r.founding_no, 'code', r.share_code, 'ref', r.arrived_with, 'limit', 50);
end $$;

-- Live sessions between a coach and a client.
create function public.live_member(sid uuid) returns boolean language sql stable security definer set search_path to 'public' as
$$ select is_admin() or exists (select 1 from live_sessions s where s.id = sid and (s.coach = auth.uid() or s.client = auth.uid())) $$;

create function public.live_can_write(sid uuid, sd text) returns boolean language sql stable security definer set search_path to 'public' as
$$ select exists (select 1 from live_sessions s where s.id = sid
     and ((sd = 'coach' and s.coach = auth.uid()) or (sd = 'client' and s.client = auth.uid()))
     and (s.state in ('live', 'paused') or (s.state = 'ended' and s.ended_at > now() - interval '1 hour'))) $$;

create function public.live_invite_check(tok text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r live_invites;
begin
  select * into r from live_invites where token = tok;
  if not found then return jsonb_build_object('state', 'none'); end if;
  return jsonb_build_object(
    'state', case when r.used_at is not null then (case when r.used_by = auth.uid() then 'mine' else 'used' end)
                  when r.expires_at <= now() then 'expired' else 'open' end,
    'coach_name', r.coach_name, 'client_name', r.client_name);
end $$;

create function public.live_invite_make(client_name text default '', coach_name text default '') returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r live_invites;
begin
  if not (is_coach() or is_admin()) then raise exception 'coach or admin only'; end if;
  insert into live_invites (token, coach, coach_name, client_name)
  values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), auth.uid(),
          left(coalesce(coach_name, ''), 60), left(coalesce(client_name, ''), 60))
  returning * into r;
  return jsonb_build_object('id', r.id, 'token', r.token, 'client_name', r.client_name, 'made_at', r.made_at, 'expires_at', r.expires_at);
end $$;

create function public.live_invite_use(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r live_invites; s live_sessions;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into r from live_invites where token = tok for update;
  if not found then return jsonb_build_object('state', 'none'); end if;
  if r.coach = auth.uid() then return jsonb_build_object('state', 'own'); end if;
  if r.used_at is not null and r.used_by is distinct from auth.uid() then return jsonb_build_object('state', 'used'); end if;
  if r.used_at is null then
    if r.expires_at <= now() then return jsonb_build_object('state', 'expired'); end if;
    update live_invites set used_at = now(), used_by = auth.uid() where id = r.id;
    insert into coach_clients (coach, client, invite) values (r.coach, auth.uid(), r.id) on conflict do nothing;
  end if;
  select * into s from live_sessions where coach = r.coach and client = auth.uid() and state <> 'ended' order by made_at desc limit 1;
  if not found then
    insert into live_sessions (coach, client, invite) values (r.coach, auth.uid(), r.id) returning * into s;
  end if;
  return jsonb_build_object('state', 'ok', 'session', to_jsonb(s), 'coach_name', r.coach_name);
end $$;

create function public.live_session_open(target uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s live_sessions;
begin
  if not (is_coach() or is_admin()) then raise exception 'coach or admin only'; end if;
  if target is null or target = auth.uid() then raise exception 'not with your own account'; end if;
  if not (exists (select 1 from coach_clients where coach = auth.uid() and client = target)
          or (is_admin() and exists (select 1 from games where owner = target and share_with_coach))) then
    raise exception 'not your client';
  end if;
  select * into s from live_sessions where coach = auth.uid() and client = target and state <> 'ended' order by made_at desc limit 1;
  if not found then
    insert into live_sessions (coach, client) values (auth.uid(), target) returning * into s;
  end if;
  return to_jsonb(s);
end $$;

create function public.live_session_set(sid uuid, what text, flag boolean default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s live_sessions; me text;
begin
  select * into s from live_sessions where id = sid for update;
  if not found then raise exception 'no such session'; end if;
  if s.coach = auth.uid() then me := 'coach'; elsif s.client = auth.uid() then me := 'client'; else raise exception 'not a member'; end if;
  if what not in ('seen', 'ok', 'headphones', 'listens', 'start', 'pause', 'resume', 'end') then raise exception 'unknown step'; end if;
  if what = 'seen' then
    if me = 'coach' then update live_sessions set coach_seen_at = now() where id = sid;
    else
      update live_sessions set client_seen_at = now() where id = sid;
      insert into coach_clients (coach, client, invite) values (s.coach, s.client, s.invite) on conflict do nothing;
    end if;
  elsif s.state = 'ended' then
    null;
  elsif what = 'ok' then
    if me = 'coach' then update live_sessions set coach_ok_at = coalesce(coach_ok_at, now()) where id = sid;
    else update live_sessions set client_ok_at = coalesce(client_ok_at, now()) where id = sid; end if;
  elsif what = 'headphones' then
    if me = 'coach' then update live_sessions set coach_headphones = flag where id = sid;
    else update live_sessions set client_headphones = flag where id = sid; end if;
  elsif what = 'listens' then
    if me = 'coach' then update live_sessions set coach_listens = flag where id = sid;
    else update live_sessions set client_listens = flag where id = sid; end if;
  elsif what = 'start' then
    if me = 'coach' and s.state = 'waiting' and s.coach_ok_at is not null and s.client_ok_at is not null then
      update live_sessions set state = 'live', started_at = coalesce(started_at, now()) where id = sid;
    end if;
  elsif what = 'pause' then
    if s.state = 'live' then update live_sessions set state = 'paused', paused_at = now() where id = sid; end if;
  elsif what = 'resume' then
    if s.state = 'paused' then
      update live_sessions set state = 'live', paused_at = null,
        paused_ms = paused_ms + greatest(0, floor(extract(epoch from (now() - coalesce(paused_at, now()))) * 1000)::bigint) where id = sid;
    end if;
  elsif what = 'end' then
    update live_sessions set state = 'ended', ended_at = now(), paused_at = null,
      paused_ms = paused_ms + (case when s.state = 'paused' then greatest(0, floor(extract(epoch from (now() - coalesce(s.paused_at, now()))) * 1000)::bigint) else 0 end)
      where id = sid;
  end if;
  select * into s from live_sessions where id = sid;
  return to_jsonb(s);
end $$;

-- Guards on the tables a visitor can add to.
create function public.first_numbers_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  new.got_at := now();
  if (select count(*) from first_numbers where got_at > now() - interval '1 hour') >= 300 then
    raise exception 'too many rows this hour';
  end if;
  return new;
end $$;

create function public.link_opens_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  new.at := now();
  if (select count(*) from link_opens where at > now() - interval '1 hour') >= 1000 then
    raise exception 'too many rows this hour';
  end if;
  return new;
end $$;

create function public.reports_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  new.got_at := now();
  if new.owner is null then
    if (select count(*) from reports where owner is null and got_at > now() - interval '1 hour') >= 100 then
      raise exception 'too many reports this hour';
    end if;
  elsif (select count(*) from reports where owner = new.owner and got_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many reports this hour';
  end if;
  return new;
end $$;

create function public.reg_touch() returns trigger language plpgsql set search_path to 'public' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- row security and policies
alter table public.account_setup enable row level security;
alter table public.admin_audit enable row level security;
alter table public.app_admins enable row level security;
alter table public.app_steps enable row level security;
alter table public.card_library enable row level security;
alter table public.coach_clients enable row level security;
alter table public.coach_notes enable row level security;
alter table public.coaches enable row level security;
alter table public.content_packs enable row level security;
alter table public.first_numbers enable row level security;
alter table public.games enable row level security;
alter table public.homework enable row level security;
alter table public.link_opens enable row level security;
alter table public.live_invites enable row level security;
alter table public.live_lines enable row level security;
alter table public.live_sessions enable row level security;
alter table public.plans enable row level security;
alter table public.player_entitlements enable row level security;
alter table public.reg_features enable row level security;
alter table public.reg_fields enable row level security;
alter table public.reg_flow_steps enable row level security;
alter table public.reg_links enable row level security;
alter table public.reg_modules enable row level security;
alter table public.reports enable row level security;
alter table public.save_failures enable row level security;

create policy "a person reads their own setup row" on public.account_setup for select to authenticated using ((user_id = auth.uid()));
create policy "admin reads steps" on public.app_steps for select to public using (is_admin());
create policy "anyone adds a step" on public.app_steps for insert to anon, authenticated with check (true);
create policy "admin adds cards" on public.card_library for insert to authenticated with check (is_admin());
create policy "admin changes cards" on public.card_library for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin removes cards" on public.card_library for delete to authenticated using (is_admin());
create policy "everyone reads cards" on public.card_library for select to anon, authenticated using (true);
create policy "the coach, the client and the admin read the tag" on public.coach_clients for select to authenticated using (((coach = auth.uid()) OR (client = auth.uid()) OR is_admin()));
create policy "coach reads own notes" on public.coach_notes for select to authenticated using ((((coach = auth.uid()) AND is_coach()) OR is_admin()));
create policy "coach removes own notes" on public.coach_notes for delete to authenticated using (((coach = auth.uid()) AND (is_coach() OR is_admin())));
create policy "coach writes own notes" on public.coach_notes for insert to authenticated with check (((coach = auth.uid()) AND (is_coach() OR is_admin())));
create policy "coach sees self" on public.coaches for select to public using ((user_id = auth.uid()));
create policy "read entitled packs" on public.content_packs for select to authenticated using ((is_admin() OR (EXISTS ( SELECT 1 FROM player_entitlements e WHERE ((e.user_id = auth.uid()) AND (e.pack = content_packs.pack))))));
create policy "anyone adds a first number" on public.first_numbers for insert to anon, authenticated with check (true);
create policy "the admin reads the first numbers" on public.first_numbers for select to authenticated using (is_admin());
create policy "admin adds game rows" on public.games for insert to authenticated with check (is_admin());
create policy "admin edits all games" on public.games for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads all games" on public.games for select to authenticated using (is_admin());
create policy "coach adds rows to shared games" on public.games for insert to authenticated with check ((share_with_coach AND is_my_player(owner) AND game_shared(owner)));
create policy "coach edits shared games" on public.games for update to authenticated using ((share_with_coach AND is_my_player(owner))) with check ((share_with_coach AND is_my_player(owner)));
create policy "coach reads shared games" on public.games for select to authenticated using ((share_with_coach AND is_my_player(owner)));
create policy "players own their games" on public.games for all to public using ((owner = auth.uid())) with check ((owner = auth.uid()));
create policy "client ticks own homework" on public.homework for update to authenticated using ((client = auth.uid())) with check ((client = auth.uid()));
create policy "coach gives homework to own clients" on public.homework for insert to authenticated with check (((coach = auth.uid()) AND (is_my_player(client) OR is_admin())));
create policy "coach or client reads homework" on public.homework for select to authenticated using (((coach = auth.uid()) OR (client = auth.uid()) OR is_admin()));
create policy "coach removes own homework" on public.homework for delete to authenticated using ((coach = auth.uid()));
create policy "anyone adds an open" on public.link_opens for insert to anon, authenticated with check (true);
create policy "the admin reads the opens" on public.link_opens for select to authenticated using (is_admin());
create policy "a coach reads own invites" on public.live_invites for select to authenticated using (((coach = auth.uid()) OR is_admin()));
create policy "a member adds own lines" on public.live_lines for insert to authenticated with check (((by = auth.uid()) AND live_can_write(session, side)));
create policy "the two members and the admin read the lines" on public.live_lines for select to authenticated using (live_member(session));
create policy "the two members and the admin read a session" on public.live_sessions for select to authenticated using (((coach = auth.uid()) OR (client = auth.uid()) OR is_admin()));
create policy "admin reads all plans" on public.plans for select to public using (is_admin());
create policy "coach reads shared plans" on public.plans for select to public using ((share_with_coach AND is_my_player(owner)));
create policy "players own their plan" on public.plans for all to public using ((owner = auth.uid())) with check ((owner = auth.uid()));
create policy "admin grants" on public.player_entitlements for insert to authenticated with check (is_admin());
create policy "admin revokes" on public.player_entitlements for delete to authenticated using (is_admin());
create policy "read own entitlements" on public.player_entitlements for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy "admin reads reg_features" on public.reg_features for select to authenticated using (is_admin());
create policy "admin writes reg_features" on public.reg_features for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads reg_fields" on public.reg_fields for select to authenticated using (is_admin());
create policy "admin writes reg_fields" on public.reg_fields for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads reg_flow_steps" on public.reg_flow_steps for select to authenticated using (is_admin());
create policy "admin writes reg_flow_steps" on public.reg_flow_steps for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads reg_links" on public.reg_links for select to authenticated using (is_admin());
create policy "admin writes reg_links" on public.reg_links for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin reads reg_modules" on public.reg_modules for select to authenticated using (is_admin());
create policy "admin writes reg_modules" on public.reg_modules for all to authenticated using (is_admin()) with check (is_admin());
create policy "a person adds their own report" on public.reports for insert to authenticated with check (((owner = auth.uid()) AND (status = 'open'::text) AND (fixed_at IS NULL)));
create policy "a person reads their own reports, the admin reads all" on public.reports for select to authenticated using (((owner = auth.uid()) OR is_admin()));
create policy "a visitor adds a report with no owner" on public.reports for insert to anon with check (((owner IS NULL) AND (status = 'open'::text) AND (fixed_at IS NULL)));
create policy "the admin marks a report fixed" on public.reports for update to authenticated using (is_admin()) with check (is_admin());
create policy "a player reports a failed save" on public.save_failures for insert to authenticated with check ((user_id = auth.uid()));
create policy "admin reads failed saves" on public.save_failures for select to authenticated using (is_admin());

-- ---------------------------------------------------------------- triggers
CREATE TRIGGER first_numbers_guard BEFORE INSERT ON public.first_numbers FOR EACH ROW EXECUTE FUNCTION first_numbers_guard();
CREATE TRIGGER link_opens_guard BEFORE INSERT ON public.link_opens FOR EACH ROW EXECUTE FUNCTION link_opens_guard();
CREATE TRIGGER reg_features_touch BEFORE UPDATE ON public.reg_features FOR EACH ROW EXECUTE FUNCTION reg_touch();
CREATE TRIGGER reg_fields_touch BEFORE UPDATE ON public.reg_fields FOR EACH ROW EXECUTE FUNCTION reg_touch();
CREATE TRIGGER reg_flow_steps_touch BEFORE UPDATE ON public.reg_flow_steps FOR EACH ROW EXECUTE FUNCTION reg_touch();
CREATE TRIGGER reg_links_touch BEFORE UPDATE ON public.reg_links FOR EACH ROW EXECUTE FUNCTION reg_touch();
CREATE TRIGGER reg_modules_touch BEFORE UPDATE ON public.reg_modules FOR EACH ROW EXECUTE FUNCTION reg_touch();
CREATE TRIGGER reports_guard BEFORE INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION reports_guard();

-- ---------------------------------------------------------------- who may touch what
-- A visitor is the role "anon"; a signed-in person is "authenticated". A table or function not named here is closed
-- to both (admin_audit and app_admins are reached only from inside the functions above).
revoke all on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.account_setup to authenticated;
grant insert, references, trigger, truncate on public.app_steps to anon;
grant insert, references, select, trigger, truncate on public.app_steps to authenticated;
grant select on public.card_library to anon;
grant delete, insert, select, update on public.card_library to authenticated;
grant select on public.coach_clients to authenticated;
grant delete, insert, select on public.coach_notes to authenticated;
grant select on public.coaches to authenticated;
grant select on public.content_packs to authenticated;
grant insert (id, secs, signed, taps, version) on public.first_numbers to anon, authenticated;
grant select on public.first_numbers to authenticated;
grant delete, insert, select, update on public.games to authenticated;
grant delete, insert, select on public.homework to authenticated;
grant update (done_at) on public.homework to authenticated;
grant insert (id, ref) on public.link_opens to anon, authenticated;
grant select on public.link_opens to authenticated;
grant select on public.live_invites to authenticated;
grant insert, select on public.live_lines to authenticated;
grant select on public.live_sessions to authenticated;
grant references, trigger, truncate on public.plans to anon;
grant delete, insert, references, select, trigger, truncate, update on public.plans to authenticated;
grant delete, insert, select on public.player_entitlements to authenticated;
grant delete, insert, select, update on public.reg_features, public.reg_fields, public.reg_flow_steps, public.reg_links, public.reg_modules to authenticated;
grant insert (app, browser, device, id, made_at, note, screen, shot, taps, type, version, width) on public.reports to anon, authenticated;
grant update (fixed_at, status) on public.reports to authenticated;
grant select on public.reports to authenticated;
grant insert, select on public.save_failures to authenticated;

grant execute on function
  public.admin_account(uuid, text), public.admin_audit_list(integer), public.admin_backup(), public.admin_founding(),
  public.admin_health(), public.admin_overview(), public.admin_set_coach(uuid, boolean), public.admin_set_pack(uuid, text, boolean),
  public.audit_write(text, uuid, text), public.confirm_pack(text), public.delete_my_account(), public.game_shared(uuid),
  public.is_admin(), public.is_coach(), public.is_my_player(uuid), public.live_can_write(uuid, text),
  public.live_invite_check(text), public.live_invite_make(text, text), public.live_invite_use(text), public.live_member(uuid),
  public.live_session_open(uuid), public.live_session_set(uuid, text, boolean), public.my_roles(), public.setup_finished(text)
  to authenticated;
grant execute on function public.live_invite_check(text) to anon;
