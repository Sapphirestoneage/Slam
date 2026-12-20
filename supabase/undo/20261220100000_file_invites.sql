-- Undo of 20261220100000_file_invites.sql. Files made with a name and no email are removed with their links.
drop function if exists public.claim_file(text);
drop function if exists public.peek_invite(text);
drop function if exists public.file_invite_status(public.file_invites);
drop table if exists public.file_invites;
delete from public.plan_starts where email is null;
alter table public.plan_starts drop constraint if exists plan_starts_who;
alter table public.plan_starts drop column if exists name;
alter table public.plan_starts alter column email set not null;
