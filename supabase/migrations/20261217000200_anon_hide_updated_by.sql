-- 20261217000200_anon_hide_updated_by.sql
--
-- `updated_by` (the admin's auth.users id) was readable with the public key
-- on every content table: 20261216000200 granted anon a table-wide SELECT.
-- Anon now gets SELECT on every column except `updated_by`. RLS is
-- unchanged; `authenticated` (the admin) keeps its table-wide SELECT.
--
-- Consequences:
--   - anon `select=*` (or `select=updated_by`) is refused with 42501; the
--     site's public reads list their columns (src/server/data).
--   - A column added to one of these tables later is NOT readable by anon
--     until a migration grants it: `grant select (<column>) on … to anon`.

do $$
declare
  t text;
  cols text;
begin
  foreach t in array array[
    'locales', 'site_profile', 'site_profile_translations',
    'links', 'link_translations', 'quests', 'quest_translations',
    'loot_items', 'loot_item_translations',
    'timeline_entries', 'timeline_entry_translations',
    'skills', 'skill_translations', 'posts', 'post_translations',
    'content_blocks'
  ] loop
    select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position)
      into cols
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = t
      and c.column_name <> 'updated_by';
    if cols is null then
      raise exception 'table public.% has no columns to grant', t;
    end if;
    execute format('revoke select on table public.%I from anon', t);
    execute format('grant select (%s) on table public.%I to anon', cols, t);
  end loop;
end
$$;
