import type { Metadata } from "next";
import { NotFoundWindow } from "@/features/windows/ui/NotFoundWindow";
import { pageLocale } from "../locale";

/**
 * An unknown slug must render completely before the response starts (that
 * is what makes its 404 real), so navigating to one is allowed to block.
 * Known slugs are prerendered and stay instant.
 */
export const instant = false;

export const metadata: Metadata = { title: "404", robots: { index: false } };

/**
 * Any other path under a language: the 404 window inside the desktop, with
 * a real 404 status (see NotFoundWindow).
 */
export function generateStaticParams() {
  return [{ rest: ["404"] }];
}

export default async function UnknownPage({
  params,
}: PageProps<"/[locale]/[...rest]">) {
  return <NotFoundWindow locale={await pageLocale(params)} />;
}
