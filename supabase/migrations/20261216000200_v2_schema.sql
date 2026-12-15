-- 20261216000200_v2_schema.sql — KazeOS v2 content model.
--
-- Contract: docs/v2/architecture.md §5. Shapes mirror the zod schemas in
-- src/content (the single source of truth for what a row may contain).
--
-- Model
--   * Every translatable entity = a base table (language-neutral columns,
--     a stable `key`) + `<entity>_translations` (PK(entity_id, locale)).
--   * Each language is published on its own: a translation is public when
--     its `published_at` is set and not in the future AND its base row is
--     `published` (and, for quests, not secret).
--   * `content_blocks(key, locale, data)` holds every other piece of copy;
--     the shape of `data` per key is defined in src/content/blocks.
--   * Writes are allowed only when `public.is_admin()` is true
--     (`app_metadata.role = 'admin'`, which users cannot edit themselves).
--
-- Applying this file DROPS the v1 tables (quests, inventory_items,
-- experiences, blog_posts). Take a backup first (docs/v2/brief.md: "önce
-- yedek"; backups/2026-12-16 holds one).

-- ───────────────────────────────────────────────────────────────────────────
-- 0. v1 out
-- ───────────────────────────────────────────────────────────────────────────

drop table if exists
  public.blog_posts,
  public.experiences,
  public.quests,
  public.inventory_items
  cascade;
drop type if exists public.rarity_type;
drop function if exists public.update_updated_at_column();

-- ───────────────────────────────────────────────────────────────────────────
-- 1. Shared helpers
-- ───────────────────────────────────────────────────────────────────────────

-- The one admin rule. Mirrors src/server/auth/claims.ts.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- updated_at / updated_by bookkeeping for every table.
create or replace function public.touch_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

-- ───────────────────────────────────────────────────────────────────────────
-- 2. Enums
-- ───────────────────────────────────────────────────────────────────────────

create type public.content_status as enum ('draft', 'published');

-- The tiers exactly as the prototype names them (kazeos/content.js,
-- play.js, lab.js), lower-cased.
create type public.loot_tier as enum (
  'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic',
  'crafted', 'cursed', 'forbidden', 'priceless', 'learned'
);
create type public.loot_kind as enum ('result', 'curio');
-- What grants an item. `quest` = opening the quest in `quest_id`; the rest
-- are the prototype's game events.
create type public.loot_trigger as enum (
  'quest', 'friend', 'fed', 'made', 'nat20', 'nat1', 'hacker',
  'rootbadge', 'love', 'scholar'
);
create type public.demo_key as enum (
  'forge', 'dna', 'mcp', 'watch', 'leanbot', 'mimario', 'social', 'medi',
  'none'
);
create type public.accent as enum (
  'cyan', 'amber', 'lilac', 'coral', 'sky', 'mint', 'rose', 'lime'
);
create type public.link_kind as enum ('email', 'profile', 'document');
create type public.timeline_kind as enum ('work', 'stage');
-- `sample` = the Research Lab's "Draft, sample entry" placeholders: they are
-- published (they sit on the pile) but have no body.
create type public.post_kind as enum ('article', 'sample');

-- ───────────────────────────────────────────────────────────────────────────
-- 3. Locales
-- ───────────────────────────────────────────────────────────────────────────

create table public.locales (
  code text primary key
    constraint locales_code_check check (code ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  name text not null
    constraint locales_name_check check (char_length(name) between 1 and 40),
  fts_config regconfig not null default 'simple',
  is_default boolean not null default false,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create unique index locales_one_default on public.locales (is_default)
  where is_default;

insert into public.locales (code, name, fts_config, is_default, sort_order)
values
  ('en', 'English', 'english', true, 0),
  ('tr', 'Türkçe', 'turkish', false, 1);

-- ───────────────────────────────────────────────────────────────────────────
-- 4. Tables
--    Common checks:
--      key   ^[a-z0-9]+(-[a-z0-9]+)*$     stable, language-neutral id
--      slug  ^[a-z0-9]+(-[a-z0-9]+)*$     per locale, ASCII only
--      url   https://… | mailto:… | /path (never //host)
-- ───────────────────────────────────────────────────────────────────────────

-- 4.1 site_profile (singleton) ------------------------------------------------

create table public.site_profile (
  id smallint primary key default 1
    constraint site_profile_singleton check (id = 1),
  -- Object path inside the `documents` bucket, served at /cv.pdf.
  cv_path text not null default 'cv.pdf'
    constraint site_profile_cv_path_check
      check (cv_path ~ '^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)*\.pdf$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.site_profile_translations (
  profile_id smallint not null
    references public.site_profile (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  name text not null check (char_length(name) between 1 and 80),
  short_name text not null check (char_length(short_name) between 1 and 40),
  role text not null check (char_length(role) between 1 and 120),
  motto text not null check (char_length(motto) between 1 and 120),
  motto_lines text[] not null
    check (cardinality(motto_lines) between 1 and 4),
  tagline text not null check (char_length(tagline) between 1 and 200),
  intro text not null check (char_length(intro) between 1 and 400),
  seo_title text check (char_length(seo_title) between 1 and 70),
  seo_description text check (char_length(seo_description) between 1 and 200),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (profile_id, locale)
);

-- 4.2 links ------------------------------------------------------------------

create table public.links (
  id uuid primary key default gen_random_uuid(),
  key text not null unique
    constraint links_key_check check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.link_kind not null,
  url text not null
    constraint links_url_check
      check (url ~ '^(https://[^[:space:]]+|mailto:[^[:space:]]+|/([^/[:space:]][^[:space:]]*)?)$'),
  icon text not null
    constraint links_icon_check check (icon ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.link_translations (
  link_id uuid not null references public.links (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  label text not null check (char_length(label) between 1 and 60),
  text text not null check (char_length(text) between 1 and 120),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (link_id, locale)
);

-- 4.3 quests -----------------------------------------------------------------

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  key text not null unique
    constraint quests_key_check check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  icon text not null
    constraint quests_icon_check check (icon ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  accent public.accent not null default 'cyan',
  -- Columns the room spans on the Dungeon's 12-column grid.
  room_span smallint not null default 4
    constraint quests_room_span_check check (room_span between 3 and 12),
  demo_key public.demo_key not null default 'none',
  -- Secret quests are never public, whatever their status.
  is_secret boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.quest_translations (
  quest_id uuid not null references public.quests (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  slug text not null
    constraint quest_translations_slug_check
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 1 and 80),
  location text not null check (char_length(location) between 1 and 120),
  summary text not null check (char_length(summary) between 1 and 200),
  headline_metric text not null
    check (char_length(headline_metric) between 1 and 40),
  body_md text not null check (char_length(body_md) between 1 and 20000),
  -- {heading, items: [{term, detail}]} | null
  facts jsonb
    constraint quest_translations_facts_check
      check (facts is null or jsonb_typeof(facts) = 'object'),
  -- {heading, items: [text]} | null
  built_with jsonb
    constraint quest_translations_built_with_check
      check (built_with is null or jsonb_typeof(built_with) = 'object'),
  -- Copy for the quest's interactive demo; shape depends on quests.demo_key.
  demo_content jsonb not null default '{}'
    constraint quest_translations_demo_content_check
      check (jsonb_typeof(demo_content) = 'object'),
  seo_title text check (char_length(seo_title) between 1 and 70),
  seo_description text check (char_length(seo_description) between 1 and 200),
  published_at timestamptz,
  search tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (quest_id, locale),
  constraint quest_translations_locale_slug_key unique (locale, slug)
);

-- 4.4 loot_items ---------------------------------------------------------------

create table public.loot_items (
  id uuid primary key default gen_random_uuid(),
  -- Persisted game state (localStorage) points at this key: never rename.
  key text not null unique
    constraint loot_items_key_check check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  kind public.loot_kind not null,
  tier public.loot_tier not null,
  trigger public.loot_trigger not null,
  quest_id uuid references public.quests (id) on delete restrict,
  icon text not null
    constraint loot_items_icon_check check (icon ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint loot_items_quest_trigger_check
    check ((trigger = 'quest') = (quest_id is not null)),
  constraint loot_items_kind_trigger_check
    check (
      (kind = 'result' and trigger in ('quest', 'friend'))
      or (kind = 'curio' and trigger not in ('quest', 'friend'))
    )
);

create table public.loot_item_translations (
  loot_item_id uuid not null
    references public.loot_items (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  name text not null check (char_length(name) between 1 and 80),
  value text not null check (char_length(value) between 1 and 160),
  -- How to find a curio. Results are found by opening their quest.
  how text check (char_length(how) between 1 and 160),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (loot_item_id, locale)
);

-- 4.5 timeline_entries ---------------------------------------------------------

create table public.timeline_entries (
  id uuid primary key default gen_random_uuid(),
  key text not null unique
    constraint timeline_entries_key_check
      check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.timeline_kind not null,
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.timeline_entry_translations (
  entry_id uuid not null
    references public.timeline_entries (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  when_label text not null check (char_length(when_label) between 1 and 40),
  title text not null check (char_length(title) between 1 and 160),
  detail text check (char_length(detail) between 1 and 400),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (entry_id, locale)
);

-- 4.6 skills -------------------------------------------------------------------

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  key text not null unique
    constraint skills_key_check check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.skill_translations (
  skill_id uuid not null references public.skills (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  name text not null check (char_length(name) between 1 and 60),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (skill_id, locale)
);

-- 4.7 posts --------------------------------------------------------------------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  key text not null unique
    constraint posts_key_check check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.post_kind not null default 'article',
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  -- The date printed on the post (the same in every language).
  dated date,
  -- Object path inside the `media` bucket.
  cover_path text
    constraint posts_cover_path_check
      check (cover_path ~ '^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint posts_article_dated_check check (kind = 'sample' or dated is not null)
);

create table public.post_translations (
  post_id uuid not null references public.posts (id) on delete cascade,
  locale text not null references public.locales (code) on update cascade,
  slug text not null
    constraint post_translations_slug_check
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(title) between 1 and 160),
  subtitle text check (char_length(subtitle) between 1 and 300),
  category text not null check (char_length(category) between 1 and 60),
  tags text[] not null default '{}'
    constraint post_translations_tags_check check (cardinality(tags) <= 12),
  body_md text check (char_length(body_md) between 1 and 200000),
  reading_minutes smallint
    constraint post_translations_reading_minutes_check
      check (reading_minutes between 1 and 240),
  seo_title text check (char_length(seo_title) between 1 and 70),
  seo_description text check (char_length(seo_description) between 1 and 200),
  published_at timestamptz,
  search tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (post_id, locale),
  constraint post_translations_locale_slug_key unique (locale, slug)
);

-- 4.8 content_blocks -----------------------------------------------------------

create table public.content_blocks (
  key text not null
    constraint content_blocks_key_check
      check (key ~ '^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)*$'
             and char_length(key) <= 60),
  locale text not null references public.locales (code) on update cascade,
  data jsonb not null
    constraint content_blocks_data_check check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (key, locale)
);

-- ───────────────────────────────────────────────────────────────────────────
-- 5. Indexes (PKs already cover entity_id lookups on translations)
-- ───────────────────────────────────────────────────────────────────────────

create index links_status_sort_idx on public.links (status, sort_order);
create index quests_status_sort_idx on public.quests (status, sort_order);
create index loot_items_status_sort_idx on public.loot_items (status, sort_order);
create index loot_items_quest_id_idx on public.loot_items (quest_id);
create index timeline_entries_status_sort_idx
  on public.timeline_entries (status, sort_order);
create index skills_status_sort_idx on public.skills (status, sort_order);
create index posts_status_sort_idx on public.posts (status, sort_order);
create index posts_dated_idx on public.posts (dated desc);

create index site_profile_translations_locale_idx
  on public.site_profile_translations (locale, published_at);
create index link_translations_locale_idx
  on public.link_translations (locale, published_at);
create index quest_translations_locale_idx
  on public.quest_translations (locale, published_at);
create index loot_item_translations_locale_idx
  on public.loot_item_translations (locale, published_at);
create index timeline_entry_translations_locale_idx
  on public.timeline_entry_translations (locale, published_at);
create index skill_translations_locale_idx
  on public.skill_translations (locale, published_at);
create index post_translations_locale_idx
  on public.post_translations (locale, published_at);
create index content_blocks_locale_idx on public.content_blocks (locale);

-- ───────────────────────────────────────────────────────────────────────────
-- 6. Full-text search (per-locale dictionary from locales.fts_config)
-- ───────────────────────────────────────────────────────────────────────────

create or replace function public.fts_config_for(p_locale text)
returns regconfig
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select l.fts_config from public.locales l where l.code = p_locale),
    'simple'::regconfig
  );
$$;

create or replace function public.quest_translations_search()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  cfg regconfig := public.fts_config_for(new.locale);
begin
  new.search :=
    setweight(to_tsvector(cfg, coalesce(new.name, '')), 'A')
    || setweight(to_tsvector(cfg, coalesce(new.summary, '')), 'B')
    || setweight(to_tsvector(cfg, coalesce(new.headline_metric, '')), 'B')
    || setweight(to_tsvector(cfg, coalesce(new.body_md, '')), 'C');
  return new;
end;
$$;

create or replace function public.post_translations_search()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  cfg regconfig := public.fts_config_for(new.locale);
begin
  new.search :=
    setweight(to_tsvector(cfg, coalesce(new.title, '')), 'A')
    || setweight(to_tsvector(cfg, coalesce(new.subtitle, '')), 'B')
    || setweight(
         to_tsvector(cfg, coalesce(array_to_string(new.tags, ' '), '')), 'B')
    || setweight(to_tsvector(cfg, coalesce(new.category, '')), 'C')
    || setweight(to_tsvector(cfg, coalesce(new.body_md, '')), 'D');
  return new;
end;
$$;

create trigger quest_translations_search
  before insert or update of locale, name, summary, headline_metric, body_md
  on public.quest_translations
  for each row execute function public.quest_translations_search();

create trigger post_translations_search
  before insert or update of locale, title, subtitle, tags, category, body_md
  on public.post_translations
  for each row execute function public.post_translations_search();

create index quest_translations_search_idx
  on public.quest_translations using gin (search);
create index post_translations_search_idx
  on public.post_translations using gin (search);

-- ───────────────────────────────────────────────────────────────────────────
-- 7. updated_at / updated_by triggers
-- ───────────────────────────────────────────────────────────────────────────

do $$
declare
  t text;
begin
  foreach t in array array[
    'locales', 'site_profile', 'site_profile_translations',
    'links', 'link_translations', 'quests', 'quest_translations',
    'loot_items', 'loot_item_translations',
    'timeline_entries', 'timeline_entry_translations',
    'skills', 'skill_translations', 'posts', 'post_translations',
    'content_blocks'
  ] loop
    execute format(
      'create trigger touch_row before insert or update on public.%I '
      'for each row execute function public.touch_row()',
      t
    );
  end loop;
end
$$;

-- ───────────────────────────────────────────────────────────────────────────
-- 8. Privileges + Row Level Security
--    anon / authenticated: SELECT what is published.
--    authenticated: INSERT/UPDATE/DELETE, but RLS lets only admins through.
--    TRUNCATE/REFERENCES/TRIGGER are never granted (TRUNCATE ignores RLS).
-- ───────────────────────────────────────────────────────────────────────────

do $$
declare
  t text;
begin
  foreach t in array array[
    'locales', 'site_profile', 'site_profile_translations',
    'links', 'link_translations', 'quests', 'quest_translations',
    'loot_items', 'loot_item_translations',
    'timeline_entries', 'timeline_entry_translations',
    'skills', 'skill_translations', 'posts', 'post_translations',
    'content_blocks'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format(
      'grant insert, update, delete on table public.%I to authenticated', t);
    execute format(
      'create policy admin_all on public.%I for all to authenticated '
      'using ((select public.is_admin())) '
      'with check ((select public.is_admin()))',
      t
    );
  end loop;
end
$$;

-- Read policies. `(select public.is_admin())` is evaluated once per query.

create policy public_read on public.locales
  for select to anon, authenticated
  using (enabled or (select public.is_admin()));

create policy public_read on public.site_profile
  for select to anon, authenticated
  using (true);

create policy public_read on public.site_profile_translations
  for select to anon, authenticated
  using (
    (published_at is not null and published_at <= now())
    or (select public.is_admin())
  );

create policy public_read on public.links
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy public_read on public.link_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.links b
        where b.id = link_translations.link_id and b.status = 'published'
      )
    )
    or (select public.is_admin())
  );

create policy public_read on public.quests
  for select to anon, authenticated
  using (
    (status = 'published' and not is_secret) or (select public.is_admin())
  );

create policy public_read on public.quest_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.quests b
        where b.id = quest_translations.quest_id
          and b.status = 'published' and not b.is_secret
      )
    )
    or (select public.is_admin())
  );

-- A loot item attached to a quest is only public while that quest is.
create policy public_read on public.loot_items
  for select to anon, authenticated
  using (
    (
      status = 'published'
      and (
        quest_id is null
        or exists (
          select 1 from public.quests q
          where q.id = loot_items.quest_id and q.status = 'published' and not q.is_secret
        )
      )
    )
    or (select public.is_admin())
  );

create policy public_read on public.loot_item_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.loot_items b
        where b.id = loot_item_translations.loot_item_id and b.status = 'published'
      )
    )
    or (select public.is_admin())
  );

create policy public_read on public.timeline_entries
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy public_read on public.timeline_entry_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.timeline_entries b
        where b.id = timeline_entry_translations.entry_id and b.status = 'published'
      )
    )
    or (select public.is_admin())
  );

create policy public_read on public.skills
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy public_read on public.skill_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.skills b
        where b.id = skill_translations.skill_id and b.status = 'published'
      )
    )
    or (select public.is_admin())
  );

create policy public_read on public.posts
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy public_read on public.post_translations
  for select to anon, authenticated
  using (
    (
      published_at is not null and published_at <= now()
      and exists (
        select 1 from public.posts b
        where b.id = post_translations.post_id and b.status = 'published'
      )
    )
    or (select public.is_admin())
  );

-- Blocks are UI copy with no draft state: always readable.
create policy public_read on public.content_blocks
  for select to anon, authenticated
  using (true);

-- ───────────────────────────────────────────────────────────────────────────
-- 9. reorder(table, ids): admin-only bulk sort_order update
-- ───────────────────────────────────────────────────────────────────────────

create or replace function public.reorder(p_table text, p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.is_admin() then
    raise exception 'reorder: admin only' using errcode = '42501';
  end if;
  if p_table is null or p_table not in (
    'links', 'quests', 'loot_items', 'timeline_entries', 'skills', 'posts'
  ) then
    raise exception 'reorder: table % is not reorderable', p_table
      using errcode = '22023';
  end if;
  if p_ids is null or cardinality(p_ids) = 0
     or array_position(p_ids, null) is not null
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x)
  then
    raise exception 'reorder: ids must be a non-empty list without nulls or duplicates'
      using errcode = '22023';
  end if;

  execute format(
    'update public.%I t set sort_order = o.ord - 1 '
    'from unnest($1) with ordinality as o(id, ord) where t.id = o.id',
    p_table
  ) using p_ids;
  get diagnostics n = row_count;
  if n <> cardinality(p_ids) then
    raise exception 'reorder: % of % ids were not found in %',
      cardinality(p_ids) - n, cardinality(p_ids), p_table
      using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.reorder(text, uuid[]) from public, anon;
grant execute on function public.reorder(text, uuid[]) to authenticated;

-- Internal helpers are not part of the API.
revoke all on function public.touch_row() from public, anon, authenticated;
revoke all on function public.fts_config_for(text) from public, anon, authenticated;
revoke all on function public.quest_translations_search()
  from public, anon, authenticated;
revoke all on function public.post_translations_search()
  from public, anon, authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 10. Storage: `media` (images) and `documents` (PDF)
--     Public buckets: files are readable through their public URL.
--     Listing, upload, replace and delete: admins only.
-- ───────────────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'media', 'media', true, 5242880,
    array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif']
  ),
  ('documents', 'documents', true, 10485760, array['application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "kazeos admin read" on storage.objects
  for select to authenticated
  using (bucket_id in ('media', 'documents') and (select public.is_admin()));

create policy "kazeos admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('media', 'documents') and (select public.is_admin()));

create policy "kazeos admin update" on storage.objects
  for update to authenticated
  using (bucket_id in ('media', 'documents') and (select public.is_admin()))
  with check (bucket_id in ('media', 'documents') and (select public.is_admin()));

create policy "kazeos admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('media', 'documents') and (select public.is_admin()));
