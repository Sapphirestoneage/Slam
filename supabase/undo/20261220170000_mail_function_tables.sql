-- Undo of 20261220170000_mail_function_tables.sql: the mail function can no longer read or write these tables.
revoke select, insert, update on public.email_list from service_role;
revoke select on public.call_requests from service_role;
revoke insert on public.sent_tips from service_role;
