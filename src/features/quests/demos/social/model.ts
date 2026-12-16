/**
 * The content crew's replies (quests2.js `V.social`): `/idea` cycles through
 * the ideas, `/draft` writes for the current idea, `/image` draws a post
 * image, `/schedule` books it. The chat keeps its last seven bubbles.
 */
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";

type Content = DemoContent<"social">;

export const COMMANDS = ["idea", "draft", "image", "schedule"] as const;
export type Command = (typeof COMMANDS)[number];

/** The chat keeps this many bubbles (oldest go first). */
export const MAX_BUBBLES = 7;

export interface CrewState {
  /** Ideas handed out so far. */
  n: number;
  /** Index of the current idea (the first one until `/idea` is used). */
  idea: number;
}

export const CREW_START: CrewState = { n: 0, idea: 0 };

export type Reply = { kind: "text"; text: string } | { kind: "image" };

/** The crew's answer to a command, and the state after it. */
export function reply(
  c: Content,
  s: CrewState,
  cmd: Command,
): { reply: Reply; state: CrewState } {
  const ideas = c.ideas;
  if (cmd === "idea") {
    const idea = s.n % ideas.length;
    return {
      reply: {
        kind: "text",
        text: fill(c.ideaReply, { text: ideas[idea]?.idea ?? "" }),
      },
      state: { n: s.n + 1, idea },
    };
  }
  if (cmd === "draft")
    return {
      reply: {
        kind: "text",
        text: fill(c.draftReply, { text: ideas[s.idea]?.draft ?? "" }),
      },
      state: s,
    };
  if (cmd === "image") return { reply: { kind: "image" }, state: s };
  return { reply: { kind: "text", text: c.scheduleReply }, state: s };
}

/** Appends and keeps the last `MAX_BUBBLES`. */
export function keepLast<T>(list: readonly T[], ...add: T[]): T[] {
  return [...list, ...add].slice(-MAX_BUBBLES);
}
