-- The admin's funnel view (SLAM-LADDER-1, Run 8, 2026-12-19). One function, for the admin only: the counts of the
-- funnel for the last N days (null: all time), grouped three ways. It returns counts and names of steps, items and
-- partner links, never an id of a device or a person. The page works out the drop-off from these (js/math/funnel.js).
create function public.admin_funnel(days int default null) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare since timestamptz := case when days is null then '-infinity'::timestamptz else now() - make_interval(days => days) end;
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'steps', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select step, count(distinct anonymous_id)::int as people, count(*)::int as events from funnel_events where created_at > since group by step) x),
    'items', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select step, item, count(distinct anonymous_id)::int as people from funnel_events where created_at > since and item is not null group by step, item) x),
    'refs', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select ref, step, count(distinct anonymous_id)::int as people from funnel_events where created_at > since and ref is not null group by ref, step) x),
    'emails', (select count(*)::int from email_list where consent_at > since),
    'calls', (select count(*)::int from call_requests where created_at > since));
end $$;
revoke all on function public.admin_funnel(int) from public, anon;
grant execute on function public.admin_funnel(int) to authenticated;
