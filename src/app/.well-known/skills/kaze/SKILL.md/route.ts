import { agentMarkdown } from "@/server/seo/agentResponse";
import { kazeSkill } from "@/server/seo/twins";

/** The Kaze skill (agentskills.io SKILL.md): how an agent reads the site. */
export async function GET() {
  return agentMarkdown(await kazeSkill());
}
