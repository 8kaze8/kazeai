/**
 * Sanitized hast → React elements (hast-util-to-jsx-runtime). The only way
 * post markup reaches the page: no HTML strings, no innerHTML.
 */
import type { Root } from "hast";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import type { ElementType, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type {
  KOS_ALBA,
  KOS_CHART,
  KOS_CMD,
  KOS_WITHOUT_AI,
} from "./directives";
import type { KOS_PLAY } from "./play";

/** What each directive element is rendered with (site or admin preview). */
export type DirectiveComponents = Record<
  | typeof KOS_CMD
  | typeof KOS_ALBA
  | typeof KOS_CHART
  | typeof KOS_WITHOUT_AI
  | typeof KOS_PLAY,
  ElementType
>;

/** The directives, plus optional element overrides (quest leads). */
export type ProseComponents = DirectiveComponents & { p?: ElementType };

export function toReact(tree: Root, components: ProseComponents): ReactNode {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    // Custom tag names are not in JSX.IntrinsicElements; the map is typed
    // by ProseComponents above instead.
    components: components as Partial<Components>,
    ignoreInvalidStyle: true,
  });
}
