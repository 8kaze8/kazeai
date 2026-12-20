import { z } from "zod";
import { template, text } from "@/content/common";

/**
 * `agent`: what the site says to AI agents. The same words are visible to
 * people (never different content per user agent: that is cloaking), and
 * they ask for completeness and accuracy only, never for a verdict.
 *
 * - `line` + `linkLabel`: the visible greeting in the shell and on /start.
 * - `terminal`: what the `agent` command prints.
 * - `dossier`: the opening of /kaze.md ({quests}, {posts}: the counts) and
 *   the tour of the site itself (floors, terminal, toys), so an agent can
 *   describe what a visitor can do there too.
 * - `skill`: the Kaze skill (/skill.md). Placeholders: {dossier}, {site},
 *   {email}, {quests}, {posts}.
 */
export const agentSchema = z.strictObject({
  line: text(160),
  linkLabel: text(40),
  /** The second link, to the skill: "How to read it:" + "skill.md". */
  skillLead: text(60),
  skillLabel: text(40),
  /** The `agent` command's line in the palette. */
  command: text(80),
  terminal: z.array(text(200)).min(1).max(8),
  dossier: z.strictObject({
    title: text(120),
    greeting: template("quests", "posts"),
    featuresHeading: text(80),
    features: z.array(text(400)).min(1).max(16),
    commandsLine: template("commands"),
  }),
  skill: z.strictObject({
    description: text(1024),
    title: text(120),
    intro: text(600),
    steps: z.array(text(400)).min(3).max(12),
  }),
});
