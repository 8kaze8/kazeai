-- 20261216000100_v1_drift.sql
--
-- Brings the repository in line with what the live (v1) database already
-- has. Every change below was applied by hand to production in 2026
-- (tasks/todo.md, "Faz 4", "Faz 5.5" and "Faz 6A") and never written down as
-- a migration. Ground truth: backups/2026-12-16/schema.sql (pg_dump of the
-- live project); the column types, defaults, CHECK names and enum order
-- below are copied from it.
--
-- This file is IDEMPOTENT: on the live database it is a no-op, on a fresh
-- database built from 001_initial_schema.sql it reproduces the live shape.
-- Constraints are only added together with a column this file creates, so
-- nothing new is imposed on the existing live rows.
--
-- 20261216000200_v2_schema.sql drops all of these tables again. This file
-- exists so the migration history is honest and `supabase db diff` against the live
-- database is empty before v2 is applied.

-- rarity_type gained 'uncommon' (tasks/todo.md, Faz 6A).
alter type public.rarity_type add value if not exists 'uncommon' before 'rare';

do $$
begin
  -- experiences.type: work | education (Faz 5.5, "DB `type` column").
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'experiences'
      and column_name = 'type'
  ) then
    alter table public.experiences
      add column type text not null default 'work'
      constraint experiences_type_check check (type in ('work', 'education'));
  end if;

  -- quests.category: main_quest | side_quest (Faz 6A).
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'quests'
      and column_name = 'category'
  ) then
    alter table public.quests
      add column category text not null default 'main_quest'
      constraint quests_category_check
        check (category in ('main_quest', 'side_quest'));
  end if;

  -- inventory_items.category: free text (Weapon, Armor, Artifact, …).
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'inventory_items'
      and column_name = 'category'
  ) then
    alter table public.inventory_items
      add column category text not null default 'Weapon';
  end if;
end
$$;

-- RLS "with_check fix" (Faz 4): the FOR ALL policies only had a USING
-- clause. Give them the matching WITH CHECK, but only where it is missing.
do $$
declare
  t text;
begin
  foreach t in array array[
    'blog_posts', 'experiences', 'quests', 'inventory_items'
  ] loop
    if exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t
        and policyname = 'Authenticated full access'
        and with_check is null
    ) then
      execute format(
        'alter policy %I on public.%I with check (auth.role() = %L)',
        'Authenticated full access', t, 'authenticated'
      );
    end if;
  end loop;
end
$$;
