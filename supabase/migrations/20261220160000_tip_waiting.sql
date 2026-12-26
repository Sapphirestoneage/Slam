-- The addresses waiting for the weekly tip (SLAM-INVITE-5, 2026-12-20). Someone who taps "Send me the tip" is kept
-- here with their yes and its date, status "waiting". Once the email service is switched on, the mail function
-- sends each one ONE email that asks them to confirm (status "asked"). A tap on its link puts the address on the
-- email list (status "confirmed"). No tip goes to an address that is only here.
-- Nobody but the mail function writes this table (it writes with the project's own key, which no page holds). The
-- admin may read it. A visitor and a signed-in person get nothing.
-- The mail function works as the project's own role (service_role). On this project that role is given nothing by
-- default, so the table is granted to it here by name.
-- Add only: one table. Undo: supabase/undo/20261220160000_tip_waiting.sql.
create table if not exists public.tip_waiting (
  id bigint generated always as identity primary key,
  email text not null unique check (email ~ '^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$' and email = lower(email)),
  consent_at timestamptz not null default now(),   -- the yes: when the button was tapped
  status text not null default 'waiting' check (status in ('waiting', 'asked', 'confirmed')),
  token uuid not null unique default gen_random_uuid(),   -- the confirm link carries this
  asked_at timestamptz,                             -- when the one confirm email went
  confirmed_at timestamptz,
  ref text, anonymous_id uuid
);
create index if not exists tip_waiting_next on public.tip_waiting (status, consent_at);

alter table public.tip_waiting enable row level security;
revoke all on public.tip_waiting from public, anon, authenticated;
grant select on public.tip_waiting to authenticated;
drop policy if exists "admin reads the waiting tip list" on public.tip_waiting;
create policy "admin reads the waiting tip list" on public.tip_waiting for select to authenticated using (public.is_admin());
grant select, insert, update, delete on public.tip_waiting to service_role;
