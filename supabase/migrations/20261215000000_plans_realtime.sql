-- SLAM app, SLAM-LIVECALL-1: a plan changes live on both screens of a call (app/js/live.js, watch()).
-- ADDITIVE ONLY. It adds the table plans to the publication supabase_realtime, so a browser that may already read a
-- plan row gets its changes as they happen (Postgres Changes). Realtime checks the same row rules (row level
-- security) as a plain read, so no one sees a plan they could not already read. No rule, table, column or
-- function is changed. Safe to run more than once.
-- Undo: alter publication supabase_realtime drop table public.plans;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plans'
     ) then
    execute 'alter publication supabase_realtime add table public.plans';
  end if;
end
$$;
