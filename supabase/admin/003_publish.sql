-- SLAM the Game: publish, undo, history, ideas and charts for the admin app (the repository slam-admin).
-- NOT APPLIED. Paste the whole file in the Supabase SQL Editor (the same project as the game's sign-in) and
-- press Run. It is safe to run two times. It needs supabase/admin/001_registry.sql first (the reg_ tables).
--
-- THE IDEA: the reg_ tables are the DRAFT. The admin app changes them at any time and no player sees it.
-- "Publish" copies the draft into one row of reg_releases and marks that row live. The game reads only the
-- live row, through the function reg_live(). "Undo" marks an older row live again.
--
-- WHAT IT ADDS
--   reg_fields.admin_label, admin_help   words the admin wrote. The seed never changes them.
--   reg_releases                         one row for each publish. One row is live.
--   reg_history                          one row for each change of an admin column (who sees it: the admin).
--   reg_ideas                            the idea inbox.
--   reg_charts                           the charts the admin made (kind, numbers, place, order).
--   reg_places                           the order of the tabs, and of the areas in each tab.
--   reg_publish(note), reg_set_live(id), reg_restore_draft(id), reg_changes(), reg_snapshot(), reg_live_build()
--   reg_live(), reg_live_v()             the ONLY parts a player can call: the live layout, and its number.
--
-- WHO CAN DO WHAT
--   a visitor and a signed-in account: call reg_live() and reg_live_v(). reg_live() returns ids, on or off, order, place and the
--   admin's words. It returns no note, no history and no idea.
--   the admin (is_admin()): read and write the new tables, like the tables of 001.
--   the admin app connects as the database owner, so it can call the other functions. Nobody else can.

-- ---------- 1. the admin's own words on a field ----------
alter table public.reg_fields add column if not exists admin_label text;
alter table public.reg_fields add column if not exists admin_help text;

-- ---------- 2. the new tables ----------
create table if not exists public.reg_releases (
  id       bigint generated always as identity primary key,
  made_at  timestamptz not null default now(),
  note     text,
  is_live  boolean not null default false,
  snapshot jsonb not null,                  -- every admin column of the draft, to compare and to restore
  live     jsonb not null                   -- the small copy that reg_live() gives to the game
);
create unique index if not exists reg_releases_one_live on public.reg_releases ((true)) where is_live;

create table if not exists public.reg_history (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  tbl     text not null,
  row_id  text not null,
  col     text not null,
  was     text,
  is_now  text
);
create index if not exists reg_history_at on public.reg_history (at desc);

create table if not exists public.reg_ideas (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 200),
  note       text,
  module_id  text references public.reg_modules (id) on delete set null,
  status     text not null default 'new' check (status in ('new', 'next', 'building', 'done', 'dropped')),
  sort_order int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reg_charts (
  id             text primary key default gen_random_uuid()::text,
  title          text not null check (char_length(title) between 1 and 200),
  kind           text not null default 'number' check (kind in ('number', 'bar', 'line', 'donut', 'progress')),
  field_ids      jsonb not null default '[]'::jsonb,     -- the numbers it shows (ids of reg_fields)
  sort_order     int,
  enabled        boolean not null default false,          -- a new chart starts off
  placement_tab  text,
  placement_area text,
  admin_note     text,
  updated_at     timestamptz not null default now()
);

create table if not exists public.reg_places (
  tab        text not null,
  area       text not null default '',                  -- '' is the row of the tab itself
  sort_order int,
  enabled    boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (tab, area)
);

-- ---------- 3. updated_at follows each change (reg_touch is in 001) ----------
drop trigger if exists reg_ideas_touch on public.reg_ideas;
create trigger reg_ideas_touch before update on public.reg_ideas for each row execute function public.reg_touch();
drop trigger if exists reg_charts_touch on public.reg_charts;
create trigger reg_charts_touch before update on public.reg_charts for each row execute function public.reg_touch();
drop trigger if exists reg_places_touch on public.reg_places;
create trigger reg_places_touch before update on public.reg_places for each row execute function public.reg_touch();

-- ---------- 4. the history: one row for each admin column that changed ----------
create or replace function public.reg_log() returns trigger language plpgsql security definer set search_path = public as $$
declare
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
  k text;
begin
  foreach k in array array['enabled', 'sort_order', 'placement_tab', 'placement_area', 'status', 'admin_note',
                           'module_id', 'admin_label', 'admin_help', 'title', 'kind', 'field_ids'] loop
    if (o -> k) is distinct from (n -> k) then
      insert into reg_history (tbl, row_id, col, was, is_now) values (tg_table_name, coalesce(n ->> 'id', (n ->> 'tab') || ' / ' || (n ->> 'area')), k, o ->> k, n ->> k);
    end if;
  end loop;
  return new;
end $$;
revoke all on function public.reg_log() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['reg_modules', 'reg_flow_steps', 'reg_features', 'reg_fields', 'reg_charts', 'reg_places'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_log', t);
    execute format('create trigger %I after update on public.%I for each row execute function public.reg_log()', t || '_log', t);
  end loop;
end $$;

-- ---------- 5. the grants and the row rules: the admin only (the pattern of 001) ----------
do $$
declare t text;
begin
  foreach t in array array['reg_releases', 'reg_history', 'reg_ideas', 'reg_charts', 'reg_places'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', 'admin reads ' || t, t);
    execute format('create policy %I on public.%I for select to authenticated using (is_admin())', 'admin reads ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'admin writes ' || t, t);
    execute format('create policy %I on public.%I for all to authenticated using (is_admin()) with check (is_admin())', 'admin writes ' || t, t);
  end loop;
end $$;

-- ---------- 6. the draft as one JSON value (every admin column) ----------
create or replace function public.reg_snapshot() returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'modules', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'enabled', enabled, 'sort_order', sort_order,
        'placement_tab', placement_tab, 'placement_area', placement_area, 'status', status, 'admin_note', admin_note) order by id)
      from reg_modules), '[]'::jsonb),
    'flow_steps', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'enabled', enabled, 'sort_order', sort_order) order by id)
      from reg_flow_steps), '[]'::jsonb),
    'features', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'enabled', enabled, 'sort_order', sort_order, 'status', status) order by id)
      from reg_features), '[]'::jsonb),
    'fields', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'enabled', enabled, 'sort_order', sort_order,
        'placement_tab', placement_tab, 'placement_area', placement_area, 'status', status, 'module_id', module_id,
        'admin_label', admin_label, 'admin_help', admin_help) order by id)
      from reg_fields), '[]'::jsonb),
    'charts', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'kind', kind, 'field_ids', field_ids,
        'enabled', enabled, 'sort_order', sort_order, 'placement_tab', placement_tab, 'placement_area', placement_area) order by id)
      from reg_charts), '[]'::jsonb),
    'places', coalesce((select jsonb_agg(jsonb_build_object('id', tab || ' / ' || area, 'tab', tab, 'area', area,
        'enabled', enabled, 'sort_order', sort_order) order by tab, area)
      from reg_places), '[]'::jsonb)
  )
$$;
revoke all on function public.reg_snapshot() from public, anon, authenticated;

-- ---------- 7. the small copy for the game ----------
-- modules: each module with on or off, order, place and its screens. fields_off: the ids of the fields that are off.
-- setup_order: the setup questions that are on, in order. place: where each field that is on goes. text: the admin's
-- words. charts: the charts that are on. places: the order of the tabs and of the areas.
create or replace function public.reg_live_build() returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'modules', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'on', enabled, 'ord', sort_order,
        'tab', placement_tab, 'area', placement_area, 'screens', screen_ids) order by sort_order nulls last, id)
      from reg_modules), '[]'::jsonb),
    'fields_off', coalesce((select jsonb_agg(id order by id) from reg_fields where not enabled), '[]'::jsonb),
    'setup_order', coalesce((select jsonb_agg(id order by sort_order nulls last, id) from reg_fields
      where enabled and "when" ->> 'stage' = 'setup' and coalesce(what, '') <> 'computed'), '[]'::jsonb),
    'place', coalesce((select jsonb_object_agg(id, jsonb_build_object('tab', placement_tab, 'area', placement_area, 'ord', sort_order))
      from reg_fields where enabled), '{}'::jsonb),
    'text', coalesce((select jsonb_object_agg(id, jsonb_strip_nulls(jsonb_build_object('label', admin_label, 'help', admin_help)))
      from reg_fields where admin_label is not null or admin_help is not null), '{}'::jsonb),
    'charts', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'kind', kind, 'fields', field_ids,
        'tab', placement_tab, 'area', placement_area) order by sort_order nulls last, id)
      from reg_charts where enabled), '[]'::jsonb),
    'places', coalesce((select jsonb_agg(jsonb_build_object('tab', tab, 'area', area, 'on', enabled, 'ord', sort_order)
        order by sort_order nulls last, tab, area)
      from reg_places), '[]'::jsonb)
  )
$$;
revoke all on function public.reg_live_build() from public, anon, authenticated;

-- ---------- 8. publish, undo, restore ----------
-- Publish: the draft becomes the live layout. It returns the number of the new release.
create or replace function public.reg_publish(p_note text default null) returns bigint language plpgsql set search_path = public as $$
declare v bigint;
begin
  update reg_releases set is_live = false where is_live;
  insert into reg_releases (note, is_live, snapshot, live)
    values (nullif(btrim(p_note), ''), true, reg_snapshot(), reg_live_build())
    returning id into v;
  return v;
end $$;
revoke all on function public.reg_publish(text) from public, anon, authenticated;

-- Undo: an older release becomes the live layout again. The draft does not change.
create or replace function public.reg_set_live(p_id bigint) returns bigint language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from reg_releases where id = p_id) then
    raise exception 'no release with the number %', p_id;
  end if;
  update reg_releases set is_live = false where is_live and id <> p_id;
  update reg_releases set is_live = true where id = p_id;
  return p_id;
end $$;
revoke all on function public.reg_set_live(bigint) from public, anon, authenticated;

-- Restore: the draft goes back to what a release had (on or off, order, place, status, words). Charts made
-- later stay; a chart of the release that still exists gets its old values.
create or replace function public.reg_restore_draft(p_id bigint) returns bigint language plpgsql set search_path = public as $$
declare s jsonb;
begin
  select snapshot into s from reg_releases where id = p_id;
  if s is null then
    raise exception 'no release with the number %', p_id;
  end if;
  update reg_modules t set enabled = v.enabled, sort_order = v.sort_order, placement_tab = v.placement_tab,
      placement_area = v.placement_area, status = v.status, admin_note = v.admin_note, updated_at = now()
    from jsonb_to_recordset(s -> 'modules') as v(id text, enabled boolean, sort_order int, placement_tab text,
      placement_area text, status text, admin_note text)
    where t.id = v.id;
  update reg_flow_steps t set enabled = v.enabled, sort_order = v.sort_order, updated_at = now()
    from jsonb_to_recordset(s -> 'flow_steps') as v(id text, enabled boolean, sort_order int)
    where t.id = v.id;
  update reg_features t set enabled = v.enabled, sort_order = v.sort_order, status = v.status, updated_at = now()
    from jsonb_to_recordset(s -> 'features') as v(id text, enabled boolean, sort_order int, status text)
    where t.id = v.id;
  update reg_fields t set enabled = v.enabled, sort_order = v.sort_order, placement_tab = v.placement_tab,
      placement_area = v.placement_area, status = v.status, admin_label = v.admin_label, admin_help = v.admin_help,
      module_id = (select m.id from reg_modules m where m.id = v.module_id), updated_at = now()
    from jsonb_to_recordset(s -> 'fields') as v(id text, enabled boolean, sort_order int, placement_tab text,
      placement_area text, status text, module_id text, admin_label text, admin_help text)
    where t.id = v.id;
  update reg_charts t set title = v.title, kind = v.kind, field_ids = v.field_ids, enabled = v.enabled,
      sort_order = v.sort_order, placement_tab = v.placement_tab, placement_area = v.placement_area, updated_at = now()
    from jsonb_to_recordset(coalesce(s -> 'charts', '[]'::jsonb)) as v(id text, title text, kind text, field_ids jsonb,
      enabled boolean, sort_order int, placement_tab text, placement_area text)
    where t.id = v.id;
  insert into reg_places (tab, area, enabled, sort_order)
    select v.tab, v.area, v.enabled, v.sort_order
    from jsonb_to_recordset(coalesce(s -> 'places', '[]'::jsonb)) as v(tab text, area text, enabled boolean, sort_order int)
    on conflict (tab, area) do update set enabled = excluded.enabled, sort_order = excluded.sort_order, updated_at = now();
  return p_id;
end $$;
revoke all on function public.reg_restore_draft(bigint) from public, anon, authenticated;

-- ---------- 9. what Publish would change: the draft against the live release ----------
create or replace function public.reg_changes() returns table (tbl text, row_id text, col text, was text, is_now text)
language sql stable set search_path = public as $$
  with live as (select snapshot as s from reg_releases where is_live),
  old as (
    select t.key as tbl, r.value ->> 'id' as id, r.value as val
    from live, jsonb_each(live.s) as t, jsonb_array_elements(t.value) as r
  ),
  cur as (
    select t.key as tbl, r.value ->> 'id' as id, r.value as val
    from jsonb_each(reg_snapshot()) as t, jsonb_array_elements(t.value) as r
  )
  select c.tbl, c.id, k.key, o.val ->> k.key, c.val ->> k.key
  from cur c join old o on o.tbl = c.tbl and o.id = c.id
  cross join lateral jsonb_each(c.val) as k
  where (o.val -> k.key) is distinct from k.value
  union all
  select c.tbl, c.id, 'new', null, 'added'
  from cur c left join old o on o.tbl = c.tbl and o.id = c.id
  where o.id is null and exists (select 1 from live)
  union all
  select o.tbl, o.id, 'gone', 'removed', null
  from old o left join cur c on o.tbl = c.tbl and o.id = c.id
  where c.id is null
$$;
revoke all on function public.reg_changes() from public, anon, authenticated;

-- ---------- 10. the game reads the live layout ----------
-- It returns null when nothing is published. The game then draws its built-in layout, as today.
create or replace function public.reg_live() returns jsonb language sql stable security definer set search_path = public as $$
  select live || jsonb_build_object('v', id, 'at', made_at) from reg_releases where is_live
$$;
revoke all on function public.reg_live() from public;
grant execute on function public.reg_live() to anon, authenticated;

-- The number of the live release, or null. The game asks for this first and gets the whole layout only when
-- the number is new.
create or replace function public.reg_live_v() returns bigint language sql stable security definer set search_path = public as $$
  select id from reg_releases where is_live
$$;
revoke all on function public.reg_live_v() from public;
grant execute on function public.reg_live_v() to anon, authenticated;

-- ---------- 11. check (read only) ----------
--   select reg_publish('first');            -- 1
--   select reg_live() -> 'v';               -- 1
--   select count(*) from reg_changes();     -- 0 right after a publish
--   select count(*) from reg_history;       -- goes up when the admin app changes a row
