import { env } from "@/lib/env";
import { getProfile } from "@/server/data";

/**
 * `/cv.pdf` (P-DEC-02, P-ASSET-08): a 307 to the CV in the public Storage
 * bucket `documents`, at the path the admin set (`site_profile.cv_path`).
 *
 * Why a redirect and not a proxy: the PDF is served by the Storage CDN with
 * the Content-Type it was uploaded with, no function runs per download and
 * no bytes go through this app. 307 (not 308) so browsers never cache the
 * target: replacing the CV from the admin (same or a new path) takes effect
 * as soon as the `profile` cache tag is revalidated.
 *
 * Route handlers have no root params: the locale is passed explicitly (the
 * CV path is language-neutral; English is the canonical row).
 */
export async function GET() {
  const profile = await getProfile("en");
  if (!profile) return new Response("Not found", { status: 404 });
  const path = profile.cvPath.split("/").map(encodeURIComponent).join("/");
  const target = new URL(
    `/storage/v1/object/public/documents/${path}`,
    env.NEXT_PUBLIC_SUPABASE_URL,
  );
  // Saved as "Kadir-Zeyrek-CV.pdf", not "cv.pdf" (E-17): Storage answers
  // `?download=<name>` with a Content-Disposition of that name.
  const who = profile.name
    .replace(/\(.*?\)/g, "")
    .trim()
    .normalize("NFD")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .replace(/\s+/g, "-");
  target.searchParams.set("download", `${who || "CV"}-CV.pdf`);
  return new Response(null, {
    status: 307,
    headers: { Location: target.href },
  });
}
