-- The question editor (ticket 12). The questions the app ships with (app/data/questions.json) are the base; each
-- change the admin makes in the editor is one row here, in order. The app reads the rows on load and lays them over
-- the base, so a change is live at once. Nothing is ever removed: Undo marks a row as undone, and that is history too.
-- Add only: one table, one function. Undo: supabase/undo/20261213150000_question_edits.sql. Safe to run twice.
create table if not exists public.question_edits (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  by uuid default auth.uid() references auth.users(id) on delete set null,
  question text not null check (question ~ '^[a-z][a-z0-9_]{1,40}$'),
  change jsonb not null check (jsonb_typeof(change) = 'object' and char_length(change::text) <= 8000),
  undone_at timestamptz
);
alter table public.question_edits enable row level security;
revoke all on public.question_edits from public, anon, authenticated;
-- The questions are what every visitor is asked: anyone reads the changes. They hold wording, never answers.
grant select on public.question_edits to anon, authenticated;
grant insert (question, change) on public.question_edits to authenticated;
grant update (undone_at) on public.question_edits to authenticated;
drop policy if exists "anyone reads the changes to the questions" on public.question_edits;
create policy "anyone reads the changes to the questions" on public.question_edits for select to anon, authenticated using (true);
drop policy if exists "the admin changes a question" on public.question_edits;
create policy "the admin changes a question" on public.question_edits for insert to authenticated with check (is_admin());
drop policy if exists "the admin undoes a change" on public.question_edits;
create policy "the admin undoes a change" on public.question_edits for update to authenticated using (is_admin()) with check (is_admin());

-- The time and the author of a change are the database's.
create or replace function public.question_edits_stamp() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.at := now();
  new.by := auth.uid();
  new.undone_at := null;
  return new;
end $$;
revoke execute on function public.question_edits_stamp() from public, anon, authenticated;
drop trigger if exists question_edits_stamp on public.question_edits;
create trigger question_edits_stamp before insert on public.question_edits for each row execute function public.question_edits_stamp();
