-- Undo of migrations/20261213150000_question_edits.sql. CAUTION: every change made in the editor and its history are
-- removed; the app goes back to the questions it ships with.
drop trigger if exists question_edits_stamp on public.question_edits;
drop function if exists public.question_edits_stamp();
drop table if exists public.question_edits;
