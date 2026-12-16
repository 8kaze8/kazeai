/**
 * Sanitized hast → React elements (hast-util-to-jsx-runtime). The only way
 * post markup reaches the page: no HTML strings, no innerHTML.
 */
import type { Root } from "hast";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import type { ElementType, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { KOS_ALBA, KOS_CHART, KOS_CMD } from "./directives";

/** What each directive element is rendered with (site or admin preview). */
export type DirectiveComponents = Record<
  typeof KOS_CMD | typeof KOS_ALBA | typeof KOS_CHART,
  ElementType
>;

export function toReact(
  tree: Root,
  components: DirectiveComponents,
): ReactNode {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    // Custom tag names are not in JSX.IntrinsicElements; the map is typed
    // by DirectiveComponents above instead.
    components: components as Partial<Components>,
    ignoreInvalidStyle: true,
  });
}
