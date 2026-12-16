/**
 * Throws `notFound()` so the response is a 404. Render it inside a
 * `<Suspense>` next to the 404 content (see NotFoundWindow).
 */
import { notFound } from "next/navigation";

export async function NotFoundStatus(): Promise<null> {
  notFound();
}
