import { agentJson } from "@/server/seo/agentResponse";
import { skillIndexes } from "@/server/seo/twins";

/** Agent skills discovery, v0.1 layout (`files` beside the index). */
export async function GET() {
  return agentJson((await skillIndexes()).v1);
}
