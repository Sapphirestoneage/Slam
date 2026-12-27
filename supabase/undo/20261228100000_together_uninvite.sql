-- Undo of 20261228100000_together_uninvite.sql. It removes the one function. No row is touched: an open invite
-- link then stops working only by itself, 7 days after it was made.
drop function if exists public.together_uninvite(text);
