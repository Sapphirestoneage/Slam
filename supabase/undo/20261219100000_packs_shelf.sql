-- Undo of 20261219100000_packs_shelf.sql: every shelved add-on goes back, then the shelf and its two functions go.
-- The sealed text stays in payload.d (it does no harm there). Safe to run twice.
do $$
declare r record;
begin
  if to_regclass('public.content_packs_shelf') is not null then
    for r in select pack from public.content_packs_shelf loop
      perform public.unshelve_pack(r.pack);
    end loop;
  end if;
end $$;
drop function if exists public.shelve_pack(text, text);
drop function if exists public.unshelve_pack(text);
drop table if exists public.content_packs_shelf;
