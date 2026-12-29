/**
 * The sanitizer allowlist (rehype-sanitize). Strict on purpose: only what
 * markdown + GFM + the site's directives produce survives. No `class`, no
 * `style`, no event handlers, no raw HTML (remark-rehype already drops it;
 * this is the second line), and links/images only to safe protocols.
 * Images are then narrowed to the hosts the CSP loads (`allowedImage` in
 * ./enhance.ts).
 *
 * Ids are prefixed with `s-` (DOM clobbering protection): a `## Heading`
 * becomes `id="s-heading"`, the anchor the contents list scrolls to.
 */
import type { Options } from "rehype-sanitize";
import { WORK_IDS } from "@/features/research/model/withoutAi";
import {
  COATS,
  KOS_ALBA,
  KOS_CHART,
  KOS_CMD,
  KOS_WITHOUT_AI,
} from "./directives";
import { KOS_PLAY } from "./play";

export const ID_PREFIX = "s-";

export const sanitizeSchema: Options = {
  strip: ["script", "style"],
  clobberPrefix: ID_PREFIX,
  clobber: ["id", "name", "ariaDescribedBy", "ariaLabelledBy"],
  tagNames: [
    "p",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "em",
    "strong",
    "del",
    "code",
    "pre",
    "a",
    "img",
    "ul",
    "ol",
    "li",
    "input",
    "blockquote",
    "details",
    "summary",
    "hr",
    "br",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    KOS_CMD,
    KOS_ALBA,
    KOS_CHART,
    KOS_WITHOUT_AI,
    KOS_PLAY,
  ],
  attributes: {
    a: ["href", "title"],
    img: ["src", "alt", "title"],
    code: [["className", /^language-[\w+#-]{1,30}$/]],
    h2: ["id"],
    h3: ["id"],
    h4: ["id"],
    h5: ["id"],
    h6: ["id"],
    ol: ["start"],
    ul: [["className", "contains-task-list"]],
    li: [["className", "task-list-item"]],
    input: [["type", "checkbox"], ["disabled", true], "checked"],
    th: [["align", "left", "right", "center"]],
    td: [["align", "left", "right", "center"]],
    [KOS_CMD]: ["cmd"],
    [KOS_ALBA]: [["coat", ...COATS], "say"],
    [KOS_CHART]: ["caption"],
    [KOS_WITHOUT_AI]: [["work", ...WORK_IDS]],
    [KOS_PLAY]: ["kind", "ask"],
  },
  required: { input: { type: "checkbox", disabled: true } },
  protocols: {
    href: ["http", "https", "mailto"],
    src: ["https"],
  },
  ancestors: {
    li: ["ol", "ul"],
    summary: ["details"],
    tbody: ["table"],
    thead: ["table"],
    tr: ["table"],
    th: ["table"],
    td: ["table"],
  },
};
