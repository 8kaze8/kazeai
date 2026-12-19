import { agentMarkdown } from "@/server/seo/agentResponse";
import { kazeDossier } from "@/server/seo/twins";

/**
 * `/kaze.md`: the complete record of Kaze for agents (every quest in full,
 * all articles). Static; refreshed through the content cache tags.
 */
export async function GET() {
  return agentMarkdown(await kazeDossier());
}
