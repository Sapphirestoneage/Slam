-- Deleting an account also takes its address off the weekly tip (SLAM-INVITE-6, 2026-12-20): out of the waiting
-- table (tip_waiting) and off the tip list (email_list, item weeklytip). Everything else the function does is as it
-- was in 20261212100000_doors.sql, word for word. Who may call it does not change.
-- CHANGES AN EXISTING FUNCTION. Eli said yes (question 725a); applied to the live database 2026-12-20.
-- Undo: supabase/undo/20261220190000_delete_account_tips.sql.
create or replace function public.delete_my_account() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  n_games int := 0;
  mail text;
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
  -- the weekly tip: the address leaves the waiting table and the tip list, so no tip follows a deleted account
  select lower(email) into mail from auth.users where id = me;
  if mail is not null then
    delete from tip_waiting where email = mail;
    delete from email_list where lower(email) = mail and item = 'weeklytip';
  end if;
  delete from auth.users where id = me;
  return jsonb_build_object('games', n_games, 'account', true);
end $$;
