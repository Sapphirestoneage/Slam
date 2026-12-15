-- Undo of 20261215000000_plans_realtime.sql: plans leave the realtime list. Changes no rule. Safe to run twice.
do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plans'
  ) then
    execute 'alter publication supabase_realtime drop table public.plans';
  end if;
end
$$;
