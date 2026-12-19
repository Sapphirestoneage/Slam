-- The tools page's "Most used" (SLAM-TOOLS-1, Part A, 2026-12-19). One read-only function, open to everyone: how
-- many times each tool was opened, or each quiz started (SLAM-TOOLS-2), in the last N days (30 unless asked; 1 to 90). It returns the short code of a
-- tool and a count, and nothing else: no id of a device or a person, no partner word, no time. The page picks
-- six from these (js/math/mostused.js). The rows themselves stay readable by the admin only.
create function public.tool_counts(days int default 30) returns table (item text, opens int) language sql stable security definer set search_path = public, pg_temp as $$
  select e.item, count(*)::int as opens
  from funnel_events e
  where e.step in ('tool_opened', 'quiz_started') and e.item is not null
    and e.created_at > now() - make_interval(days => least(greatest(coalesce(days, 30), 1), 90))
  group by e.item order by opens desc, e.item limit 100
$$;
revoke all on function public.tool_counts(int) from public;
grant execute on function public.tool_counts(int) to anon, authenticated;
