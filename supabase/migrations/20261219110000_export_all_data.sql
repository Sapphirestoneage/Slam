-- SLAM-LADDER-1, Run 1 (Dec 19 2026). "Export all data" on the admin page gives one file with everything people
-- saved. The function admin_backup() was written before the SLAM app had its own tables, so the file missed the
-- plans, the people on a plan, the files a coach started, homework, the coach's clients, the setup rows and the
-- reports. They are added here. Who may call it does not change: the admin only (the first line refuses everyone
-- else), and each call still writes a line in the audit log.
-- Not in the file, on purpose: the keys of add-ons and the list of admin emails. The weekly encrypted dump has them.
-- Undo: supabase/undo/20261219110000_export_all_data.sql. Safe to run twice.
create or replace function public.admin_backup() returns jsonb language plpgsql
security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  perform audit_row('backup', null, null);
  return jsonb_build_object(
    'made', now(),
    'accounts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'joined', created_at, 'seen', last_sign_in_at, 'confirmed', email_confirmed_at is not null, 'blocked', banned_until is not null and banned_until > now()) order by created_at), '[]'::jsonb) from auth.users),
    'coaches', (select coalesce(jsonb_agg(user_id), '[]'::jsonb) from coaches),
    'entitlements', (select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from player_entitlements e),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('owner', owner, 'name', name, 'data', data, 'updated_at', updated_at, 'share_with_coach', share_with_coach)), '[]'::jsonb) from games),
    'coach_notes', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) from coach_notes n),
    'card_library', (select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from card_library k),
    'audit', (select coalesce(jsonb_agg(to_jsonb(a) order by a.at), '[]'::jsonb) from admin_audit a),
    'plans', (select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from plans p),
    'plan_members', (select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb) from plan_members m),
    'plan_starts', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from plan_starts s),
    'homework', (select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from homework h),
    'coach_clients', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from coach_clients c),
    'account_setup', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from account_setup s),
    'reports', (select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) from reports r));
end $$;
revoke all on function public.admin_backup() from public, anon;
grant execute on function public.admin_backup() to authenticated;
