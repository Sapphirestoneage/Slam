-- The weekly tips that were sent (SLAM-INVITE-2, 2026-12-20). The mail function saves each tip it sends; the Tips
-- page lists them under "Past tips", newest first. Anyone may read them: they are what was emailed to the list.
-- Nobody but the mail function adds one (it writes with the project's own key, which no page holds).
-- Add only: one table. Undo: supabase/undo/20261220120000_sent_tips.sql.
create table if not exists public.sent_tips (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 140),
  body text not null check (char_length(body) between 1 and 4000),
  sent_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists sent_tips_newest on public.sent_tips (sent_on desc, created_at desc);

alter table public.sent_tips enable row level security;
revoke all on public.sent_tips from public, anon, authenticated;
grant select on public.sent_tips to anon, authenticated;
drop policy if exists "anyone reads the sent tips" on public.sent_tips;
create policy "anyone reads the sent tips" on public.sent_tips for select to anon, authenticated using (true);
