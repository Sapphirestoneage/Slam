-- Limits on the two things a coach account can run again and again: the AI pass (each one costs money at the
-- AI service) and new invite links. A coach who works normally never meets either limit. An account that was
-- taken over, or a page stuck in a loop, stops here.
-- NOT yet applied to the live database: it waits for the owner's yes (SECURITY.md, "What waits for the owner").

-- 1. The count of AI passes. Closed to everyone: only the function below writes it, and nobody reads it.
create table public.ai_passes (
  id bigint generated always as identity primary key,
  who uuid not null references auth.users (id) on delete cascade,
  session uuid,
  at timestamptz not null default now()
);
create index ai_passes_who_at on public.ai_passes (who, at);
alter table public.ai_passes enable row level security;
revoke all on public.ai_passes from public, anon, authenticated;

-- 2. The edge function live-ai-pass calls this, as the coach, before it asks the AI service.
--    It answers {ok: true, left: n} and counts the pass, or {ok: false, wait: 'hour' | 'day'} and counts nothing.
create function public.ai_pass_start(sid uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); in_hour int; in_day int;
  per_hour constant int := 6; per_day constant int := 20;
begin
  if me is null then raise exception 'sign in first'; end if;
  if not (is_coach() or is_admin()) then raise exception 'coach or admin only'; end if;
  -- one count at a time for one person, so two passes sent together cannot both slip under the limit
  perform pg_advisory_xact_lock(hashtext('ai_pass:' || me::text));
  select count(*) filter (where at > now() - interval '1 hour'), count(*) into in_hour, in_day
    from ai_passes where who = me and at > now() - interval '1 day';
  if in_day >= per_day then return jsonb_build_object('ok', false, 'wait', 'day'); end if;
  if in_hour >= per_hour then return jsonb_build_object('ok', false, 'wait', 'hour'); end if;
  insert into ai_passes (who, session) values (me, sid);
  delete from ai_passes where at < now() - interval '30 days';
  return jsonb_build_object('ok', true, 'left', per_day - in_day - 1);
end $$;
revoke execute on function public.ai_pass_start(uuid) from public, anon;
grant execute on function public.ai_pass_start(uuid) to authenticated;

-- 3. New invite links: at most 40 in a day for one coach.
create or replace function public.live_invite_make(client_name text default '', coach_name text default '') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r live_invites;
begin
  if not (is_coach() or is_admin()) then raise exception 'coach or admin only'; end if;
  if (select count(*) from live_invites where coach = auth.uid() and made_at > now() - interval '1 day') >= 40 then
    raise exception 'too many invite links today';
  end if;
  insert into live_invites (token, coach, coach_name, client_name)
  values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), auth.uid(),
          left(coalesce(coach_name, ''), 60), left(coalesce(client_name, ''), 60))
  returning * into r;
  return jsonb_build_object('id', r.id, 'token', r.token, 'client_name', r.client_name, 'made_at', r.made_at, 'expires_at', r.expires_at);
end $$;
