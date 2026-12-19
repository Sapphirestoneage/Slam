-- Undo of migrations/20261219120000_public_site.sql. CAUTION: every account of the public site, every plan saved in
-- one, the funnel, the email list and the call requests are removed. Take "Export all data" first.
drop function if exists public.admin_backup_site();
drop table if exists public.call_requests, public.email_list, public.site_settings, public.funnel_events, public.space_members, public.spaces, public.accounts cascade;
drop function if exists public.call_requests_guard();
drop function if exists public.funnel_events_guard();
drop function if exists public.spaces_sweep();
drop function if exists public.is_space_member(text);
