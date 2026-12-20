-- The queue of weekly tips (SLAM-INVITE-3, 2026-12-20). Eli writes tips ahead of time on the admin page; the top one
-- is the next to send. Only the admin reads, adds, changes or removes one. Nobody else sees the queue: a tip is public
-- only after it was sent (table sent_tips).
-- link: the page of one public tool that fits the tip (a file name of the site, such as fire-number.html).
-- A sent tip keeps its link too, so the Tips page can show it.
-- Add only: one table, one column on sent_tips, twelve first tips. Undo: supabase/undo/20261220140000_tip_queue.sql.
create table if not exists public.tip_queue (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 140 and title !~ '[\n\r]'),
  body text not null check (char_length(body) between 1 and 4000),
  link text check (link ~ '^[a-z0-9-]{1,60}\.html$'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tip_queue_order on public.tip_queue (position, created_at);

alter table public.tip_queue enable row level security;
revoke all on public.tip_queue from public, anon, authenticated;
grant select, insert, update, delete on public.tip_queue to authenticated;
drop policy if exists "admin reads the tip queue" on public.tip_queue;
drop policy if exists "admin adds a tip" on public.tip_queue;
drop policy if exists "admin changes a tip" on public.tip_queue;
drop policy if exists "admin removes a tip" on public.tip_queue;
create policy "admin reads the tip queue" on public.tip_queue for select to authenticated using (public.is_admin());
create policy "admin adds a tip" on public.tip_queue for insert to authenticated with check (public.is_admin());
create policy "admin changes a tip" on public.tip_queue for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin removes a tip" on public.tip_queue for delete to authenticated using (public.is_admin());

alter table public.sent_tips add column if not exists link text check (link ~ '^[a-z0-9-]{1,60}\.html$');

-- Twelve first tips, in Eli's voice, from the site's rules. Each points to one public tool. Added only to an empty queue.
insert into public.tip_queue (position, title, body, link)
select v.position, v.title, v.body, v.link from (values
  (1, 'Write down one number', 'Anxiety lives in the unknown. Pick one number you have been avoiding, like your card balance, and look it up today. A number on paper is smaller than a number in your head.', 'credit-card-payoff.html'),
  (2, 'Know where it goes', 'The more you know about your money self, the better off you are. For one week, notice where your money goes without changing a thing. Looking comes first. Changing can wait.', 'where-does-my-money-go.html'),
  (3, 'Spend without the guilt', 'Fun money is part of the plan too. Pick an amount for this month that is yours to spend, no explaining. When the number is clear, the guilt has less to hold on to.', 'guilt-free-spending.html'),
  (4, 'Name your cushion', 'A cushion turns a surprise into an errand. Find out how many months yours would cover. Once you know the number, the next step is easier to see.', 'emergency-fund-size.html'),
  (5, 'Everything is linked', 'Your rent touches your savings, and your savings touch the day work becomes optional. Move one number and watch what else moves. Seeing the links is how money starts to make sense.', 'biggest-lever.html'),
  (6, 'Ask one friend', 'Money is better with friends. Ask one person you trust how they handle one thing, like splitting rent or saving for a trip. You will both leave knowing more.', 'split-the-rent.html'),
  (7, 'Compare notes with your person', 'Two people can love each other and talk about money in different ways. Take ten minutes this week to compare notes. Knowing how each of you thinks makes the next money talk lighter.', 'money-twins.html'),
  (8, 'Ask about the match', 'Some jobs add money to your retirement account when you do. Ask one question at work this week: is there a match, and am I getting all of it? One email is enough to find out.', '401k-match.html'),
  (9, 'Learn one money word', 'Money is a language we were never fully taught. This week, learn one word you have nodded along to, like Roth. One word at a time, the whole language opens up.', 'roth-or-traditional.html'),
  (10, 'Price it in hours', 'Before a big purchase, ask how many hours of work it costs you. The answer is yours alone. Some things are worth every hour, and now you will know which.', 'real-hourly-wage.html'),
  (11, 'Use a tool that fits your pay', 'Money is simple once you have the right tools. If your pay changes from month to month, a plan made for steady pay will never fit. Use one made for the way you get paid.', 'uneven-income.html'),
  (12, 'Picture a regular Tuesday', 'The goal is for our problems to stop being money problems. Picture a regular Tuesday when money is not on your mind. Then see what number would make that Tuesday real.', 'fire-number.html')
) as v(position, title, body, link)
where not exists (select 1 from public.tip_queue);
