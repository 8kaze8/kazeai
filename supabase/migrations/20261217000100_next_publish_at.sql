-- 20261217000100_next_publish_at.sql
--
-- Scheduled publishing. A translation with a future published_at is hidden
-- by RLS until that moment, and the site caches its public reads until an
-- admin write expires them. Nothing writes when the moment arrives, so the
-- site asks this function for the next scheduled moment and caches its
-- reads only until then (src/server/data/schedule.ts).
--
-- RLS hides scheduled rows from the public key, hence security definer. It
-- returns one timestamp and nothing else: no row, no id, no text.
-- search_path is pinned to '' and every name is schema-qualified.

create or replace function public.next_publish_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select min(t.published_at)
  from (
    select published_at from public.site_profile_translations
    union all select published_at from public.link_translations
    union all select published_at from public.quest_translations
    union all select published_at from public.loot_item_translations
    union all select published_at from public.timeline_entry_translations
    union all select published_at from public.skill_translations
    union all select published_at from public.post_translations
  ) as t
  where t.published_at > now();
$$;

revoke all on function public.next_publish_at() from public;
grant execute on function public.next_publish_at()
  to anon, authenticated, service_role;
