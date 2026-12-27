-- Undo of 20261227100000_together_plans.sql. CAUTION: this removes every shared plan of the game (one plan on two
-- phones). Each person keeps the copy that is in their own saved game.
-- The function of the later file 20261228100000_together_uninvite.sql reads these tables, so it goes first.
drop function if exists public.together_uninvite(text);
drop trigger if exists together_last_member on public.together_members;
drop function if exists public.together_last_member();
drop function if exists public.leave_together(uuid);
drop function if exists public.together_put(uuid, jsonb);
drop function if exists public.join_together(text, text);
drop function if exists public.together_invite(uuid);
drop function if exists public.make_together(text, text);
drop table if exists public.together_fields;
drop table if exists public.together_invites;
drop table if exists public.together_members;
drop table if exists public.together_plans;
drop function if exists public.is_together_member(uuid);
