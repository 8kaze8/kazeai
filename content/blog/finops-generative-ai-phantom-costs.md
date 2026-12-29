---
key: finops-generative-ai-phantom-costs
slug: finops-generative-ai-phantom-costs
title: "FinOps for AI: hunting the ghost rows in a video model's ledger"
subtitle: "Per-call cost metadata, an estimate before every generation, and a ledger reconciled against every invoice, line by line."
date: 2026-12-16
category: Engineering
tags: ["#COST", "#AI", "#VIDEO"]
read_time: 7 min
seo_title: "FinOps for Generative AI: Finding Phantom Costs"
seo_description: "FinOps for AI in practice: per-call cost metadata, a ledger reconciled to the invoice, and how one video model's phantom cost records were found and fixed."
---

- Write the cost on every call, with the vendor's request id.
- Show the price before the generation runs.
- Match rows with the invoice, not totals. A row nobody billed is a ghost.

FinOps for AI means knowing what every generative AI call cost, who made it, and whether the vendor's invoice agrees with you.

I own FinOps for generative-AI spend at NativeMinds, where our Marketing OS makes image and video ads all day.

Below is the setup, and two things it turned up: a gap between our ledger and the invoice, and one video model whose ledger held cost records for work that was never billed.

## Why gen-AI bills surprise you

A normal SaaS bill is boring. Seats times price. Generative AI is billed per unit of output, and the unit changes from model to model.

On [fal.ai's pricing page](https://fal.ai/pricing) most video models are priced per second of output, some image models per image, others per megapixel, and at least one video model per thousand tokens.

A pipeline that touches five models is doing five kinds of arithmetic.

Then there's how video actually gets made. You submit a job. You poll it. Sometimes it fails and you retry, and sometimes the original finishes a minute after the retry did.

Every one of those moments is a place where a cost row can be written twice, or written for something the vendor never charged.

The [FinOps Foundation's AI overview](https://www.finops.org/wg/finops-for-ai-overview/) makes the same point about text models: "The tokens a user types are not always the tokens billed." For video, swap tokens for seconds and attempts.

Nor is this a niche worry. The [State of FinOps 2026 survey](https://www.linuxfoundation.org/press/state-of-finops-survey-ai-value-and-skills-top-priorities-as-finops-matures-across-technology-value-98-manage-ai-90-saas-64-licensing-48-data-center-1) found that 98% of its 1,192 respondents manage AI spend.

:::chart{caption="State of FinOps respondents managing AI spend, % (FinOps Foundation, 2026)"}
| Survey | Managing AI spend |
|---|---|
| Two years earlier | 31 |
| 2026 | 98 |
:::

## Per-call cost metadata: what to record

In our system every generation call carries its own cost metadata. The cost belongs to the call, not to a spreadsheet someone assembles at the end of the month.

The type below is illustrative, not our schema: it's the list of fields I'd refuse to ship without if I started from zero tomorrow.

```ts
type CostRecord = {
  vendorRequestId: string; // the join key for reconciliation
  provider: string;
  model: string;
  unit: "second" | "image" | "megapixel" | "token";
  quantity: number;
  unitPrice: number; // the price you believed at call time
  person: string;
  apiKey: string;
  account: string;
  runId: string;
  stepId: string;
  attempt: number;
  status: "submitted" | "succeeded" | "failed" | "cancelled";
};
```

The last few fields look like bookkeeping. On reconciliation day they're the ones you need. Without the vendor's request id you can't match your rows to their invoice lines.

Without the attempt number, a retry looks exactly like a second ad.

The FinOps Foundation [recommends mapping each API key](https://www.finops.org/wg/finops-for-ai-overview/) to one team, application and cost centre. I'd go further and attribute to a person where you can.

The five MCP servers I built earlier for the design team had per-person endpoints and daily budget caps. "The design team spent a lot" is not a sentence anyone can act on.

## Estimate before you generate

We have a tool that prices a generation before it runs. A tool like that doesn't need to be clever. The arithmetic is duration or image count, times the per-unit price, times variants, times languages.

What matters is when it runs: before the button gets pressed.

An estimate does two jobs. The person pressing the button sees the number first. And you get a baseline.

If the actual cost for one model keeps drifting away from its estimate, either the vendor changed the price or your records are wrong.

Both are worth knowing that week, not at invoice time.

## The ledger: written hourly, reconciled to the invoice

The spend ledger is written every hour, so it grows fast and nobody reads it by hand.

It's one of the scheduled jobs in [The Night Watch](/en/quests/night-watch), the part of the system that runs while nobody is looking; :cmd[open night] shows a toy version of one night.

A ledger on its own proves nothing. It becomes useful when you reconcile it against the vendor invoice, per vendor, per period:

1. Sum your rows for the period, by model.
2. Put the invoice lines next to them.
3. Match on vendor request id where the vendor exposes one.
4. Every difference goes into a named bucket: credits, a price change mid-month, rounding, a failed job the vendor didn't charge.
5. Whatever is left is "unexplained". That bucket has to reach zero.

We reconcile ours against the invoices every period, and that bucket is the one I watch. Two findings on the way are worth telling.

## The ledger gap and the phantom records

At one point our ledger and the invoice disagreed by more than rounding could explain. We found the gap and closed it.

The more interesting one was a single video model with phantom cost records: rows in our ledger with no billed generation behind them. Costs that were recorded but never billed. Found, fixed.

I won't turn this into a post-mortem of our case. In general, these are the common ways a video pipeline grows phantom rows:

- a retry writes a new row, and the original job also completes and writes its own
- a poller records cost on every "completed" check instead of once
- the webhook and the poller both report the same job
- a failed generation is recorded at full price although the vendor didn't charge for it

The cure for all four is the same: one billed job, one row, keyed by the vendor's request id, written idempotently. If a second write arrives for the same id, it updates the row instead of adding one.

:::play{kind=spot ask="The invoice bills jobs A1, B7 and C3 at $0.60 each. Which ledger row is the ghost?"}
- [ ] A1 · video, 6 s · succeeded · $0.60

  A1 is on the invoice: one billed job, one row.
- [ ] B7 · video, 6 s · second attempt · $0.60

  A retry looks suspicious, but the vendor billed B7. The row is right.
- [x] D4 · video, 6 s · failed · $0.60

  The invoice has no D4. The job failed, nobody billed it, and the ledger still wrote the full price.
- [ ] C3 · video, 6 s · succeeded · $0.60

  C3 is on the invoice: one billed job, one row.
:::

A total gap can also understate the problem. Phantom rows push your number up, and calls you forgot to record push it down. They partly cancel.

A small total gap is not proof that the rows are right, which is why the matching in step 3 matters more than the totals in step 1.

Video is where this bites hardest, because one video job gets touched many times between submit and download and each touch is a chance to write.

If you run a video pipeline, start the audit there; I wrote about ours in [the storyboard-to-video post](/en/research/ai-video-ad-pipeline-storyboard-to-video).

## Caps, spike alarms and a kill-switch

Reconciliation is backwards-looking. It tells you what went wrong last month. For this month you need limits that act on their own.

We cap spend per person, per key and per account. Spike alarms run every 5 and 15 minutes. There is a kill-switch for when an alarm turns out to be real.

The designer MCP servers had their own daily caps, and today every employee's Claude can reach company tools over MCP; [the MCP explainer](/en/research/what-is-mcp-model-context-protocol) covers why a tool that anyone can call needs a budget.

You don't have to build all of this yourself anymore. [Cloudflare's AI Gateway added spend limits](https://blog.cloudflare.com/ai-gateway-spend-limits/) in June 2026: dollar budgets per model, provider, user or team.

They have since been [deprecated in favour of Policies](https://developers.cloudflare.com/ai-gateway/features/policies/), in beta as I write this (December 2026). A policy caps spend per hour, day, week or month and rejects the request once the cap is reached.

## What didn't work, and the limits

- The estimate is an estimate. Video length varies and prices change. Treat it as a baseline, not a quote.
- Invoices arrive monthly, so a phantom can live for weeks before reconciliation catches it. The hourly ledger and the alarms are there to shorten that window, not to replace the monthly check.
- Savings figures against manual work are estimates too: they rest on an assumed hourly rate, and nobody sends you an invoice for work you didn't do. FinOps made me suspicious of any number I can't reconcile, including my own.

The whole thing is on [The Treasury](/en/quests/treasury) page; :cmd[open treasury] opens a small game where you strike phantom lines out of a ledger until it matches the invoice. It's the least glamorous quest on the site.

## A FinOps-for-AI checklist for day one

If I had to set this up again next Monday, in this order:

1. Give every call a vendor request id, a person, a key, an account, a run, a step and an attempt number.
2. Price generations before they run, and show the price to the human pressing the button.
3. Write an hourly ledger. Make the writes idempotent on the vendor request id.
4. Reconcile monthly against every invoice and drive "unexplained" to zero. Match rows, not just totals.
5. Audit video models first. Polling and retries are where phantoms breed.
6. Put caps on people, keys and accounts. Add spike alarms and a kill-switch before you need them.
7. Shape your data so it maps onto [FOCUS](https://focus.finops.org/), the FinOps Foundation's open billing format. At the time of writing, version 1.5 has an AI model billing section, and you will eventually want your gen-AI costs next to your cloud costs.

The test is simple: pick any line on last month's invoice and trace it to the person and the run that caused it. If you can't, start with step 1.
