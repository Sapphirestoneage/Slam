-- Undo of 20261220160000_tip_waiting.sql. CAUTION: this removes the addresses waiting for the weekly tip.
drop table if exists public.tip_waiting;
