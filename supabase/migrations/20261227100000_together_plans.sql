-- SLAM the Game: one plan that two people edit from their own phones (run SLAM-GAME-ALL-1, order item 1).
-- APPLIED to the live database on Dec 27 2026, with Eli's yes. Add only: four tables, seven functions, one trigger. Undo: supabase/undo/20261227100000_together_plans.sql. It changes no table, no column, no rule and no
-- row that exists. It is safe to run two times. Until it runs, the game works as it does today (one game for one
-- account), and the screen "One plan, two phones" says that it waits.
--
-- The idea: each person has their own account. A plan that is shared is one row in together_plans. Its people are
-- in together_members. The plan itself is kept one part at a time in together_fields (one row for each part: pay,
-- spending, each list), so two people who change two different parts never write over each other. For one part,
-- the write that reaches the database last stays. The row keeps the value before it and who wrote that, so the
-- game can say "Sam changed Rent just now" and offer the earlier value back. Nothing is lost without a word.
--
-- Closed by default: a visitor has no right at all. A signed-in person only reads, and only the plans they are a
-- member of. Every write goes through a function below, and each function checks who is asking.
--
-- What it adds:
--   1. together_plans: one row for each shared plan (a name, who made it).
--   2. together_members: who is on a plan, with the name the others see.
--   3. together_invites: a one-time code a member gives to one person. It works for 7 days.
--   4. together_fields: the parts of the plan, each with who changed it last and the value before.
--   5. make_together, together_invite, join_together, together_put, leave_together, and is_together_member (the
--      row rules use it).

-- ---------- 1. plans ----------
create table if not exists public.together_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 40),
  made_by uuid references auth.users(id) on delete set null,
  made_at timestamptz not null default now()
);
alter table public.together_plans enable row level security;

-- ---------- 2. members ----------
create table if not exists public.together_members (
  plan_id uuid not null references public.together_plans (id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  joined_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);
create index if not exists together_members_user on public.together_members (user_id);
alter table public.together_members enable row level security;

-- ---------- 3. invites ----------
create table if not exists public.together_invites (
  code text primary key check (char_length(code) between 20 and 64),
  plan_id uuid not null references public.together_plans (id) on delete cascade,
  made_by uuid not null references auth.users(id) on delete cascade,
  made_at timestamptz not null default now(),
  used_by uuid references auth.users(id) on delete set null
);
alter table public.together_invites enable row level security;

-- ---------- 4. the parts of the plan ----------
create table if not exists public.together_fields (
  plan_id uuid not null references public.together_plans (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 120),
  value jsonb not null check (pg_column_size(value) < 120000),
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  prev jsonb,
  prev_by uuid references auth.users(id) on delete set null,
  prev_at timestamptz,
  primary key (plan_id, key)
);
create index if not exists together_fields_changed on public.together_fields (plan_id, changed_at);
alter table public.together_fields enable row level security;

-- Is the person asking a member of this plan? (security definer: the rules below call it without a loop of rules)
create or replace function public.is_together_member(p uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from together_members m where m.plan_id = p and m.user_id = auth.uid()) $$;
revoke all on function public.is_together_member(uuid) from public, anon;
grant execute on function public.is_together_member(uuid) to authenticated;

-- ---------- the grants and the row rules: read only, members only ----------
revoke all on public.together_plans from public, anon, authenticated;
revoke all on public.together_members from public, anon, authenticated;
revoke all on public.together_invites from public, anon, authenticated;
revoke all on public.together_fields from public, anon, authenticated;
grant select on public.together_plans to authenticated;
grant select on public.together_members to authenticated;
grant select on public.together_invites to authenticated;
grant select on public.together_fields to authenticated;

drop policy if exists "members read their shared plan" on public.together_plans;
create policy "members read their shared plan" on public.together_plans for select to authenticated using (public.is_together_member(id));
drop policy if exists "members read the members" on public.together_members;
create policy "members read the members" on public.together_members for select to authenticated using (public.is_together_member(plan_id));
drop policy if exists "a member reads the invites they made" on public.together_invites;
create policy "a member reads the invites they made" on public.together_invites for select to authenticated
  using (made_by = auth.uid() and public.is_together_member(plan_id));
drop policy if exists "members read the parts" on public.together_fields;
create policy "members read the parts" on public.together_fields for select to authenticated using (public.is_together_member(plan_id));

-- ---------- 5. the functions: every write ----------
-- Make a shared plan and be its first member. At most 5 shared plans for one person.
create or replace function public.make_together(name_in text, my_name text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  p uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  if (select count(*) from together_members where user_id = me) >= 5 then raise exception 'too many shared plans'; end if;
  insert into together_plans (name, made_by) values (left(coalesce(name_in, ''), 40), me) returning id into p;
  insert into together_members (plan_id, user_id, name) values (p, me, left(coalesce(my_name, ''), 40));
  return p;
end $$;
revoke all on function public.make_together(text, text) from public, anon;
grant execute on function public.make_together(text, text) to authenticated;

-- A member makes a one-time code for one more person. At most 10 open codes for one plan.
create or replace function public.together_invite(p uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  c text;
begin
  if me is null then raise exception 'sign in first'; end if;
  if not exists (select 1 from together_members where plan_id = p and user_id = me) then raise exception 'not your plan'; end if;
  delete from together_invites where plan_id = p and used_by is null and made_at < now() - interval '7 days';
  if (select count(*) from together_invites where plan_id = p and used_by is null) >= 10 then raise exception 'too many open codes'; end if;
  c := replace(gen_random_uuid()::text, '-', '');
  insert into together_invites (code, plan_id, made_by) values (c, p, me);
  return c;
end $$;
revoke all on function public.together_invite(uuid) from public, anon;
grant execute on function public.together_invite(uuid) to authenticated;

-- Join with a code: one use per code, 7 days, at most 6 people on one plan. Returns the plan id.
create or replace function public.join_together(code_in text, my_name text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  p uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  select plan_id into p from together_invites
    where code = code_in and used_by is null and made_at > now() - interval '7 days' for update;
  if p is null then raise exception 'this code is used, too old or unknown'; end if;
  if exists (select 1 from together_members where plan_id = p and user_id = me) then return p; end if;
  if (select count(*) from together_members where plan_id = p) >= 6 then raise exception 'this plan is full'; end if;
  if (select count(*) from together_members where user_id = me) >= 5 then raise exception 'too many shared plans'; end if;
  update together_invites set used_by = me where code = code_in;
  insert into together_members (plan_id, user_id, name) values (p, me, left(coalesce(my_name, ''), 40));
  return p;
end $$;
revoke all on function public.join_together(text, text) from public, anon;
grant execute on function public.join_together(text, text) to authenticated;

-- Write parts of the plan. "changes" is one JSON object: the name of each part and its new value. A part whose value
-- did not change is left alone, so its "changed by" stays true. A part that changed keeps the value before it.
-- At most 400 parts for one plan, and 120,000 bytes for one part (the table's own check).
create or replace function public.together_put(p uuid, changes jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  k text;
  v jsonb;
  t timestamptz := clock_timestamp();
begin
  if me is null then raise exception 'sign in first'; end if;
  if not exists (select 1 from together_members where plan_id = p and user_id = me) then raise exception 'not your plan'; end if;
  if changes is null or jsonb_typeof(changes) <> 'object' then raise exception 'changes must be one object'; end if;
  for k, v in select * from jsonb_each(changes) loop
    insert into together_fields as f (plan_id, key, value, changed_by, changed_at) values (p, k, v, me, t)
    on conflict (plan_id, key) do update
      set prev = f.value, prev_by = f.changed_by, prev_at = f.changed_at, value = excluded.value, changed_by = me, changed_at = t
      where f.value is distinct from excluded.value;
  end loop;
  if (select count(*) from together_fields where plan_id = p) > 400 then raise exception 'too many parts in one plan'; end if;
  return t;
end $$;
revoke all on function public.together_put(uuid, jsonb) from public, anon;
grant execute on function public.together_put(uuid, jsonb) to authenticated;

-- Leave a plan. Each person keeps the copy that is in their own game. When the last person leaves, the shared
-- plan and its parts are removed (the trigger below does it, also when an account is deleted).
create or replace function public.leave_together(p uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  delete from together_members where plan_id = p and user_id = auth.uid();
end $$;
revoke all on function public.leave_together(uuid) from public, anon;
grant execute on function public.leave_together(uuid) to authenticated;

create or replace function public.together_last_member() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from together_members where plan_id = old.plan_id) then
    delete from together_plans where id = old.plan_id;
  end if;
  return null;
end $$;
revoke all on function public.together_last_member() from public, anon, authenticated;
drop trigger if exists together_last_member on public.together_members;
create trigger together_last_member after delete on public.together_members for each row execute function public.together_last_member();
