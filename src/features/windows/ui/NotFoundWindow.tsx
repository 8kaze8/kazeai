/**
 * The 404 window (content.js `V[404]`, P-WM-17): "404. You shall not pass."
 *
 * Why not just `notFound()`: with Cache Components, a page-level
 * `notFound()` is caught by a *client* error boundary, which React cannot
 * run while rendering HTML on the server, so Next answers 404 with an empty
 * `<html id="__next_error__">` shell and paints the 404 in the browser
 * (verified on this build: no body text in the HTML).
 *
 * Instead the page renders this window itself (server-rendered, localized),
 * and `<NotFoundStatus>` throws `notFound()` inside its own `<Suspense>`.
 * Next sets the response status from an access fallback thrown inside a
 * Suspense boundary and keeps everything outside it (app-render.js
 * `htmlRendererErrorHandler`). With `ensureStatic = "navigation"` the whole
 * render finishes before the response starts, so the status is a real 404.
 */
import { Suspense } from "react";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/link";
import { getBlock } from "@/server/data";
import { CloseWindowButton } from "./buttons";
import { NotFoundStatus } from "./NotFoundStatus";
import { Pane } from "./Pane";

export async function NotFoundPane({ locale }: { locale: Locale }) {
  const c = await getBlock(locale, "notFound");
  return (
    <Pane id="404">
      <h1 tabIndex={-1}>{c.heading}</h1>
      <p className="lead">{c.lead}</p>
      <div className="row">
        <Link className="btn main" href="/quests">
          {c.back}
        </Link>
        <CloseWindowButton label={c.turn} />
      </div>
    </Pane>
  );
}

export function NotFoundWindow({ locale }: { locale: Locale }) {
  return (
    <>
      <NotFoundPane locale={locale} />
      <Suspense fallback={null}>
        <NotFoundStatus />
      </Suspense>
    </>
  );
}
