import type { ComponentProps } from "react";
import { siteComponents } from "@/features/research/ui/prose/components";

/** A paragraph of a quest's body: the window's lead text. */
function Lead(props: ComponentProps<"p">) {
  return <p {...props} className="lead" />;
}

/**
 * How a quest body (markdown, server/markdown) renders on the site: the
 * post directives, and paragraphs as the quest window's leads.
 */
export const questComponents = { ...siteComponents, p: Lead };
