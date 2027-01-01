-- Undo of 20270101000000_live_sessions_mic.sql. It takes away the right to delete transcript lines and its rule.
-- The two columns stay (they are empty until a session uses the microphone step, and the older
-- live_session_set does not read them). To put the older live_session_set back, run its text from git history
-- (20261125210000_live_sessions.sql before Nov 25 2026, Part 8).
drop policy if exists "the two members delete the lines" on public.live_lines;
revoke delete on public.live_lines from authenticated;
