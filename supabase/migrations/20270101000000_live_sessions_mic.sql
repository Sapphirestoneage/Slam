-- SLAM the Game: Live Session Mode, the two parts that the live database did not have yet.
-- NOT APPLIED yet (Jan 1 2027). Eli said yes on Dec 31 2026, the database asked him to confirm on his screen, and
-- no answer came. Nothing changed. Run this file, and NOT the first file a second time.
-- Why a new file and not a second run of 20261125210000_live_sessions.sql: two later files changed functions
-- that the first file makes. 20261125230000_ux_roles_rls.sql made live_session_open stricter (the shared-game
-- path is for the admin only), and 20261212110000_passes.sql gave live_invite_make its limit of 40 links a day.
-- A second run of the first file would put the older, looser copies back. This file adds only what was missing:
--   1. the two columns for the microphone step
--   2. "Delete this transcript": the right to remove lines, and its rule
--   3. live_session_set with the step 'mic' (the body of the first file, with the search path pinned as 20261212100000_doors.sql asks)
-- It is safe to run two times. Undo: supabase/undo/20270101000000_live_sessions_mic.sql

alter table public.live_sessions add column if not exists coach_mic boolean;
alter table public.live_sessions add column if not exists client_mic boolean;

grant delete on public.live_lines to authenticated;
drop policy if exists "the two members delete the lines" on public.live_lines;
create policy "the two members delete the lines" on public.live_lines for delete to authenticated
  using (exists (select 1 from live_sessions s where s.id = session and s.state = 'ended'
                 and (s.coach = auth.uid() or s.client = auth.uid())));

create or replace function public.live_session_set(sid uuid, what text, flag boolean default null) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s live_sessions; me text;
begin
  select * into s from live_sessions where id = sid for update;
  if not found then raise exception 'no such session'; end if;
  if s.coach = auth.uid() then me := 'coach'; elsif s.client = auth.uid() then me := 'client'; else raise exception 'not a member'; end if;
  if what not in ('seen', 'ok', 'headphones', 'listens', 'mic', 'start', 'pause', 'resume', 'end') then raise exception 'unknown step'; end if;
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
  elsif what = 'mic' then
    if me = 'coach' then update live_sessions set coach_mic = flag where id = sid;
    else update live_sessions set client_mic = flag where id = sid; end if;
  elsif what = 'start' then
    if me = 'coach' and s.state = 'waiting' and s.coach_ok_at is not null and s.client_ok_at is not null
       and (flag is true or (s.client_headphones is not null and (s.client_mic is not null or s.client_listens is false))) then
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
revoke all on function public.live_session_set(uuid, text, boolean) from public, anon;
grant execute on function public.live_session_set(uuid, text, boolean) to authenticated;
