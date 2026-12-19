# Brief: write blog posts for kazeai.dev (Research Lab), EN + TR

You write posts for Kadir Zeyrek's ("Kaze") portfolio blog. Each post exists in English AND Turkish. They must rank (real keywords, search intent satisfied) and read like a sharp practitioner wrote them — not like AI content.

## Inputs (read first)
- Fact sheet (the ONLY first-person facts allowed): .claude/skills/kazeai-blog/facts.md
- Plan with your posts' keywords, outline and sources: (the plan you wrote for this batch)
- Voice reference (his own post, read fully): /Users/kaze/Projeler/kazeai-v2/docs/v2/blog/i-hired-an-ai-to-design-my-portfolio.md and its .tr.md

## Output
For each post, two files in /Users/kaze/Projeler/kazeai-v2/content/blog/ (create nothing else; do NOT run builds, git, db scripts):
- `<key>.md` (English) and `<key>.tr.md` (Turkish). `<key>` = the EN slug.
- Front matter, exactly these fields, one per line, strings in double quotes, tags as a JSON array:
```
---
key: <key>
slug: <slug for this language>
title: "<H1, can be longer and more human than the SEO title>"
subtitle: "<one sentence, ≤ 200 chars>"
date: 2026-12-16
category: <AI Agents | MarTech | Creative Technology | Automation | Engineering>  (Turkish file: AI Agent'ları | MarTech | Kreatif Teknoloji | Otomasyon | Mühendislik)
tags: ["#MCP", "#AGENTS"]
read_time: <n> min
seo_title: "<≤ 51 chars (the site appends \" · KazeOS\"), primary keyword near the front>"
seo_description: "<≤ 155 chars, primary keyword, a reason to click>"
---
```
- Tags: 2–4, ONLY from this set (same tags in both languages): #AI #AGENTS #MCP #ADS #N8N #AUTOMATION #CREATIVE #VIDEO #COST #CODE #RAG #LOCALIZATION #WORKFLOWS #DESIGN
- read_time = round(words / 230), min 3.

## Writing rules
- Length: 1,100–1,800 words EN. Turkish is a natural rewrite for Turkish readers (not a literal translation), targeting the TURKISH keyword from the plan; similar length.
- The first 40–60 words answer the search query directly (featured-snippet friendly). Then the experience: what he actually built and measured (from the fact sheet, keep "~"/"estimate" qualifiers exactly). Then practical, specific how-to depth a practitioner would value.
- Structure: `##` sections (no `#` H1 in the body), short paragraphs, a few lists, at most one table; code blocks only where genuinely useful (short, correct). Optionally one `:::chart{caption="…"}` wrapping ONE markdown table of numbers (from the fact sheet or a cited source) and closing `:::` — only if it adds something. Optionally ONE `:cmd[neofetch]`-style mention is NOT needed; skip it unless natural.
- Primary keyword in: title or seo_title, first paragraph, one `##`, seo_description. Secondary keywords naturally, never stuffed.
- Cite external claims with inline links to the authoritative sources from the plan (official docs, studies). Never fabricate a statistic, quote, study, tool feature or URL. If unsure a feature exists, don't claim it. Link to 1–2 of his quest pages with relative links like `[The Night Watch](/en/quests/night-watch)` in EN and `/tr/quests/night-watch` in TR (quest slugs are the same in both languages: creative-factory, cadapult, creative-dna, scrying-pool, babel-gate, summoning-circle, watchtower, night-watch, treasury, artificers-workshop, guild-hall, leanbot, mimario, social-media-agent, medi-ai). Link sibling posts per the plan's internal-link map using `/en/research/<en-slug>` / `/tr/research/<tr-slug>` (take slugs from the plan).
- Voice: first person, calm, dry humour (at most one or two light jokes), concrete. Alba the cat may appear once at most, or not at all.
- BANNED (AI slop): "In today's fast-paced world", "game-changer", "revolutionize", "unlock", "unleash", "delve", "dive into/deep dive", "harness the power", "landscape", "realm", "elevate", "seamless(ly)", "robust", "cutting-edge", "in conclusion", "it's important to note", "let's explore", "whether you're X or Y", rhetorical "But here's the thing", emoji, exclamation marks in prose, em-dash overuse (prefer commas/colons; max 3 em dashes per post), title-case clickbait. Turkish equivalents too ("günümüzün hızla değişen dünyasında", "oyunun kurallarını değiştiren", "devrim niteliğinde", "keşfedelim", "sonuç olarak" as a heading). End with a concrete takeaway section, not "Conclusion".
- Turkish style: natural, everyday professional Turkish; keep dev terms in English where Turkish devs do (agent, pipeline, workflow, prompt, deploy); "yapay zekâ" or "AI" both fine — follow the Turkish keyword. No literal calques.
- Facts discipline: anything about NativeMinds/kitUP/his work must match the fact sheet exactly; no new numbers, clients, people, dates. Don't name competitors. Never mention "entegrai".

## Self-check before finishing (do it)
- Word counts, front matter fields and limits (seo_title ≤ 60, seo_description ≤ 155), tags from the set, slugs from the plan.
- grep your files for every banned phrase (EN + TR) and fix.
- Every number in the post is either in the fact sheet or next to a source link.
- All links are either relative site links from the allowed list or https URLs you actually saw.

Final message: list of files written, word counts (EN/TR) per post, and anything you were unsure about.

## Anti-slop, researched (Wikipedia "Signs of AI writing" field guide; Pangram's data on AI phrasing, incl. Turkish)
Detectors and readers flag CLUSTERS of these. Avoid all of them:
1. **AI vocabulary**: delve, tapestry, intricate, underscore, showcase, foster, pivotal, crucial, vital, key (as filler adjective), landscape, testament, align with, enhance, boast, garner, interplay, notably, realm, navigate (figurative), embark, bustling, vibrant, meticulous, comprehensive, leverage (as verb), empower, streamline, holistic, synergy, paradigm, ever-evolving.
2. **Puffery / significance inflation**: "stands as a testament", "plays a crucial role", "marks a pivotal moment", "highlights the importance of", "reflects a broader trend". Say the plain fact instead.
3. **Negative parallelism**: "It's not just X, it's Y", "not only X but also Y", "This isn't about X. It's about Y." (Turkish: "Sadece X değil, aynı zamanda Y", "Bu bir X değil, bir Y"). Max one in a whole post, ideally zero.
4. **Rule of three everywhere**: triplets of adjectives or clauses in every paragraph. Vary: sometimes one thing, sometimes two, sometimes five.
5. **Superficial -ing tails**: sentences ending in ", ensuring …", ", highlighting …", ", making it …", ", allowing teams to …". Cut or make a new sentence with a concrete subject.
6. **Vague attribution**: "experts say", "studies show", "many believe", "industry reports suggest" — name the source and link it, or drop it.
7. **Uniform rhythm**: every paragraph 3–4 sentences of equal length; every section same shape (intro line, bullet list, summary line). Write with burstiness: a one-line paragraph, then a longer one; some sections without lists.
8. **Section-ending summaries & recap conclusions**: no "In summary", "Overall", "Ultimately", "The bottom line", no paragraph that restates the section. Turkish: "Özetle", "Sonuç olarak", "Kısacası", "Genel olarak" — avoid.
9. **Formatting tells**: bold scattered through sentences, Title Case Headings, bullet lists where each item is "**Label:** sentence", emoji, headings like "Challenges and Future Prospects", "Why It Matters", "Key Takeaways" (EN) / "Neden Önemli?", "Öne Çıkanlar". Use sentence-case, specific headings (e.g. "What broke in week two").
10. **Hedging and assistant voice**: "It's worth noting", "Keep in mind", "Of course", "I hope this helps", "As an AI", disclaimers about knowledge cutoffs. Turkish: "Unutmamak gerekir ki", "Belirtmek gerekir ki", "Dikkat edilmesi gereken nokta".
11. **Em dashes**: AI uses them ~10× more than people. Max 2 per post per language.
12. **Fake specificity / hollow examples**: "For example, a company might…" — use his real cases from the fact sheet or a cited real example.
13. **Questions as transitions**: "So what does this mean?", "The result?" Max one per post.
14. **Turkish-specific**: translated-English syntax (passive chains, "… olması gerekmektedir", "… konusunda önemli bir rol oynamaktadır", "… açısından büyük önem taşımaktadır"), overuse of "oldukça", "son derece", "büyük ölçüde", "bu bağlamda", "bu noktada", "her ne kadar … olsa da" chains. Write how a Turkish engineer talks on a good blog: short active sentences, "-yor" present tense, occasional colloquial touch ("açıkçası", "işin aslı") but sparingly.
Human signals to add instead: a specific moment or mistake ("the first night the alarm fired twice"), an opinion he would defend, a number with its caveat, something he would do differently, plain verbs.
Final pass: read the post aloud in your head; any sentence that could appear in any other company's blog unchanged gets rewritten or deleted.

## Sources discipline (added)
Open every external URL you cite (WebFetch/web search) and confirm it says what you claim before you link it. The plan notes some links are generic help-centre roots or unverified (e.g. Meta Andromeda blog, Asset Studio dubbing, Meta multi-language ads, Advantage+): find the exact page or drop the claim. Product announcements with dates (Meta Ads MCP, TikTok MCP, Anthropic Skills) must be confirmed from a primary or reputable source before you state them.

## REQUIRED: the site's own interactive bits (overrides "skip it" above)
Every post must feel like it belongs on KazeOS, not on any blog. Use the site's markdown directives, in BOTH languages (same directives; labels translated where text):
1. **`:cmd[...]` — at least 2 per post.** Renders as a button that runs the command in the site's terminal. Only real commands: `help`, `whoami`, `about`, `ls`, `quests`, `lab`, `open <quest-key>` (keys: forge, catapult, dna, scrying, babel, mcp, watch, night, treasury, workshop, guild, leanbot, mimario, social, medi), `cv`, `contact`, `loot`, `date`, `echo <text>`, `neofetch`, `albasay <text>`, `figlet <text>`, `fortune`, `walk`, `roll d20`, `forge` (makes an ad in Ad Forge), `feed alba`, `/` (palette), pipes like `figlet hi | lolcat`. Weave them into sentences naturally, e.g. "The launch flow is in the dungeon; :cmd[open catapult] shows its seven gates." or "If you'd rather make one ad than read about eight thousand, :cmd[forge]." Don't use hidden/joke commands (sudo, rm, hackkaze, love, speak friend).
2. **`:::chart{caption="…"}` — at least 1 per post**, wrapping exactly ONE markdown table whose second column is numeric (it renders as a table/bar-chart toggle). Numbers only from the fact sheet or a cited source; caption says the unit/scale. Syntax:
```
:::chart{caption="Run success, %"}
| Month | Success |
|---|---|
| April 2026 | 72 |
| November 2026 | 98.5 |
:::
```
(Turkish file: same structure, Turkish labels/caption; decimal comma is fine in labels but keep the numeric column plain like `98.5`.)
3. **`:alba[...]{coat=tabby say="…"}` — at most 1, optional.** A clickable phrase that makes Alba (the site's cat) react with a short speech bubble (`say`, one line, ≤ 40 chars (hard limit)). Use only where it's genuinely funny, e.g. a phrase about the cat or about something going wrong at night. `coat` is `tabby` (her real coat).
Voice: match the site — the quest pages and his first post (read docs/v2/blog/i-hired-an-ai-to-design-my-portfolio.md and skim /Users/kaze/Projeler/kazeai-v2/supabase/seed/quests.json bodyMd/facts for the house tone): short, dry, concrete, a little D&D/LOTR wink is allowed once (quests, loot, "you shall not pass") but never forced.

## Attention format (Kaze, 2026-12-19: "ADHD-friendly", toys included)
Readers scan in an F/E shape and read every word only when committed (NN/g eyetracking, https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/). Write for the scanner first:
1. The first two paragraphs carry the whole answer. Right after them, a "30 seconds" list (3–6 bullets) that IS the post in miniature.
2. Headings state the claim, not the topic ("Line 1: I don't send what I haven't read", not "Reviewing output"), so reading only the headings tells the story. Start headings and bullets with the information-carrying words.
3. Paragraphs ≤ 4 lines; mix in one-liners. Something to look at or touch roughly every 300 words: a chart, a :cmd button, the Alba line, a short list, a code block.
4. One real, current hook from the week (a thread, a study) with numbers you opened and linked.
5. End with something the reader can do Monday: a checklist or a test, not a summary.
6. Opinion posts are welcome (Kaze's perspective on what interests him), but every first-person fact still comes from facts.md; opinions get confirmed by Kaze before publishing.
