---
key: ai-slop-where-i-draw-the-line
slug: ai-slop-where-i-draw-the-line
title: "I build with AI every day. Here's where I draw the line"
subtitle: "AI slop is work nobody owned, whatever wrote it. Five lines I hold on a platform where ~68% of commits are co-authored with agents."
date: 2026-12-19
category: Engineering
tags: ["#AI", "#CODE", "#CREATIVE"]
read_time: 5 min
seo_title: "AI slop vs AI-assisted work: where I draw the line"
seo_description: "AI slop is work nobody read or checked before it shipped. Five lines I hold where ~68% of our commits are co-authored with AI agents."
---

- AI slop is work nobody owned, whatever wrote it.
- Read all of it, check every fact, then sign it.
- Money and production get a wall, and a person decides.

AI slop is work that nobody owned: text nobody read before sending it, a claim nobody checked. Whether a model helped write it is a separate question.

On the platform I co-lead, ~68% of commits are co-authored with AI agents, and I'm fine with that number. What I won't ship is something nobody would sign.

If you only have thirty seconds, here are my five lines:

- I don't send what I haven't read.
- AI doesn't get to invent facts about me.
- Dangerous actions hit a wall, not a guideline.
- I say when AI helped.
- A person decides when something ships.

The rest of this post is why, with the receipts.

## This month the internet had the same fight three times

On r/gamedev, a post arguing that the ["all or nothing" AI stigma is hurting small indies](https://www.reddit.com/r/gamedev/comments/1ynxxxb/the_all_or_nothing_ai_stigma_is_hurting_small/) had more than 1,300 upvotes and 750 comments in late December 2026.

The author's point: "we have collapsed ten completely different things into one radioactive word."

On r/webdev, a developer wrote that a client returned [16 pages of AI slop as website feedback](https://www.reddit.com/r/webdev/comments/1ynz9t4/client_sent_us_16_pages_of_ai_slop_as_website/). Reading and annotating the document took them four hours.

And on LinkedIn, everybody is arguing about how much of the feed is written by machines.

GPTZero's browser extension has scanned 43 million posts across nine platforms since February, and the company [flagged these shares as AI](https://gptzero.me/news/scrolling-through-ghosts) for June to October 2026:

:::chart{caption="Posts flagged as AI, Jun–Oct 2026, % (GPTZero)"}
| Platform | Flagged |
|---|---|
| LinkedIn | 41.6 |
| Facebook | 24.8 |
| X | 13.1 |
| YouTube | 5.1 |
| Reddit | 4.4 |
:::

Take that with salt. It's a detector's verdict, and detectors guess.

The webdev story is the one I keep thinking about. I don't know whether the client read those sixteen pages. I know who spent four hours finding out what was in them, and it wasn't the person who pressed send.

## Line 1: I don't send what I haven't read

This is the whole rule. The other four are this one wearing different hats.

At work, agents write a big share of the code, so the first reader is a local AI code reviewer.

It reads every PR against the repo's written standard: does the change fit the code around it, is it good code, and does it read like slop. Findings come back as blocker, fix or note. So far it has reviewed 129 PRs.

Yes, that's an AI checking AI for slop. It works because it answers to a written standard and it never gets the last word. No PR merges without a human approval, whatever the reviewer says.

The reviewer advises; a person signs. Every creative and every localized version a pipeline produces gets checked by a human before it ships.

Reading costs time, and that's the point. If something isn't worth my time to read, it isn't worth yours. The developer in that thread paid four hours for someone else's shortcut.

The setup behind this, hooks plus an AI reviewer, has its own post: [guardrails for AI coding agents](/en/research/ai-coding-agent-guardrails-hooks-code-review). Or open the dungeon room where it lives: :cmd[open workshop].

## Line 2: AI doesn't get to invent facts about me

While rebuilding this site, I wrote in the design brief that Alba is a black cat.

The design agent looked at the reference images I'd uploaded and politely disagreed: she's a :alba[brown tabby with a white chest]{coat=tabby say="Tabby. Write it down."}.

It was right. I had typed a detail from nowhere.

So the rule binds me too. Every first-person fact on this site comes from one fact file that I keep. Numbers carry their qualifiers ("~68%", never a bare "68%").

If a draft says "we chose X because Y" and the file doesn't say it, the sentence goes, including in drafts I wrote myself.

A model filling a gap with something plausible is the cheapest kind of slop, because it reads fine. You only notice when it's about you.

:::play{kind=spot ask="Fact file: Mira's bakery, opened 2021, ~40 loaves a day, closed Mondays. Which sentence has to go?"}
- [ ] Mira's bakery opened in 2021.

  The file gives the year. It stays.
- [ ] It bakes ~40 loaves a day.

  The number is in the file, and it kept its "~".
- [x] Mira closes on Mondays because the market is quiet.

  The file has the day but no reason. The "because" was filled in, and it reads fine.
- [ ] You can't buy bread there on a Monday.

  Different words, same fact: the file says closed Mondays.
:::

## Line 3: dangerous actions hit a wall, not a guideline

Some actions are expensive to get wrong. Pushing to main, force-pushing and destructive SQL are the usual examples.

In our repo, hooks stop actions like these before the agent's command runs, and only a human can lift a block.

A rule the agent can argue with is a suggestion. I don't want suggestions between an agent and the production database.

This is where the "all or nothing" crowd and I partly agree. Some things should be nothing. I just draw that circle around a short list of actions and leave the tool outside it.

## Line 4: I say when AI helped

The research doesn't make this one easy. A pre-registered study with 647 people, [Blissful (A)Ignorance](https://arxiv.org/abs/2501.15678v1), found strong negative effects on how people judged a sender once a message was disclosed as AI-generated.

When AI use wasn't highlighted, readers showed no skepticism at all. The same paper notes that 46% of its participants had used AI to write messages in the previous two weeks.

So honesty has a price, at least today. I pay it anyway.

My job is building things with AI. Hiding the tool would be like a carpenter hiding the saw.

Trust also compounds in the wrong direction: the day someone finds out you hid it, every earlier piece gets re-read with suspicion.

## Line 5: a person decides when something ships

Agents are good at producing options. Picking one is taste, and taste is the part I don't hand over.

At work this is literal. Our ad rule engine can run in shadow mode, where it logs what it would do without doing it, and it has a kill-switch. People decide budget. Every launch waits for a human approval.

On this site it means the jokes and the D20 are my calls, even when an agent drafted the code that rolls the die. You can test its mood with :cmd[roll d20].

## Where I'm happy to use AI

None of the above is anti-AI. My yes list, roughly in order of how much I lean on it:

- first drafts of code, then tests for that code
- research summaries, as long as I open the sources myself
- a first pass at a translation, which a human then approves
- structure and editing for posts like this one

For the record: the opinions and the lines in this post are mine. Claude helped me structure and edit it, and I read every line before it went up.

## A slop check you can run on Monday

Before you send, post or merge something an AI helped with, ask:

1. Did I read all of it, or just the top?
2. Is every fact about me, my team or my numbers from a source I could point to?
3. If it touches money or production, is there a wall, or only a good intention?
4. Would I be fine with the reader knowing AI helped?
5. Would I sign it?

Five yeses and it isn't slop, however it was made. One no and it's worth another ten minutes.

If you want to see what I build when I hold myself to this, :cmd[quests] lists it all, with the numbers I'm allowed to share.
