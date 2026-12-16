---
key: n8n-hr-automation-leave-requests-applicant-screening
slug: n8n-hr-automation-leave-requests-applicant-screening
title: "n8n HR automation: 373 leave requests and 2,219 job applications later"
subtitle: "Two HR workflows I built on n8n, a 91-node leave flow and a rule-based applicant screen, with the numbers and the parts worth copying."
date: 2026-12-16
category: Automation
tags: ["#N8N", "#AUTOMATION", "#WORKFLOWS"]
read_time: 6 min
seo_title: "n8n HR automation: leave requests and applicant screening"
seo_description: "n8n HR automation from production: a Slack leave flow with a ~1 h median decision, and rule-based screening of 2,219 applications. Architecture inside."
---

n8n HR automation works best on requests that already arrive in a predictable
shape: a leave request in Slack, a job application through a form. The
workflow routes each one through the right people, records the decision in
Airtable and tells everyone what happened. I built two of these at
NativeMinds: leave requests (373 handled, median ~1 h to a decision; the
company has since moved leave to its own in-house system) and applicant
pre-screening (2,219 applications).

Below: how both are built, what the numbers showed, and the design choice
I'd defend hardest. The screen runs on rules. There's no LLM in it.

## Why HR paperwork is the best first automation

If you're new to n8n and want a first production workflow, HR is a good
place to start. The process already exists on paper and the rules are
written down somewhere. Nobody enjoys the waiting either. A leave request that sits in a
manager's DMs for days annoys two people at once.

It's also forgiving. A bug in an ad launch can spend money. A bug in a leave
flow sends a Slack message to the wrong person, and you fix it before lunch.
You learn webhooks, waits, approvals and error branches on something where the
worst case is mildly embarrassing.

The quest page for these flows is [the Guild Hall](/en/quests/guild-hall): :cmd[open guild] has a small
demo where you request a day off and then approve it yourself, as manager and
HR.

## Leave requests: the 91-node Slack flow

The path is short to describe:

1. An employee requests leave in Slack.
2. The manager approves or rejects.
3. HR approves or rejects.
4. The approved leave lands in Airtable and the calendar, and appears in a
   daily leave report.

It takes 91 nodes because each of those arrows hides real work: looking up who
the manager is, handling a rejection at either step, telling the employee at
every stage, writing to two systems, and building the daily report on a
schedule.

A few mechanics matter more than the rest if you build one yourself.

Approvals are pauses. In n8n you send the approver a message with approve and
reject buttons, then stop until someone clicks. n8n's
[Wait node](https://docs.n8n.io/build/flow-logic/wait/) can resume after a set
time or when a webhook fires, so the button click is the webhook. Keep each
pause small and named, because a paused execution you can't identify at a
glance is a support ticket waiting to happen.

Airtable is the record, Slack is the conversation. Whatever the Slack thread
says, the Airtable row is what HR trusts. Write the decision there first, then
send the messages.

Make the daily report its own scheduled workflow, not a branch of the request
flow. Request handling reacts to events; reporting runs on a clock. Mixing the
two makes both harder to debug. (Scheduled jobs at a much larger scale have
their own problems, covered in
[durable workflows for AI pipelines](/en/research/durable-workflows-ai-pipelines).)

## What the numbers showed

Across 373 requests:

- 96% were approved.
- The median time to a decision was ~1 hour.
- 74% were decided within 24 hours.
- Monthly requests grew ~4.5×, from about 11 to 51 at the peak.

The 96% says something about what the approval step is for. Almost nobody gets
turned down, so gatekeeping is a small part of the flow's job. Most of it is
speed and a clean record: nobody has to chase a manager, and HR doesn't have
to rebuild the calendar from memory.

The 74% within 24 hours is the number I look at more. The median is fast, but
roughly a quarter of requests wait longer than a day. If I were extending the
flow, a reminder to the approver after a few hours would be first on the list.

None of this involves luck, for the record. No step in this flow does a
:cmd[roll d20].

## Applicant pre-screening with Tally, n8n and Airtable

The second flow handled applications for two roles, Product Manager and UA
Manager. The architecture is three tools:

- Tally hosts the application form. On each submission, Tally
  [sends the response](https://tally.so/help/webhooks) to a webhook URL as JSON
  in a POST request. You can turn on a signing secret, so every request carries
  a SHA-256 signature you can check before trusting the payload.
- n8n receives the webhook and applies the pass/filter rules.
- Airtable stores every applicant and the outcome.

Applicants who don't pass the rules get an automatic rejection email. Everyone
else goes to a human.

The rules are plain checks against the form answers. No scoring model, no
prompt, no CV-to-job-description similarity.

## Why I'd keep an LLM out of the filter

I build LLM workflows all day, and this screen has no model in it. I'd defend
that for two reasons, with one caveat.

The law treats AI in hiring as a serious matter. The EU AI Act's
[Annex III](https://artificialintelligenceact.eu/annex/3/) lists, as
high-risk, AI systems intended for recruitment or selection, "in particular to
place targeted job advertisements, to analyse and filter job applications, and
to evaluate candidates". In Türkiye, Article 11 of the personal data protection
law [KVKK, No. 6698](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5)
gives people the right to object when a result against them comes from
analysis done solely by automated systems. I'm not a lawyer, and this isn't
legal advice. That alone is a reason to pick the design that's easiest to
explain.

A rule can be explained in one sentence. "You were filtered because the form
says X" is a reply a candidate can understand and contest. "The model scored
you 0.41" is not.

The caveat: rules are automated too. A rule-based filter still makes automated
decisions about people, so the criteria should be written down, agreed with the hiring
manager, and reviewable. Keeping the model out removes a black box; it doesn't
remove responsibility.

## 2,219 applications later: what a human still reads

:::chart{caption="Applications for two roles, by outcome, count"}
| Outcome | Applications |
|---|---|
| Filtered by rule | 1165 |
| Sent to a human | 1054 |
:::

Of 2,219 applications, 1,165 (52%) were filtered automatically, and 1,150
rejection emails went out. The other 1,054 reached a person.

At 3 to 5 minutes per application, the filtered half is ~110–185 hours of
reading saved. That's an estimate, and it only counts reading time, not the
emails nobody had to write.

The part I like: the human pile is still about half. The screen took out the
applications that failed the stated rules, and people read everything else.

## The pieces I'd make reusable from day one

If I were starting both flows again, these are the parts I'd pull into
sub-workflows straight away. A sub-workflow is called from other workflows like
a function, and n8n can
[convert a selection of nodes into one](https://docs.n8n.io/build/flow-logic/convert-to-sub-workflows/).

- "Ask someone and wait": post a Slack message with buttons, pause, return the
  decision. Both approval steps in a leave flow have this shape.
- "Write the record": create or update the Airtable row and fail loudly if it
  doesn't work.
- "Tell the person": one place that formats and sends status updates, so the
  wording stays consistent.
- "Verify the webhook": check Tally's signature before anything else runs.

Leave requests are the one workflow :alba[the cat]{coat=tabby say="I request 16 hours of nap leave."} has
opinions about, though she has never filed one.

## What I'd tell an HR team starting out

- Start with leave requests. The process is known and the risk is low.
  People also notice when a request gets answered in an hour.
- Make Airtable (or whatever you use) the source of truth, and treat Slack as
  the notification layer.
- Measure time to decision from day one. "Median ~1 hour, 74% within 24 hours"
  told me more than any feedback form would.
- Screen applications with rules you could say to a candidate's face, keep a
  human on everything that passes, and write the criteria down.
- If you're still picking a tool, I compared the options in
  [n8n vs Zapier vs Make](/en/research/n8n-vs-zapier-vs-make-ai-workflows).
