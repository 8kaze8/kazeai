-- 20261216000300_search_trigger_definer.sql
--
-- Fix: the full-text search triggers on quest_translations and
-- post_translations call public.fts_config_for(), which 20261216000200
-- revokes from anon/authenticated ("internal helpers are not part of the
-- API"). Trigger functions run with the privileges of the user whose write
-- fired them, so every admin insert/update of a quest's name, summary,
-- headline metric or body (or a post's title, subtitle, tags, category or
-- body) failed with 42501 "permission denied for function fts_config_for".
-- Seeding worked only because it ran as the table owner.
--
-- The triggers only compute NEW.search from NEW's own columns and the
-- locales table; running them as their owner is safe. search_path is
-- already pinned to '' in both functions. The helpers stay revoked.

alter function public.quest_translations_search() security definer;
alter function public.post_translations_search() security definer;
