---
key: meta-tiktok-ads-claude-mcp
slug: meta-tiktok-ads-claude-mcp
title: "Running Meta and TikTok ads through Claude and MCP: what chat-started launches taught us"
subtitle: "Meta and TikTok now ship ad MCP servers. Why we run both through our own MCP layer instead, what an agent may do there, and why budget stays human."
date: 2026-12-16
category: MarTech
tags: ["#MCP", "#ADS", "#AGENTS"]
read_time: 6 min
seo_title: "Meta Ads MCP: Meta and TikTok ads with Claude"
seo_description: "Meta and TikTok now ship ad MCP servers. Why we run both through our own MCP layer instead: approval gates, undo and one tool set."
---

- Meta and TikTok both have official ad MCP servers now.
- We run both through our own layer, with our own gates and log.
- The agent applies a budget. A person picks the number.

A Meta Ads MCP server lets an AI agent such as Claude read reporting and create or edit campaigns, ad sets and ads through the Model Context Protocol.

Meta [opened its hosted server to developers](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/) in July 2026, and TikTok [announced its own](https://digiday.com/marketing/tiktok-launches-mcp-server-to-let-ai-agents-run-campaigns/) in May. Connecting one is the easy part. Deciding which actions the agent may take is the actual work.

Our user acquisition (UA) team at NativeMinds does that work in production. Hundreds of ad launches were started by talking to Claude, and the team makes budget and status changes the same way every day.

All of that runs through our own MCP layer over our own launch pipeline, not the official servers.

Below: why that layer is the better choice for a team that launches every day, and what stays out of the agent's hands.

## Meta and TikTok both shipped ad MCP servers in 2026

Meta's [Ads MCP server](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview) is Meta-hosted and works with any MCP-compatible agent. On the read side it covers reporting, signal health, the account activity log and existing A/B tests and lift studies.

On the write side it can create and edit campaigns, ad sets and ads, plus catalogs and tests. New campaigns, ad sets and ads [start paused](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-tools-ad-creation-and-management), and your AI client asks before activating them.

At the time of writing (December 2026) Meta says it is [rolling tools out gradually](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/), so not every tool is there
for every account.

Agencies that connect their own Meta app to
manage other businesses' accounts need advanced access to the
`ads_mcp_management` permission, which goes through app review.

At TikTok World in May, TikTok announced an Ads MCP server and a developer toolkit so marketers can connect their own agents to plan, launch and optimize campaigns.

Its [documentation](https://business-api.tiktok.com/portal/docs/tiktok-ads-mcp-server/v1.3) now calls it the TikTok for Business MCP Server and lists about 400 tools, from campaigns and reporting to catalogs and audiences.

I haven't used it in production, so I won't describe what it can't do yet.

If you're new to MCP itself, the short version is in
[What is MCP](/en/research/what-is-mcp-model-context-protocol).

## Why we built our own layer

The official servers are a fine way to try Claude on one ad account. For a
team that launches every day, on two platforms, from a shared creative
library, our own layer does things a platform server can't:

|                      | Official server          | Your own layer                         |
| -------------------- | ------------------------ | -------------------------------------- |
| Setup                | Connect and authenticate | Build, host and secure a server        |
| Platforms            | One per platform         | Meta and TikTok behind the same tools  |
| Creative library     | Whatever you upload      | Your tagged library, already approved  |
| Checks before launch | Platform validation      | Your own gates, in your order          |
| Audit                | Platform activity log    | Per-person log you control             |
| Undo                 | None found in the docs   | Built into every write                 |
| Company rules        | Meta: rules per account  | Our caps, naming and winner protection |

Every row on the right is a reason we kept the layer. The biggest one: our launches don't start from nothing.

A launch at NativeMinds takes minutes with a human approving, and it runs through a chain of gates (permission, signature, one-time code…) before anything goes live.

That pipeline, with its approval codes and tens of thousands of launched ads, is its own post: [automated ad launch with human approval](/en/research/automated-ad-launch-human-approval). Claude doesn't replace those gates.

It's a new front door to them, and the screen, the schedule and the chat all go through the same door with the same rules.

A platform server can't know our approval codes, our creative DNA or which ad set is a winner we promised to protect. Our layer knows all three.

The official server is still a good first step if you run one platform, one
brand and upload creatives by hand. Once you launch daily or on both
platforms, you'll want your own layer.

## What the UA team actually asks Claude

The requests are small and specific. These are illustrative paraphrases of
the kind, not quotes:

- launch this creative set for this product in these languages
- pause these ad sets
- move this campaign's budget to the number I give you
- write a rule that alerts me when spend spikes without installs

Launches make the headline.

Most of the daily work, though, is small edits like the middle two, and that's where chat earns its keep: instead of clicking through Ads Manager to change one budget, a manager types one sentence and approves one plan.

## The approval loop: plan, approve, apply, undo

Every write goes through four steps, whether it's a launch, a budget change
or a new rule for Sentinel, our rule engine.

1. Plan. Claude calls the tool, and the tool returns what it _would_ do:
   which objects, old values, new values.
2. Approve. The person reads it and confirms. No confirmation, no change.
3. Apply. The server makes the change under that person's role and logs it
   with their name.
4. Undo. Writes through our company Knowledge Base keep a 7-day undo window.

UA writes Sentinel rules this way too. Sentinel reads ad set and campaign metrics every 15 minutes and can notify, scale, pause or start.

A rule written by chat still goes through plan and approval, and the engine has a kill-switch, shadow mode and an action cap behind it.

More on that side in [AI agents for marketing](/en/research/ai-agents-for-marketing), or open the tower directly: :cmd[open watch].

## Read vs write: what the agent never does alone

Reading is cheap and safe, so we're generous with it. Writing is where we're
strict.

One line we don't cross: humans decide budget. Claude can apply a budget change after a person gave the number and approved the plan. It does not pick the number.

Sentinel can scale within rules a person wrote, under an action cap. Nobody hands an agent a blank cheque and a target ROAS and hopes for the best.

:::play{kind=spot ask="Four messages to an ad agent. Which one hands it the budget decision?"}
- [ ] "Set the recipe app campaign to $80 a day."

  A person picked the campaign and the number. The agent only applies them.
- [ ] "Show me yesterday's spend by campaign, highest first."

  This only reads. No money moves.
- [x] "Move more money to whatever looks best today."

  How much, and to which campaign? The agent has to choose both.
- [ ] "Cut this campaign's budget from $50 to $30."

  It changes money, but the person already made the decision.
:::

Meta's design points the same way.

Its [agent rules](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/) "define the actions an AI agent can and cannot take on a given ad account or catalog", for example reading performance data without changing budgets, campaigns or creative.

Meta also describes starting accounts read-only or approval-required and widening access over time. That's the order I'd follow on either path.

The rules can also cap money: one can [deny any budget increase above 20%](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-rules-best-practices), for example. They are in limited availability, so check whether your business has them.

## Permissions: platform rules vs your own roles

The two models answer different questions.

Meta's rules sit on the account: what may any agent do here. Our roles sit on the person: what may this human do through their agent, across every account and both platforms.

A designer and a UA manager see different tools, and the audit log records which person approved what.

You probably want both. Platform rules are your outer wall, the last check
even if your own layer has a bug. Person-level roles are what let you answer
"who changed this?" on a Monday morning.

## Limits to expect

Access tokens expire, and an agent doesn't notice until a call fails
mid-task. On TikTok's server the authorization itself [lasts 30 days](https://business-api.tiktok.com/portal/docs/tiktok-ads-mcp-server/v1.3), then you reconnect. Check token health on a schedule, not on use.

Both [Meta](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/rate-limiting) and [TikTok](https://business-api.tiktok.com/portal/docs/rate-limits/v1.3) throttle API calls. A chatty agent that re-reads the whole
account to answer every question burns quota your scheduled jobs needed.
Cache reads.

Attribution is the platform's opinion. When Claude says "this ad set has the best ROAS", it's repeating what the platform attributed.

Useful, not truth. We also run our own checks on a fixed clock, so nobody depends on the platform's view alone:

:::chart{caption="How often our own automated checks run, minutes between runs"}

| Check                                      | Minutes |
| ------------------------------------------ | ------- |
| Sentinel reads ad set and campaign metrics | 15      |
| Verdict engine re-scores every creative    | 360     |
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
3. Once you launch every day, or on more than one platform, build your own
   MCP layer over your pipeline. One set of tools, your gates, your log, your
   undo. It's the part that paid off most for us.
4. Keep budget numbers human. Let the agent apply them, not choose them.
5. Log every write with a person's name. The first "who did this?" arrives
   sooner than you think.

The launch pipeline behind all of this is in the dungeon as the
[Cadapult](/en/quests/cadapult):
:cmd[open catapult].
