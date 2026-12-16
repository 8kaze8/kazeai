/**
 * What the structured data says about Kaze beyond the profile and links
 * rows: his employer and his fields (Kaze, December 2026). No admin field
 * holds these yet; the role itself is the profile's `role`.
 */

/** `worksFor` (an app studio; kitUP is its best-known app, not his employer). */
export const EMPLOYER = "NativeMinds";

/** `knowsAbout`, in the order Kaze gave them. */
export const KNOWS_ABOUT = [
  "Agentic AI",
  "LLM agents",
  "Model Context Protocol",
  "MarTech",
  "Ad creative automation",
  "n8n",
  "Generative video",
  "RAG",
] as const;
