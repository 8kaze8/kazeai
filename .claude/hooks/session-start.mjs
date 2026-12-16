// SessionStart: a short orientation so every session works the same way.
const msg = `KazeOS v2 (kazeai.dev). Working copy: /Users/kaze/Projeler/kazeai-v2 (never ~/Desktop/KAZE/Projeler/kazeai — iCloud). Branch v2; main = production.
Project skills: kazeai-blog (posts EN+TR, facts, anti-slop, :cmd/:::chart/:alba), kazeai-quest (add/rework quests + demos), kazeai-content (copy, seed layers, live DB order: migrate → seed → push), kazeai-design (look, motion, voice, a11y), kazeai-ship (definition of done, deploy, SEO checks). Load the matching skill before working.
Facts about Kaze: only .claude/skills/kazeai-blog/facts.md. Hooks lint posts, check quest wiring, format, enforce size limits and guard secrets/pushes.`;
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: msg } }));
