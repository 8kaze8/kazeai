---
key: meta-tiktok-ads-claude-mcp
slug: meta-tiktok-ads-claude-mcp
title: "Running Meta and TikTok ads through Claude and MCP: what chat-started launches taught us"
subtitle: "Official ad-platform MCP servers or your own layer, which actions an agent may take, and why budget stays a human decision."
date: 2026-12-16
category: MarTech
tags: ["#MCP", "#ADS", "#AGENTS"]
read_time: 6 min
seo_title: "Meta Ads MCP: Meta and TikTok ads with Claude"
seo_description: "Meta Ads MCP and TikTok's MCP server let Claude run campaigns. What launching from chat taught us about approvals, undo and budget."
---

A Meta Ads MCP server lets an AI agent such as Claude read reporting and
create or edit campaigns, ad sets and ads through the Model Context Protocol.
Meta [opened its hosted server to developers](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/)
in July 2026, and TikTok
[announced its own](https://digiday.com/marketing/tiktok-launches-mcp-server-to-let-ai-agents-run-campaigns/)
in May. Connecting one is the easy part. Deciding which actions the agent
may take is the actual work.

Our user acquisition (UA) team at NativeMinds does that work in production.
Hundreds of ad launches were started by talking to Claude, and the team makes
budget and status changes the same way every day. All of that runs through
our own MCP layer over our own launch pipeline, not the official servers. Below is
how the two compare, and what stays out of the agent's hands.

## Meta and TikTok both shipped ad MCP servers in 2026

Meta's [Ads MCP server](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview)
is Meta-hosted and works with any MCP-compatible agent. On the read side it
covers reporting, signal health, the account activity log and existing A/B
tests and lift studies. On the write side it can create and edit campaigns,
ad sets and ads, plus catalogs and tests. At the time of writing (December
2026) Meta says it is rolling tools out gradually, so not every tool is there
for every account. Agencies that
manage other businesses' accounts need advanced access to the
`ads_mcp_management` permission, which goes through app review.

At TikTok World in May, TikTok announced an Ads MCP server and a
developer toolkit so marketers can connect their own agents to plan, launch
and optimize campaigns. Digiday's report is the source here; I haven't used
it in production, so I won't describe what it can't do yet.

If you're new to MCP itself, the short version is in
[What is MCP](/en/research/what-is-mcp-model-context-protocol).

## Official server or your own layer?

The official servers are the fastest way to put Claude in front of an ad
account. A layer over your own pipeline is more work. How I'd weigh it:

| | Official platform server | Your own MCP layer |
|---|---|---|
| Setup | Connect and authenticate | Build, host and secure a server |
| Platforms | One per platform | Meta and TikTok behind the same tools |
| Creative library | Whatever you upload | Your tagged library, already approved |
| Checks before launch | Platform validation | Your own gates, in your order |
| Audit | Platform activity log | Per-person log you control |
| Undo | Do it by hand | Built into every write |

We needed the right-hand column because our launches don't start from
nothing. A launch at NativeMinds takes minutes with a human approving, and
it runs through a chain of gates (permission, signature, one-time code…)
before anything goes live. That pipeline, with its approval codes and tens of
thousands of launched ads, is its own post:
[automated ad launch with human approval](/en/research/automated-ad-launch-human-approval).
Claude doesn't replace those gates. It's a new front door to them.

If you run one platform, one brand and you upload creatives by hand, the
official server is probably enough. Start there.

## What the UA team actually asks Claude

The requests are small and specific. These are illustrative paraphrases of
the kind, not quotes:

- launch this creative set for this product in these languages
- pause these ad sets
- move this campaign's budget to the number I give you
- write a rule that alerts me when spend spikes without installs

Launches make the headline. Most of the daily work, though, is small
edits like the middle two, and that's where chat earns its keep: instead of clicking through Ads
Manager to change one budget, a manager types one sentence and approves one
plan.

## The approval loop: plan, approve, apply, undo

Every write goes through four steps, whether it's a launch, a budget change
or a new rule for Sentinel, our rule engine.

1. Plan. Claude calls the tool, and the tool returns what it *would* do:
   which objects, old values, new values.
2. Approve. The person reads it and confirms. No confirmation, no change.
3. Apply. The server makes the change under that person's role and logs it
   with their name.
4. Undo. Writes through our company Knowledge Base keep a 7-day undo window.

UA writes Sentinel rules this way too. Sentinel reads ad set and campaign
metrics every 15 minutes and can notify, scale, pause or start. A rule
written by chat still goes through plan and approval, and the engine has a
kill-switch, shadow mode and an action cap behind it. More on that side in
[AI agents for marketing](/en/research/ai-agents-for-marketing), or open the
tower directly: :cmd[open watch].

## Read vs write: what the agent never does alone

Reading is cheap and safe, so we're generous with it. Writing is where we're
strict.

One line we don't cross: humans decide budget. Claude can apply a budget
change after a person gave the number and approved the plan. It does not pick
the number. Sentinel can scale within rules a person wrote, under an action
cap. Nobody hands an agent a blank cheque and a target ROAS and hopes for the
best.

Meta's design points the same way. Its
[agent rules](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/)
"define the actions an AI agent can and cannot take on a given ad account or
catalog", for example reading performance data without changing budgets,
campaigns or creative. Meta also describes starting accounts read-only or
approval-required and widening access over time. That's the order I'd
follow on either path.

## Permissions: platform rules vs your own roles

The two models answer different questions.

Meta's rules sit on the account: what may any agent do here. Our roles sit
on the person: what may this human do through their agent, across
every account and both platforms. A designer and a UA manager see different
tools, and the audit log records which person approved what.

You probably want both. Platform rules are your outer wall, the last check
even if your own layer has a bug. Person-level roles are what let you answer
"who changed this?" on a Monday morning.

## Limits to expect

Access tokens expire, and an agent doesn't notice until a call fails
mid-task. Check token health on a schedule, not on use.

Both platforms throttle API calls. A chatty agent that re-reads the whole
account to answer every question burns quota your scheduled jobs needed.
Cache reads.

Attribution is the platform's opinion. When Claude says "this ad set has the
best ROAS", it's repeating what the platform attributed. Useful, not truth.
We also run our own checks on a fixed clock, so nobody depends on the
platform's view alone:

:::chart{caption="How often our own automated checks run, minutes between runs"}
| Check | Minutes |
|---|---|
| Sentinel reads ad set and campaign metrics | 15 |
| Verdict engine re-scores every creative | 360 |
:::

Chat hides the blast radius. "Pause the losers" sounds small, so a plan has
to show how many objects it touches. Every time.

And on the official servers, per Meta's own announcement, not every tool
reaches every account yet.

## What I'd do in your seat

1. Connect the official Meta server read-only first, and see what your team
   asks.
2. Write down the actions that touch money. Those need a plan and a human
   approval, on any server.
3. If you run more than one platform, or you need your own pre-launch checks,
   build a thin MCP layer over your pipeline instead of teaching people two
   agents.
4. Keep budget numbers human. Let the agent apply them, not choose them.
5. Log every write with a person's name. The first "who did this?" arrives
   sooner than you think.

The launch pipeline behind all of this is in the dungeon as the
[Cadapult](/en/quests/cadapult):
:cmd[open catapult].
