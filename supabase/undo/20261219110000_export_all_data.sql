-- Undo of 20261219110000_export_all_data.sql: the backup file as it was before (accounts, coaches, add-on
-- permissions, games, coach notes, the card library, the audit log). Safe to run twice.
create or replace function public.admin_backup() returns jsonb language plpgsql security definer set search_path = public as $$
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
    'audit', (select coalesce(jsonb_agg(to_jsonb(a) order by a.at), '[]'::jsonb) from admin_audit a));
end $$;
revoke all on function public.admin_backup() from public, anon;
grant execute on function public.admin_backup() to authenticated;
