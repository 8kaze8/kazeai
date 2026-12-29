---
name: kazeai-blog
description: Write, edit, review or publish a Research Lab blog post on kazeai.dev (KazeOS v2), in English AND Turkish. Use for any new post, post rewrite, keyword/SEO work on posts, or "add blog posts". Covers research, keywords, the house voice, the anti-AI-slop rules, the site's interactive markdown directives, fact discipline, file format, checks and publishing.
---

# Research Lab posts (kazeai.dev)

Every post is two markdown files in `content/blog/`: `<key>.md` (English) and `<key>.tr.md` (Turkish). The seed build (`scripts/prototype/added/posts.ts`) reads them, publishes them on their `date` (09:00 UTC) and writes `supabase/seed/posts.json`. The live site reads Supabase, so a post is live only after the live DB is seeded (see "Publish").

Read before writing anything:
- `public-safe.md` (this folder): WHAT MAY BE PUBLISHED (confidentiality). It overrides facts.md. Read it first.
- `facts.md` (this folder): the ONLY first-person facts allowed (true, but filtered by public-safe.md). Every number about Kaze/NativeMinds/kitUP/OBK/projects comes from here with its qualifier.
- `writer-brief.md` (this folder): the full writer rules, the 14-point anti-slop list (EN + TR), the directives, sources discipline. It is the contract; this SKILL is the summary + process.
- `editor-brief.md` (this folder): the second-pass editor contract.
- One existing post in each language in `content/blog/` for the house voice, and `supabase/seed/quests.json` bodies for the site's tone.

## DO
1. **Research first** (web): real current demand in Kaze's fields (agentic AI, MCP, ad creative automation, Meta/TikTok ads automation, creative analytics, localization, n8n, durable workflows, gen-AI FinOps, AI coding agents/review, gen video, RAG). Turkish searchers often use "<English term> nedir" — pick the TR keyword from TR search behaviour, not a translation. Check existing posts first: one primary keyword per post, no cannibalisation (grep `seo_title` in content/blog).
2. **Front matter, exactly these keys** (strings in double quotes, tags JSON array):
   `key` (= EN slug, same in both files) · `slug` (per language, ASCII kebab, TR without diacritics) · `title` (H1, human) · `subtitle` (≤ 300, aim ≤ 200) · `date` (YYYY-MM-DD, same in both files) · `category` (EN: AI Agents | MarTech | Creative Technology | Automation | Engineering; TR: AI Agent'ları | MarTech | Kreatif Teknoloji | Otomasyon | Mühendislik) · `tags` (2–4 from: #AI #AGENTS #MCP #ADS #N8N #AUTOMATION #CREATIVE #VIDEO #COST #CODE #RAG #LOCALIZATION #WORKFLOWS #DESIGN; same in both files) · `read_time` ("<n> min", round(words/230), min 3) · `seo_title` (≤ 51 — the page title appends " · KazeOS" (9 chars) and must stay ≤ 60; keyword first, sentence case) · `seo_description` (≤ 155; build enforces ≤ 160).
3. **Body**: 1,100–1,800 words EN; TR is a natural rewrite of similar substance (TR word counts run ~80–85 % of EN — fine). First 40–60 words answer the query directly. `##` sections (never `#`), sentence-case specific headings, short paragraphs, burstiness. End with a concrete "what I'd do Monday" style section, never "Conclusion"/"Sonuç".
4. **Site directives — required in every post, both languages**:
   - `:cmd[<command>]` ≥ 2: a button that runs a REAL terminal command: help, whoami, about, ls, quests, lab, `open <quest-key>` (forge, catapult, dna, scrying, babel, mcp, watch, night, treasury, workshop, guild, leanbot, mimario, social, medi), cv, contact, loot, date, echo, neofetch, albasay, figlet, fortune, walk, roll d20, forge, feed alba, `/`, pipes like `figlet hi | lolcat`. Never hidden/joke commands (sudo, rm, hackkaze, love, speak friend, fusrodah).
   - `:::chart{caption="…"}` exactly 1: wraps ONE markdown table whose 2nd column is plain numbers (`98.5`, no `%`, no thousands separators in the numeric column), closes with `:::`. **Caption ≤ 80 characters** (`CAPTION_MAX`, else it silently renders as a plain table). Numbers only from facts.md or a linked source.
   - `:alba[phrase]{coat=tabby say="…"}` ≤ 1, optional: **say ≤ 40 characters** (`SAY_MAX`), one line, only where genuinely funny. coat is always `tabby`.
   - A game or interaction in a post, if any, comes from that post's own main idea. No site decoration (yarn, dice, Alba toys) as a post's game.
5. **Links**: quest pages `/en/quests/<slug>` / `/tr/quests/<slug>` (slugs: creative-factory, cadapult, creative-dna, scrying-pool, babel-gate, summoning-circle, watchtower, night-watch, treasury, artificers-workshop, guild-hall, leanbot, mimario, social-media-agent, medi-ai); sibling posts `/en/research/<en-slug>` / `/tr/research/<tr-slug>`. 1–2 quest links + 1–3 sibling links per post. External claims: inline link to a page you OPENED and that says it; date-sensitive facts phrased "at the time of writing (Month YYYY)".
6. **Turkish**: address the reader as **"sen"** everywhere (the UI does: "Kendi reklamını yap"); natural, active, "-yor" present; dev terms in English (agent, pipeline, workflow, prompt, deploy); "yapay zeka" spelled consistently within a post; Turkish number format in prose (1.842, %72, 98,5) but plain numbers in chart columns.
7. **Voice**: first person, dry, concrete, one light joke at most, one D&D/LOTR wink at most. Kaze's real cases (from facts.md) over hypotheticals; illustrative code/examples labelled "illustrative".

## DON'T
- Invent anything first-person: numbers, clients, people, dates, causes ("we found it by…", "we chose X because…"), migrations, tools used. If facts.md doesn't say it, write it as general advice or leave it out.
- Name competitors or people; mention "entegrai"; show money amounts not in facts.md; describe the leave flow in the present tense (it was moved to an in-house system).
- Use any phrase on the anti-slop list (writer-brief.md §Anti-slop): AI vocabulary (delve, landscape, crucial, seamless, robust, leverage…), "not just X, it's Y", rule-of-three everywhere, ", ensuring…" tails, vague "experts say", section-closing recaps, bold-label bullets, Title Case headings, "Key takeaways"/"Neden önemli?", emoji, exclamation marks, > 2 em dashes, TR "…mektedir" chains / "bu bağlamda" / "son derece" / "önemli bir rol oynamaktadır".
- Use the plan's tags if they're not in the allowed set; cite help-centre roots or URLs you didn't open; copy a prototype sample/draft back.

## Process (what worked on 2026-12-16)
1. Research agent → plan (titles, slugs, keywords EN/TR, intent + why-now with sources, anchoring facts, outline, sources, internal-link map, cannibalisation table).
2. Writer agents in parallel (2–3 posts each, both languages), each given writer-brief.md + facts.md + the plan. Tell them: only create their own files, no builds/git/db.
3. Editor agents (fresh eyes, never the writers) with editor-brief.md: facts, sources, slop, TR naturalness, "sen".
4. Mechanical checks (the PostToolUse hook `.claude/hooks/blog-lint.mjs` runs on every save; run it on all: `node .claude/hooks/blog-lint.mjs content/blog/*.md`).
5. `npm run db:extract` → `npx vitest run src/server/markdown src/server/data` (every post must render both languages with ≥ 2 cmd buttons and 1 chart, ≥ 800 words; seo limits).
6. Look at 2–3 posts in a browser (desktop + iPhone 13): TOC, chart toggle, cmd buttons open the terminal with a way back, no overflow at 360 px.

## Publish (order matters)
1. If a migration changed: `supabase db push` (dry-run first).
2. Seed the live DB BEFORE pushing code (previews build against the live DB; pushing a schema change first fails the build with a ZodError): get temp creds with `supabase db dump --dry-run | grep "^export PG"` into a 0600 file in the scratchpad, build `SUPABASE_DB_URL`, run `SUPABASE_DB_ROLE=postgres npm run db:seed` (add `-- --prune` if a post was removed or renamed: upsert never deletes), delete the creds file. Never print them.
3. Commit (end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`), push `v2`; wait for the preview; `node scripts/seo-check.mjs --vercel <preview-url>`.
4. Production = push `v2:main` (Kaze approved go-live on 2026-12-16; still confirm for big changes). Then `node scripts/seo-check.mjs https://kazeai.dev` and `INDEXNOW_KEY=270ce4d197afbbb98cf87467681c162f node scripts/indexnow.mjs /en/research/<slug> /tr/research/<slug>`.
