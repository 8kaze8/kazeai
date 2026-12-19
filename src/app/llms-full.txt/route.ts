import { kazeDossier } from "@/server/seo/twins";

/** `/llms-full.txt`: the same file as /kaze.md, under the common name. */
export async function GET() {
  return new Response(await kazeDossier(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
