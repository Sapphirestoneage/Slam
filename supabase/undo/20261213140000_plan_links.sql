-- Undo of migrations/20261213140000_plan_links.sql. CAUTION: every share link stops working and the copies are
-- removed. No plan is touched.
drop function if exists public.plan_link_read(text);
drop trigger if exists plan_links_touch on public.plan_links;
drop function if exists public.plan_links_touch();
drop table if exists public.plan_links;
