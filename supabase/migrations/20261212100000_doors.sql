-- Doors that were open a crack (the permissions audit of 2026-12-12, SECURITY.md). Nothing here changes what a
-- screen can do today; each part closes something no screen uses. test/doors.test.js tries every one of them.
-- Safe to run twice.

-- 1. A table gives a visitor and a signed-in person only what a screen uses.
--    Supabase hands a new table every right. plans and app_steps kept three that nothing uses: TRUNCATE (which
--    ignores row security: it empties the table for everyone), TRIGGER and REFERENCES.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;

-- 2. From now on a new table or function is closed until a migration opens it, so the next one cannot repeat part 1
--    or leave an admin function open to visitors by accident.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- 3. A saved game keeps its owner. A coach may edit a client's shared game (that is how a quest is assigned), and the
--    rule allowed the edit to hand the row to another of the coach's clients.
create or replace function public.games_keep_owner() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.owner is distinct from old.owner or new.id is distinct from old.id then
    raise exception 'a saved game keeps its owner';
  end if;
  return new;
end $$;
drop trigger if exists games_keep_owner on public.games;
create trigger games_keep_owner before update on public.games for each row execute function public.games_keep_owner();

-- 4. Limits on what one account can store. The largest rows today are 16 KB (a game) and 4 KB (a plan).
create or replace function public.games_guard() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select count(*) from games where owner = new.owner) >= 50 then
    raise exception 'too many saved games on one account';
  end if;
  return new;
end $$;
drop trigger if exists games_guard on public.games;
create trigger games_guard before insert on public.games for each row execute function public.games_guard();

alter table public.games drop constraint if exists games_data_size, drop constraint if exists games_name_size;
alter table public.games add constraint games_data_size check (char_length(data::text) <= 2000000);
alter table public.games add constraint games_name_size check (char_length(name) <= 120);
alter table public.plans drop constraint if exists plans_data_size;
alter table public.plans add constraint plans_data_size check (char_length(data::text) <= 2000000);
alter table public.coach_notes drop constraint if exists coach_notes_body_size;
alter table public.coach_notes add constraint coach_notes_body_size check (char_length(body) <= 8000);
alter table public.save_failures drop constraint if exists save_failures_msg_size;
alter table public.save_failures add constraint save_failures_msg_size check (char_length(msg) <= 2000);

-- 5. The two tables anyone could fill without limit get the same hourly guard as reports, first_numbers and link_opens.
create or replace function public.app_steps_guard() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.at := now();
  if (select count(*) from app_steps where at > now() - interval '1 hour') >= 5000 then
    raise exception 'too many rows this hour';
  end if;
  return new;
end $$;
drop trigger if exists app_steps_guard on public.app_steps;
create trigger app_steps_guard before insert on public.app_steps for each row execute function public.app_steps_guard();

create or replace function public.save_failures_guard() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.at := now();
  if (select count(*) from save_failures where user_id = new.user_id and at > now() - interval '1 hour') >= 30 then
    raise exception 'too many rows this hour';
  end if;
  return new;
end $$;
drop trigger if exists save_failures_guard on public.save_failures;
create trigger save_failures_guard before insert on public.save_failures for each row execute function public.save_failures_guard();

-- 6. A coach writes notes about their own clients (or about nobody: a note to self). Before, about any account.
drop policy if exists "coach writes own notes" on public.coach_notes;
create policy "coach writes own notes" on public.coach_notes for insert to authenticated
  with check (coach = auth.uid() and (is_admin() or (is_coach() and (client is null or is_my_player(client)))));

-- 7. Deleting your account names every table that holds something of yours (homework and the plan were removed
--    only because the account row takes them with it; now the function says so itself).
create or replace function public.delete_my_account() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  n_games int := 0;
begin
  if me is null then raise exception 'sign in first'; end if;
  if is_admin() then raise exception 'the admin account is not deleted from the app'; end if;
  delete from games where owner = me;
  get diagnostics n_games = row_count;
  delete from plans where owner = me;
  delete from player_entitlements where user_id = me;
  delete from coaches where user_id = me;
  delete from coach_notes where coach = me or client = me;
  delete from homework where coach = me or client = me;
  delete from save_failures where user_id = me;
  delete from reports where owner = me;
  delete from account_setup where user_id = me;
  delete from live_lines where by = me or session in (select id from live_sessions where coach = me or client = me);
  delete from live_sessions where coach = me or client = me;
  delete from coach_clients where coach = me or client = me;
  delete from live_invites where coach = me;
  update admin_audit set actor_email = null where actor = me;
  update admin_audit set target_email = null where target = me;
  insert into admin_audit (actor, role, action) values (me, 'player', 'account_self_delete');
  delete from auth.users where id = me;
  return jsonb_build_object('games', n_games, 'account', true);
end $$;

-- 8. Every function that runs with the owner's rights looks names up in public and nowhere a caller could plant one.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prosecdef loop
    execute format('alter function %s set search_path = public, pg_temp', f.sig);
  end loop;
end $$;

-- The new functions are triggers: nobody calls them directly.
revoke execute on function public.games_keep_owner(), public.games_guard(), public.app_steps_guard(), public.save_failures_guard()
  from public, anon, authenticated;
