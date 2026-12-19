import { agentJson } from "@/server/seo/agentResponse";
import { skillIndexes } from "@/server/seo/twins";

/** Agent skills discovery (Cloudflare RFC v0.2.0). */
export async function GET() {
  return agentJson((await skillIndexes()).v2);
}
