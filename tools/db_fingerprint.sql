-- A fingerprint of the structure and rules of the public schema: one line per kind of thing (tables, functions,
-- policies, grants ...), each with a count and a hash. Run it in the Supabase SQL editor and run
-- node tools/db_scratch.mjs --fingerprint here. When every line matches, supabase/schema.sql says what the live
-- database is. When a line differs, the detail column names the items; SECURITY.md says how to bring schema.sql up to date.
with x as (
select 'fn' k, proname::text n, md5(regexp_replace(prosrc, '\s+', '', 'g')) || case when prosecdef then ' D' else ' I' end || ' ' || provolatile::text || ' ' || coalesce(proconfig::text,'') v from pg_proc where pronamespace='public'::regnamespace and prokind='f'
union all select 'tbl', c.relname::text, md5(string_agg(a.attname::text || ':' || format_type(a.atttypid,a.atttypmod) || ':' || a.attnotnull::text || ':' || a.attidentity::text || ':' || a.attgenerated::text, ',' order by a.attnum)) from pg_class c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped where c.relnamespace='public'::regnamespace and c.relkind='r' group by c.relname
union all select 'pol', tablename::text || '/' || policyname::text, cmd || ' ' || array_to_string(roles,',') || ' ' || md5(lower(regexp_replace(coalesce(qual,'') || '|' || coalesce(with_check,''), '[\s()]|::text', '', 'g'))) from pg_policies where schemaname='public'
union all select 'con', conrelid::regclass::text || '/' || conname::text, contype::text from pg_constraint where connamespace='public'::regnamespace and contype in ('p','u','c','f')
union all select 'grant', table_name::text || '/' || grantee::text, string_agg(privilege_type::text, ',' order by privilege_type::text) from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated') group by table_name, grantee
union all select 'colgrant', table_name::text || '/' || grantee::text || '/' || privilege_type::text, string_agg(column_name::text, ',' order by column_name::text) from information_schema.column_privileges cp where table_schema='public' and grantee in ('anon','authenticated') and not exists (select 1 from information_schema.table_privileges tp where tp.table_schema=cp.table_schema and tp.table_name=cp.table_name and tp.grantee=cp.grantee and tp.privilege_type=cp.privilege_type) group by table_name, grantee, privilege_type
union all select 'exec', p.proname::text, has_function_privilege('anon', p.oid, 'execute')::text || has_function_privilege('authenticated', p.oid, 'execute')::text from pg_proc p where pronamespace='public'::regnamespace and prokind='f'
union all select 'trg', tgrelid::regclass::text || '/' || tgname::text, tgtype::text from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relnamespace='public'::regnamespace)
union all select 'rls', relname::text, relrowsecurity::text from pg_class where relnamespace='public'::regnamespace and relkind='r'
)
select k, count(*) as n, md5(string_agg(n || '=' || v, ';' order by n collate "C")) as h, string_agg(n || '=' || left(v, 6), ';' order by n collate "C") as detail from x group by k order by k
