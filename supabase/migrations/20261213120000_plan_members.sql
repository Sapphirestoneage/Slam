-- Three or more people on one plan (ticket 17). The plan stays one row, its owner's. The owner adds people by email;
-- each signs in with their own account and reads and changes the same plan.
-- Add only: one table, five functions, two rules and one trigger on plans. Undo: supabase/undo/20261213120000_plan_members.sql.
create table if not exists public.plan_members (
  plan uuid not null references public.plans(owner) on delete cascade,
  email text not null check (char_length(email) between 3 and 200 and email = lower(email)),
  name text not null default '' check (char_length(name) <= 60),
  member uuid references auth.users(id) on delete cascade,
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  primary key (plan, email)
);
create index if not exists plan_members_member on public.plan_members (member);
alter table public.plan_members enable row level security;
revoke all on public.plan_members from public, anon, authenticated;
grant select, insert, delete on public.plan_members to authenticated;
grant update (name) on public.plan_members to authenticated;

drop policy if exists "the owner adds people to the plan" on public.plan_members;
create policy "the owner adds people to the plan" on public.plan_members for insert to authenticated
  with check (plan = auth.uid() and member is null and joined_at is null);
drop policy if exists "the owner and each person read the list" on public.plan_members;
create policy "the owner and each person read the list" on public.plan_members for select to authenticated
  using (plan = auth.uid() or member = auth.uid());
drop policy if exists "the owner renames a person" on public.plan_members;
create policy "the owner renames a person" on public.plan_members for update to authenticated
  using (plan = auth.uid()) with check (plan = auth.uid());
drop policy if exists "the owner removes a person, a person leaves" on public.plan_members;
create policy "the owner removes a person, a person leaves" on public.plan_members for delete to authenticated
  using (plan = auth.uid() or member = auth.uid());

-- At most 8 people added to one plan.
create or replace function public.plan_members_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.invited_at := now();
  if (select count(*) from plan_members where plan = new.plan) >= 8 then raise exception 'too many people on one plan'; end if;
  return new;
end $$;
revoke execute on function public.plan_members_guard() from public, anon, authenticated;
drop trigger if exists plan_members_guard on public.plan_members;
create trigger plan_members_guard before insert on public.plan_members for each row execute function public.plan_members_guard();

-- Am I one of the people on this plan?
create or replace function public.plan_member(o uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from plan_members where plan = o and member = auth.uid()) $$;
revoke execute on function public.plan_member(uuid) from public, anon;
grant execute on function public.plan_member(uuid) to authenticated;

-- Which plan am I on, and who has asked me onto theirs? Only a confirmed email counts. Being added to a plan does
-- nothing until the person says yes (join_plan), so nobody is moved onto a plan without knowing.
create or replace function public.my_plan() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  mail text;
begin
  if me is null then raise exception 'sign in first'; end if;
  select lower(email) into mail from auth.users where id = me and email_confirmed_at is not null;
  return jsonb_build_object(
    'on', (select plan from plan_members where member = me order by joined_at limit 1),
    'asked', (select coalesce(jsonb_agg(jsonb_build_object('plan', m.plan, 'by', u.email)), '[]'::jsonb)
      from plan_members m join auth.users u on u.id = m.plan where m.email = mail and m.member is null and m.plan <> me));
end $$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

create or replace function public.join_plan(o uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  mail text;
  n int;
begin
  if me is null then raise exception 'sign in first'; end if;
  select lower(email) into mail from auth.users where id = me and email_confirmed_at is not null;
  update plan_members set member = me, joined_at = now() where plan = o and email = mail and member is null and plan <> me;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.join_plan(uuid) from public, anon;
grant execute on function public.join_plan(uuid) to authenticated;

-- The people on a plan read it and change it. A plan that is not shared with the coach is open to them too.
create or replace function public.plan_open_to_me(o uuid, shared boolean) returns boolean
language sql stable security definer set search_path = public, pg_temp as
$$ select o = auth.uid() or coalesce(shared, false) or plan_member(o) $$;
drop policy if exists "the people on a plan read it" on public.plans;
create policy "the people on a plan read it" on public.plans for select to authenticated using (plan_member(owner));
drop policy if exists "the people on a plan change it" on public.plans;
create policy "the people on a plan change it" on public.plans for update to authenticated
  using (plan_member(owner)) with check (plan_member(owner));

-- A plan keeps its owner, and only its owner turns sharing with the coach on or off.
create or replace function public.plans_keep_owner() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.owner is distinct from old.owner then raise exception 'a plan keeps its owner'; end if;
  if new.share_with_coach is distinct from old.share_with_coach and auth.uid() is not null and auth.uid() <> old.owner then
    raise exception 'only the owner of a plan turns sharing on or off';
  end if;
  return new;
end $$;
revoke execute on function public.plans_keep_owner() from public, anon, authenticated;
drop trigger if exists plans_keep_owner on public.plans;
create trigger plans_keep_owner before update on public.plans for each row execute function public.plans_keep_owner();
