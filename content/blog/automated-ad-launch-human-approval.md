---
key: automated-ad-launch-human-approval
slug: automated-ad-launch-human-approval
title: "Tens of thousands of ads, one human approval at a time: how our automated ad launch works"
subtitle: "A plan, a person-bound approval code, a chain of gates in a row, and a launch that stops the moment it can't verify something."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#AUTOMATION", "#WORKFLOWS"]
read_time: 6 min
seo_title: "Automated ad launch with human approval gates"
seo_description: "Automated ad launch on Meta and TikTok with a human in the loop: expiring approval codes, a chain of gates, fail-closed linking, minutes per launch."
---

- A person approves the plan with a code that expires.
- One gate says no, and nothing opens in the ad account.
- If the system can't verify a link, the launch stops.

An automated ad launch takes a plan (campaigns, ad sets, creatives, budget), gets a human to approve it, then creates everything through the Meta and TikTok APIs with checks at every step.

Ours has launched tens of thousands of ads on Meta and TikTok since May 2026. A launch takes minutes, human approval included, and anything it can't verify stops it.

The speed doesn't come from removing the human. It comes from removing the clicking.

## The problem: creative volume outran manual launching

At NativeMinds we make ads for a portfolio of apps, kitUP being the best known, in 20+ languages. Monthly creative output grew several-fold within a year, and launching by hand stopped scaling long before that.

Nobody uploads thousands of creatives a month by hand, picks the right ad account for each, copies the naming convention correctly and sets the budget right every time. People get tired. Tired people paste the wrong budget.

Meta is pushing the same way. On its [first-quarter 2025 earnings call](https://s21.q4cdn.com/399680738/files/doc_financials/2025/q1/Transcripts/META-Q1-2025-Earnings-Call-Transcript-1.pdf) it said the goal is for a business to name an objective and what it will pay per result, "and then we just do the rest."

Launching has to keep up with that volume and stay safe while it does.

## Plan before launch

Every launch starts as a plan. The plan opens nothing in any ad account. It's a document the system writes and a person reads.

What I'd insist a launch plan shows the approver:

- which platform and ad account, and which campaign and ad sets will be created
- which creatives go where, by name, so a wrong file is visible before it ships
- the budget, and the cap it sits under
- what happens if something fails halfway

The [AWS Agentic AI Lens](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec04-bp02.html) lists "insufficient context" as an anti-pattern in human review: if the reviewer only sees the proposed action, approval becomes a formality.

A plan is how you give context without making someone read logs.

## Person-bound, time-limited approval codes

Once a plan exists, a person approves it with a code, and the code has two properties.

It's bound to a person. The code belongs to whoever approved, so every launch has a name on it. When someone asks "who launched this?" six weeks later, the answer isn't "the system".

It also expires. Monday's approval for Monday's plan shouldn't still be valid on Thursday, when the budget or the creatives may have changed. With a short life, a stale plan has to be approved again.

Both matter twice over when launches start from chat.

Plenty of our launches start with someone talking to Claude, and the same approval step applies there; [running Meta and TikTok ads through Claude and MCP](/en/research/meta-tiktok-ads-claude-mcp) covers that side.

## A chain of sequential gates

After approval, the launch passes through a chain of gates, in order: a permission gate, a signature, a one-time code and a few more.

In general terms, a permission check asks whether this person may launch into this account at all.

A signature ties the launch to the exact plan that was approved, so an edited plan can't ride on an old approval. A one-time code can't be replayed.

The list is ours. The shape is what I'd copy into any system. The gates run in sequence, so gate 4 never runs if gate 3 failed, and there's no "most of them passed".

A gate that can't decide, because an API timed out or data is missing, counts as a failure.

And all of it happens before the first write: nothing is opened in the ad account until the gates and the verify step are done.

A simplified sketch of the pattern (illustrative, not our production code):

```ts
type Gate = { name: string; check: (p: Plan) => Promise<boolean> };

async function runGates(plan: Plan, gates: Gate[]) {
  for (const gate of gates) {
    let ok = false;
    try {
      ok = await gate.check(plan);
    } catch {
      ok = false; // can't decide = no
    }
    if (!ok) throw new Error(`Launch stopped at gate: ${gate.name}`);
  }
}
```

The `catch` that returns `false` is the whole philosophy in one line. You shall not pass, unless you can prove you should.

:::play{kind=sort ask="Does the gate let this launch through, or stop it?"}
- Goes through
  - The approver may launch into this account

    A clear yes, so the next gate runs.
  - The plan is identical to the approved one

    The signature matches the plan, so the approval still counts.
- Stops
  - The permission check timed out

    The gate can't decide, so the answer is no.
  - One budget changed after the approval

    The signature belongs to the old plan. The new one needs approval.
  - The one-time code was already used

    It works once. Ask for a new one.
:::

## Verify: generating missing ad sizes automatically

Verify checks the creatives before anything opens. The typical problem is boring: say a creative exists in 1:1 and the placement wants 9:16. A human would notice, sigh, and go resize it.

Our verify step generates the missing sizes instead.

Here the creative pipeline and the launch pipeline meet, and it's why I think of them as one system: [The Creative Factory](/en/quests/creative-factory) makes the creatives, and the launcher makes each one fit where it's going.

If you want to make one ad instead of reading about tens of thousands, :cmd[forge] opens a toy version in the terminal.

## Tiered budget caps and fail-closed creative→ad linking

Only after verify does anything open: the campaign and ad sets, under a tiered budget cap. Tiered means a small test and a large scale-up don't share one ceiling.

The numbers below are made up to show the shape, not our settings:

:::chart{caption="Tiered budget caps, relative ceiling per tier (illustrative)"}
| Tier | Relative cap |
|---|---|
| New creative test | 1 |
| Validated winner | 5 |
| Scale-up | 25 |
:::

Budget is still a human decision; the cap makes sure the human's decision is the one that happens.

The last step links each creative to its ad. If the system can't verify a creative→ad link, it stops. No skipping that ad and carrying on.

A launch that half-succeeds quietly is worse than one that fails loudly, because the half nobody noticed keeps spending.

The launch itself is a durable workflow, like every pipeline in the Marketing OS (all on Vercel Workflow), so it picks up from the last finished step after a crash.

Durable workflows have their own post: [durable workflows for AI pipelines](/en/research/durable-workflows-ai-pipelines). The [Meta Marketing API](https://developers.facebook.com/docs/marketing-api/) and [TikTok API for Business](https://business-api.tiktok.com/portal/docs) are the two ends it writes to.

## Results, May to December 2026

Tens of thousands of ads went out automatically on Meta and TikTok, across thousands of ad sets. A launch takes minutes with a human approving. And several times more creatives were actually tested than before.

That last one is the number I care about. An uploaded creative that never spends teaches you nothing, so "tested" is the honest metric for a launcher.

Volume is easy to brag about; tested creatives are what the budget actually learns from.

To see the flow as a toy, :cmd[open catapult] runs a small launch through plan, gates, verify and open, and shows where it stops. The portfolio page is [The C'ad'apult](/en/quests/cadapult).

## Limits, and what I'd do differently

More creatives isn't automatically better. An [AdExchanger piece on Andromeda](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/) makes the point that when creative supply far outweighs budget, "learning slows, delivery fragments."

A fast launcher makes that mistake easier to make at scale. The launch system should make it cheap to test, and someone still has to decide what's worth testing. That's where [creative analytics](/en/research/creative-analytics-ad-creative-taxonomy) comes in.

The human is the bottleneck, by design. Those few minutes include approval. If approvals pile up, launches wait.

I'd rather have that than the alternative, but it means approval has to be quick to read, which puts the pressure back on the plan.

A cap stops an overspend. It won't tell you the campaign was a bad idea. Spend tracking and caps on the generation side are a separate problem, covered in [FinOps for generative AI](/en/research/finops-generative-ai-phantom-costs).

If I were starting again, I'd build the verify step and the fail-closed rule first, before the happy path. Every launch tool demos well when nothing goes wrong.

## Where I'd start on Monday

Take your current launch checklist and mark every item a machine could check before the first API write. Those become gates.

Make each one return "no" when it can't decide, and put the plan, with names and budgets on it, in front of one person who approves with a code that expires. The rest is plumbing.

For the other agents around the launcher, see [AI agents for marketing](/en/research/ai-agents-for-marketing).
