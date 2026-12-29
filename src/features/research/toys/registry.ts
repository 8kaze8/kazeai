/**
 * Which post has which edge toy. Server-safe: the page only passes the id
 * and its copy on; `load.ts` fetches the one toy a post needs.
 */
export const POST_TOYS = {
  "ai-slop-where-i-draw-the-line": "paper",
  "ai-ad-localization-pipeline": "stretch",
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
  back: string;
  hide: string;
  show: string;
}
