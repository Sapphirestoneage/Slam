-- The mail function may use the three tables it was written for (SLAM-INVITE-5, 2026-12-20).
-- Found while trying the weekly tip sign-up on the live project: the project's own role (service_role), which the
-- mail function works as, holds no read or write on any table. So once the email key exists the function could not
-- keep an address for a result, put a confirmed address on the email list, unsubscribe anyone, read a call request
-- for the brief, or save a sent tip. This grants exactly what supabase/functions/mail/index.ts does, and no more.
-- Nothing changes for a visitor or a signed-in person: their rules are untouched, and no page holds this role's key.
-- CHANGES EXISTING TABLES (their grants). Eli said yes in SLAM-INVITE-6; applied to the live database 2026-12-20.
-- Undo: supabase/undo/20261220170000_mail_function_tables.sql.
grant select, insert, update on public.email_list to service_role;   -- keep an address, move the series along, unsubscribe
grant select on public.call_requests to service_role;                -- the brief of a free call request, to the coach
grant insert on public.sent_tips to service_role;                    -- keep a tip that was sent, for the Tips page
