---
key: durable-workflows-ai-pipelines
slug: durable-workflows-ai-pipelines
title: "Durable workflows for AI pipelines: how our run success went from shaky to near-perfect"
subtitle: "Steps, retries and resume for minute-long generation jobs, and a nightly triage agent that turns errors into pull requests a human merges."
date: 2026-12-16
category: Engineering
tags: ["#WORKFLOWS", "#AGENTS", "#CODE", "#AUTOMATION"]
read_time: 7 min
seo_title: "Durable workflows for AI pipelines"
seo_description: "Durable workflows for AI pipelines: steps, retries and resume for long video jobs, plus a nightly agent that turns errors into fix PRs a human merges."
---

- Every finished step is saved, so a crash doesn't start you over.
- Retry the step that failed, not the whole run.
- Make side effects idempotent before you turn on retries.

Durable workflows are code that survives crashes, deploys and flaky vendors.

Each step's result is saved as it finishes, a failed step is retried on its own, and after an interruption the run picks up from the last completed step instead of starting over.

For AI pipelines, where one job can take most of an hour, that's the difference between a retry and a redo.

At NativeMinds every pipeline in our Marketing OS is durable, from creative generation to the ad launch flow.

Over 2026 they ran tens of thousands of times, and run success went from shaky in the spring to near-perfect by November. I wrote 13 of those pipelines.

Below: why AI generation needs this shape, how I'd pick an engine, and the ops that run around it at night.

## Why AI pipelines fail differently

A normal web request takes milliseconds and either works or doesn't. A generation pipeline looks more like this:

- Brief to finished static ad takes minutes. A storyboarded video takes the better part of an hour.
- Several vendors per run: scene planning with one model, frames with another, voice with a third, then a merge. Any of them can time out or rate-limit you.
- Video models are asynchronous: you submit a job and poll until it's done.
- Rerunning a whole pipeline because step six failed means paying for steps one to five again.

Add those up and "just retry the request" stops being an answer. If a video render fails at minute 40, you want to retry the render, not the storyboard.

## Durable execution in plain words

Most of it comes down to four ideas.

Steps: you split the pipeline into units of work. Each one's input and output is recorded.

On [Vercel's Workflow SDK](https://vercel.com/blog/introducing-workflow) a step is a function marked `"use step"`, and the function that orchestrates them is marked `"use workflow"`.

Retries per step: a failing step is retried on its own. In the Workflow SDK, [steps retry up to 3 times by default](https://workflow-sdk.dev/docs/foundations/errors-and-retries), you can change that per step, and you can throw a `FatalError` when retrying is pointless.

Replay: after a crash or a deploy, the workflow function runs again from the top, but completed steps return their recorded results instead of executing.

That's why workflow code has to be deterministic and side effects live in steps.

Sleep and resume: a workflow can wait seconds or days [without consuming resources](https://workflow-sdk.dev/docs/api-reference/workflow/sleep). That's what turns polling from a burning loop into a cheap one.

Here's the shape of a video job. This is a sketch, not our code:

```ts
import { sleep, FatalError } from "workflow";

export async function renderAd(briefId: string) {
  "use workflow";
  const plan = await planScenes(briefId);
  const jobId = await submitVideo(plan);
  for (let i = 0; i < 40; i++) {
    const job = await checkVideo(jobId);
    if (job.status === "done") return await saveVideo(job.url);
    await sleep("30s");
  }
  throw new Error(`video ${jobId} never finished`);
}

async function submitVideo(plan: ScenePlan) {
  "use step";
  const res = await fetch(VIDEO_API, { method: "POST",
    body: JSON.stringify(plan) });
  if (res.status === 400) throw new FatalError("bad request");
  if (!res.ok) throw new Error(`vendor ${res.status}`); // retried
  return (await res.json()).id as string;
}
```

If the deploy lands at loop iteration 17, the run resumes at 17. `planScenes` doesn't run again, and nobody pays for it twice.

:::play{kind=spot ask="The server crashes in the middle of step 3. Which step executes next?"}
- [ ] Step 1 · Plan the scenes · result saved

  The workflow code replays from the top, but this step hands back its saved result.
- [ ] Step 2 · Make the frames · result saved

  The frames are recorded. Making them again would mean paying again.
- [x] Step 3 · Render the video · no result saved

  This is the first step without a saved result, so the work picks up here.
- [ ] Step 4 · Merge video and voice · not started

  It needs the video from step 3, and that doesn't exist yet.
:::

One warning from the docs that I'd put in bold if I used bold: retried steps with side effects must be [idempotent](https://workflow-sdk.dev/docs/foundations/idempotency). Durability gives you "at least once". Exactly once is your job.

## Picking an engine: Vercel Workflow, Temporal, Inngest, Cloudflare, n8n

They all give you steps, retries and resume. The differences are where your code runs and how much infrastructure you want to own.

Vercel's Workflow SDK puts durability as directives in plain TypeScript functions, with `sleep()` that uses no resources while waiting, and [webhooks a workflow can wait on](https://workflow-sdk.dev/docs/api-reference/workflow/create-webhook).

It's what the Marketing OS pipelines run on. Docs: [vercel.com/docs/workflows](https://vercel.com/docs/workflows).

Temporal is the heavyweight, with workflows and activities and its own cluster (self-hosted or cloud).

In January 2026 Temporal shipped an [integration with the AI SDK](https://temporal.io/blog/building-durable-agents-with-temporal-and-ai-sdk-by-vercel) that runs each model call as an activity, so it's recorded and retried after rate limits or network errors.

I'd look at it first with many teams and long-lived workflows. [Docs](https://docs.temporal.io/).

Inngest offers event-driven functions with checkpointing and [a separate retry counter for each step](https://www.inngest.com/docs/durable-execution/guides-and-advanced/error-handling/retries).

Their [essay on durable execution for agents](https://www.inngest.com/blog/durable-execution-key-to-harnessing-ai-agents) makes the point that resuming saves you from repeating expensive LLM calls. [Docs](https://www.inngest.com/docs).

Cloudflare Workflows runs durable steps on Workers, with `step.sleep()` for pauses and [`step.waitForEvent()`](https://developers.cloudflare.com/workflows/build/events-and-parameters/) for a human approval or a webhook. [Docs](https://developers.cloudflare.com/workflows/).

n8n is not a durable execution engine in the same sense, but it has [a retry setting on each node](https://docs.n8n.io/build/understand-workflows/workflow-components/work-with-nodes) and a [Wait node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait) that parks longer waits in the database.

I run 25+ production workflows on it, and my n8n video workshop was mostly about polling loops and state machines: the same problem durable engines solve in code.

When to stay visual and when to move to code is the subject of [n8n vs Zapier vs Make](/en/research/n8n-vs-zapier-vs-make-ai-workflows).

My rule: pick the engine that runs where your app already runs. The concepts transfer. The ops burden doesn't.

## Migration: retiring ~11K lines of a legacy runner

Before the durable pipelines, jobs went through a legacy runner. Moving to durable workflows let us retire ~11K lines of it.

That number is the most honest pitch for durable execution I have.

A hand-rolled runner has to do everything an engine does: track status in a table, decide what's stuck, retry with backoff, remember which step finished, recover after a deploy.

Every one of those is code someone maintains and nobody tests at 3 a.m. With an engine, most of it becomes `"use step"` and a retry policy.

My advice for a migration: one pipeline at a time, starting with the one that fails most. You learn the engine on your worst case, and if it helps, it shows early.

Useful when someone asks why you're rewriting things that "work".

## From shaky to near-perfect run success

:::chart{caption="Illustrative: steps re-executed when step 6 of a 6-step pipeline fails"}
| Approach | Steps re-run |
|---|---|
| Rerun the whole pipeline | 6 |
| Durable retry of the failed step | 1 |
:::

That's the whole argument in one table: the failed step runs again, the five before it return their recorded results.

What I can't hand you is a neat attribution for our own trend, so much from retries, so much from the triage agent.

It isn't a controlled experiment: the engine, the pipelines and the error handling all changed over the same months. What I can say is where durable execution helps by design:

- transient vendor failures get retried at the step instead of failing the run
- deploys stop killing runs in flight
- a 429 can wait for the window instead of crashing ([`RetryableError` with `retryAfter`](https://workflow-sdk.dev/docs/api-reference/workflow/retryable-error) in the Workflow SDK)
- a bad input fails fast with `FatalError` instead of burning three retries on something that will never work

The few runs that still fail are the interesting part. That's where the next fixes come from, which brings me to the night shift.

## Self-running ops: scheduled jobs and error signatures

Around the pipelines there are dozens of scheduled jobs: nightly creative tagging, the hourly spend ledger, spike alarms every 5 and 15 minutes, an alternatives agent every two hours.

The ledger has its own post: [FinOps for AI and phantom costs](/en/research/finops-generative-ai-phantom-costs). The whole night shift is [The Night Watch](/en/quests/night-watch), and :cmd[open night] plays one night of it.

All of that produces errors, and we track them in-house, with every event grouped into a signature.

The usual idea behind a signature is to strip the volatile parts of an error (ids, timestamps, URLs) so a thousand "timeout on job 8f3a…" events collapse into one line you can think about.

An agent reading raw events would drown. So would a human.

## The nightly triage agent: errors in, PRs out, humans still merge

Every night a triage agent reads the day's errors, while :alba[nobody is awake]{coat=tabby say="I am. I saw everything."}.

It investigates each new signature, writes down what it found, and when the cause is in our code it opens a fix PR. Most errors now get a fix PR before anyone wakes up, and nearly all of those PRs get merged.

Read that the right way round, though. Many investigations don't end in a PR, which is what I'd want. An error can be a vendor having a bad hour, where the right fix is "retry handled it".

An agent that opened a PR for every error would be a spam machine.

The agent opens pull requests. It doesn't merge them. Every PR goes through the same review as human code: the local AI reviewer, then a human approval, which is the subject of [guardrails for AI coding agents](/en/research/ai-coding-agent-guardrails-hooks-code-review).

That's the line I'd defend in any architecture review: agents can propose changes to production code at night; humans decide in the morning.

## What didn't work, and the limits

- Durable doesn't mean safe. Replays and retries happily repeat a side effect that isn't idempotent. Anything that spends money or creates something on Meta or TikTok needs an idempotency key. Our [ad launch pipeline](/en/research/automated-ad-launch-human-approval) stops instead of guessing when it can't verify the creative-to-ad link. Same instinct.
- Determinism bites. The Workflow SDK [fixes `Date` and `Math.random`](https://workflow-sdk.dev/docs/foundations/workflows-and-steps) so they don't change on replay. Don't assume another engine does: read its rules, or keep both in steps.
- Retries hide slow rot. A step that succeeds on attempt three every time looks green on the dashboard. Watch attempt counts, not only outcomes.
- Near-perfect is not perfect. Vendors still fail in ways no retry fixes. Some runs need a human, and that's fine.

## What I'd do on Monday

1. Draw your pipeline as steps. If a step costs money or takes more than a few seconds, it's its own step.
2. Pick the engine that runs where your app runs.
3. Make every side effect idempotent before you turn on retries.
4. Use `FatalError` (or your engine's equivalent) for inputs that will never work.
5. Group errors into signatures before you let an agent read them.
6. Let the agent open PRs at night. Let a human merge them in the morning.

If you'd rather see what these pipelines produce than read about how they run, :cmd[open forge] opens [The Creative Factory](/en/quests/creative-factory).
