/**
 * Which post has which edge toy. Server-safe: the page only passes the id
 * and its copy on; `load.ts` fetches the one toy a post needs.
 */
export const POST_TOYS = {
  "ai-slop-where-i-draw-the-line": "paper",
  "ai-ad-localization-pipeline": "stretch",
  "ai-agents-for-marketing": "windup",
  "ai-coding-agent-guardrails-hooks-code-review": "wall",
  "ai-video-ad-pipeline-storyboard-to-video": "flipbook",
  "automated-ad-launch-human-approval": "stamp",
  "creative-analytics-ad-creative-taxonomy": "tags",
  "durable-workflows-ai-pipelines": "domino",
  "finops-generative-ai-phantom-costs": "ghosts",
  "hybrid-search-rag-production-lessons": "magnet",
  "meta-tiktok-ads-claude-mcp": "dial",
  "n8n-hr-automation-leave-requests-applicant-screening": "pigeon",
  "n8n-vs-zapier-vs-make-ai-workflows": "cables",
  "what-is-mcp-model-context-protocol": "plug",
} as const satisfies Record<string, string>;

export type ToyId = (typeof POST_TOYS)[keyof typeof POST_TOYS];
/** Toys built on the kit; the paper pile came first and has its own hands. */
export type KitToyId = Exclude<ToyId, "paper">;

export const toyOf = (key: string): ToyId | null =>
  Object.hasOwn(POST_TOYS, key)
    ? POST_TOYS[key as keyof typeof POST_TOYS]
    : null;

/** Every toy has these; its handles' names come on top. */
export interface ToyText {
  name: string;
  /** What to do with it, in a few words; gone after the first touch. */
  hint: string;
  back: string;
  hide: string;
  show: string;
}
