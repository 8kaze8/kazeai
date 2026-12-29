---
key: ai-coding-agent-guardrails-hooks-code-review
slug: ai-coding-agent-guardrails-hooks-code-review
title: "Guardrails for AI coding agents: nine hooks, one AI reviewer, 2,200+ merged PRs"
subtitle: "How we let agents co-author most of our commits without letting them push to main, drop a table or print a secret."
date: 2026-12-16
category: Engineering
tags: ["#CODE", "#AGENTS", "#AI"]
read_time: 5 min
seo_title: "AI Code Review and Guardrails for AI Coding Agents"
seo_description: "AI code review that scales: 9 Claude Code hooks, a local AI reviewer and ~21.5K tests behind 2,200+ merged PRs. The setup, with real numbers."
---

- Hooks stop dangerous agent actions before they run.
- An AI reviewer sorts its findings: blocker, fix, note.
- Tests get tested too, and a person approves every merge.

AI code review works when it sits inside a stack of guardrails.

Ours: deterministic hooks block dangerous agent actions before they run, an AI reviewer checks every PR against the repo's written standard, tests and mutation testing catch more, and a human approves every merge.

We go fast because we trust that stack, and we trust it because we test it.

For context, the repo is the Marketing OS I co-lead at NativeMinds. Over eight months we merged 2,200+ PRs, and ~68% of commits were co-authored with AI agents.

I led our adoption of Claude Code and the Agent SDK and wrote the company-wide AI tooling standards. This post is the guardrail half of that story.

## The review bottleneck is real

Two surveys from this year put numbers on it.

[Sonar's developer survey](https://www.sonarsource.com/blog/state-of-code-developer-survey-report-the-current-reality-of-ai-coding/) (January 2026) found developers say 42% of the code they commit is AI-generated or assisted, all but 4% don't fully trust it, and only 48% always verify it before committing.

[LeadDev's AI Code Review Report 2026](https://leaddev.com/the-ai-code-review-report-2026/) (November) found 45% say review capacity is the biggest drag on delivery, and only 26% fully understand the AI code they review.

:::chart{caption="2026 surveys, % of respondents (rows 1–3 Sonar, 4–5 LeadDev)"}
| Finding | Percent |
|---|---|
| Don't fully trust AI-generated code | 96 |
| Always verify AI code before committing | 48 |
| Share of committed code that is AI-generated or assisted | 42 |
| Review capacity is the biggest drag on delivery | 45 |
| Fully understand the AI code they review | 26 |
:::

Agents write faster than people read. Keep review fully manual and it becomes the queue; skip it and you merge code nobody understands.

My way out was to move every check I could to places that don't need a human's attention, and save the human for the decision.

## Our loop: plan, implement, three reviews, verify, one PR

Every task follows the same shape:

1. A plan, written down before any code.
2. The implementation, usually by an agent, in a branch.
3. Three independent reviews.
4. Verification: run it, test it, show it works.
5. One PR.

The last step matters more than it sounds. An agent left alone will happily fix four unrelated things on the way. Four small PRs get read; one large one gets skimmed.

## Nine hooks that block, and only humans unblock

[Claude Code hooks](https://code.claude.com/docs/en/hooks) run automatically at fixed points in the agent's lifecycle. A hook can be a shell command, an HTTP endpoint, an MCP tool call, a prompt or a subagent.

A `PreToolUse` hook sees the tool call before it executes and can block it: with a shell command, exit with code 2 and the call is stopped, with your stderr message shown to the agent as the reason.

We run nine of them. They block:

- pushing to main
- force-pushing
- destructive SQL
- printing secrets
- pushing without lint and tests passing first
- running migrations any way other than the one approved command

Only a human can lift a block. A rule the agent can argue with is a suggestion.

Here is an illustrative minimal hook, not one of our production files, just to show how small they are:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/no-force-push.sh"
          }
        ]
      }
    ]
  }
}
```

```bash
#!/bin/bash
# .claude/hooks/no-force-push.sh
cmd=$(jq -r '.tool_input.command // ""')
if echo "$cmd" | grep -Eq 'git push.*(--force|[[:space:]]-f([[:space:]]|$))'; then
  echo "Blocked: force-push needs a human." >&2
  exit 2
fi
exit 0
```

Two notes from the docs I take seriously. Exiting 0 with no output doesn't *approve* anything; it means the hook has no decision to report, and the normal permission flow continues.

And the `if` pattern filter on hooks is best-effort, so the docs send you to [permission rules](https://code.claude.com/docs/en/permissions) for a hard deny. Hooks are a second wall, not the only one.

If you want the same idea applied to tools that touch ad accounts instead of repos, the governance section of [What is MCP](/en/research/what-is-mcp-model-context-protocol) covers it.

## A local AI reviewer: blocker, fix, note

The reviewer runs locally and reads every PR against the repo's written standard.

It looks hardest where any careful reviewer would: code that spends or moves money, security, the database, and API exposure, meaning what a change makes reachable from outside.

Findings come in three levels. A blocker stops the merge. A fix should be addressed in this PR. A note is for the human to weigh.

No PR merges without a human approval, whatever the reviewer says. The reviewer advises; a person signs.

I'd defend the three levels in any design review. A reviewer that reports everything at the same volume trains people to ignore it by Wednesday. One that rarely says "blocker" gets listened to when it does.

:::play{kind=sort ask="Sort the findings: what stops the merge, what gets fixed in this PR, what is a person's call?"}
- Blocker
  - A live API key is committed in a config file

    Anyone who can read the repo can use the key. The merge stops and the key gets replaced.
  - An endpoint returns any customer's invoices without checking who asks

    The change opens private data to the outside. The merge stops.
- Fix
  - An error message names the wrong form field

    It's plainly wrong, but no money, data or access is at risk. Correct it in this PR.
  - A new function breaks the repo's written naming rule

    The standard is clear and the change is small, so it belongs in this PR.
- Note
  - This working function might read better as two

    Nothing is broken and no rule is broken. A person weighs it.
:::

Secrets and spend show up in both the hooks and the reviewer on purpose. In a codebase that calls paid generative APIs, a leaked key or a missing cap is a bill. The cost side has its own post: [FinOps for generative AI](/en/research/finops-generative-ai-phantom-costs).

## Tests as a guardrail: ~21.5K tests and 22/22 mutants

An agent will make tests pass. Whether they mean anything is a separate question, so we test the tests.

The repo has ~21.5K tests in 1,545 files. Count alone proves little, which is why we ran mutation testing.

[Stryker's docs](https://stryker-mutator.io/docs/) describe it plainly: it inserts small bugs ("mutants") into your code and runs the tests; if a test fails, the mutant is killed, and if all tests pass, it survived. In our run, the suite caught 22 of 22.

Twenty-two is a small sample, and I'd rather say so than wave it around. It does tell me the tests guarding the mutated code fail when they should. You want that property before you trust an agent's "all green".

## Skills and specialist agents: the repo standard as code

Rules in a wiki get forgotten. Rules the agent loads when the job calls for them don't.

We keep 35 project [skills](https://code.claude.com/docs/en/skills): packaged procedures for the jobs we repeat, such as running a migration the one approved way. On top sit 9 specialist agents with memory.

The AI reviewer checks against the same repo standard the skills encode, so the agent that writes the code and the agent that reviews it answer to one written rulebook. Two people's memories would drift.

The other place agents write code is at night. A triage agent picks up production errors, investigates them and opens fix PRs, so most errors now have a fix waiting before anyone wakes up.

Each one still needs a human's approval to merge. That story is in [durable workflows for AI pipelines](/en/research/durable-workflows-ai-pipelines).

## What I'd copy first

If I set this up again, I'd write the company-wide AI tooling standards on day one. Then, in this order:

1. Hooks for the irreversible things first: push to main, force-push, destructive SQL, secrets. Four small scripts.
2. Humans as the only way to lift a block. Otherwise it's a speed bump.
3. One written repo standard, with both the coding agent and the reviewer pointed at it.
4. Three finding levels in AI code review: blocker, fix, note.
5. Mutation tests on a slice of the suite before trusting "tests pass" from an agent.
6. One task, one PR. Review capacity is the scarce resource; spend it on small diffs.

The workshop where all of this lives is the [Artificer's Workshop](/en/quests/artificers-workshop), one click away: :cmd[open workshop]. And if you'd like to know who's writing this, :cmd[whoami].
