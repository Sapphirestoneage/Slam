-- Private by default (ticket 14). A new plan is not shared with the coach until its owner turns coach on.
-- People sharing today stay shared: no row is changed here. Add only: one default, one function-backed rule, two
-- functions. Undo: supabase/undo/20261213100000_private_by_default.sql. Safe to run twice.

-- 1. A new row starts private. (Rows that exist keep the value they have.)
alter table public.plans alter column share_with_coach set default false;

-- 2. A plan that is not shared is read by its owner alone: not by a coach, and not by the admin either.
--    A restrictive rule narrows every other rule on the table; the older rules stay as they are.
create or replace function public.plan_open_to_me(o uuid, shared boolean) returns boolean
language sql stable security definer set search_path = public, pg_temp as
$$ select o = auth.uid() or coalesce(shared, false) $$;
revoke execute on function public.plan_open_to_me(uuid, boolean) from public, anon;
grant execute on function public.plan_open_to_me(uuid, boolean) to authenticated;
drop policy if exists "a plan that is not shared is its owner's alone" on public.plans;
create policy "a plan that is not shared is its owner's alone" on public.plans as restrictive for select
  using (plan_open_to_me(owner, share_with_coach));

-- 3. What the coach sees before coach is on: that the person signed up and when, how far they got and where they
--    stopped. No amounts, no debts, no accounts. The admin sees everyone; a coach sees their own clients.
create or replace function public.plan_progress()
returns table (owner uuid, email text, signed_up timestamptz, updated_at timestamptz, shared boolean, answered int, stopped_at text, revealed boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.owner, u.email::text, u.created_at, p.updated_at, p.share_with_coach,
    (select count(*)::int from jsonb_object_keys(case when jsonb_typeof(p.data -> 'a') = 'object' then p.data -> 'a' else '{}'::jsonb end)),
    left(p.data ->> 'stop', 40), coalesce(p.data -> 'revealed' = 'true'::jsonb, false)
  from plans p join auth.users u on u.id = p.owner
  where is_admin() or is_my_player(p.owner)
$$;
revoke execute on function public.plan_progress() from public, anon;
grant execute on function public.plan_progress() to authenticated;

-- 4. What brought people here and how money feels: totals across everyone, for the admin. Never one person's answer.
create or replace function public.admin_wants_totals() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'people', (select count(*) from plans),
    'why', (select coalesce(jsonb_object_agg(w, n), '{}'::jsonb) from (
      select w, count(*) as n from plans,
        jsonb_array_elements_text(case when jsonb_typeof(data -> 'a' -> 'why') = 'array' then data -> 'a' -> 'why' else '[]'::jsonb end) as w
      group by w) t),
    'feel', (select coalesce(jsonb_object_agg(f, n), '{}'::jsonb) from (
      select data -> 'a' ->> 'feel' as f, count(*) as n from plans where data -> 'a' ->> 'feel' is not null group by 1) t));
end $$;
revoke execute on function public.admin_wants_totals() from public, anon;
grant execute on function public.admin_wants_totals() to authenticated;
