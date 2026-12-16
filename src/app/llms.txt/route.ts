import { llmsMarkdown } from "@/server/seo/twins";

/**
 * `/llms.txt` (https://llmstxt.org): a short, accurate summary of who Kaze
 * is and a list of every quest and article as plain markdown, for agents
 * and LLM crawlers. English; published content only. Static: built at
 * deploy time and refreshed through the content cache tags.
 */
export async function GET() {
  return new Response(await llmsMarkdown(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
