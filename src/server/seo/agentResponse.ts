import "server-only";

/**
 * Responses for the agent-facing files (/kaze.md, /skill.md, the skill
 * indexes). Same content for every client: nothing here varies by user
 * agent. Markdown files point at llms.txt with a `Link` header.
 */
export function agentMarkdown(text: string): Response {
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Language": "en",
      Link: '</llms.txt>; rel="llms-txt"',
    },
  });
}

export function agentJson(data: unknown): Response {
  return Response.json(data, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
