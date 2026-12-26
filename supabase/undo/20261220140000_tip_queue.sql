-- Undo of 20261220140000_tip_queue.sql: the queue of weekly tips goes, with the tips still waiting in it, and a sent
-- tip no longer keeps its link. The sent tips themselves stay.
alter table public.sent_tips drop column if exists link;
drop table if exists public.tip_queue;
