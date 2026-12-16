/**
 * Quest demos by `demoKey` (P5). Each entry is a lazy loader for a client
 * component that receives the quest's validated `demo` content.
 *
 * TODO(P5): register forge, dna, mcp, watch, leanbot, mimario, social and
 * medi here, e.g. `forge: () => import("./forge/ForgeDemo").then((m) =>
 * m.ForgeDemo)`. Until then the slot renders nothing.
 */
import type { ComponentType } from "react";
import type { DemoKey, QuestDemo } from "@/content/demo";

export interface DemoProps {
  demo: QuestDemo;
}

export type DemoLoader = () => Promise<ComponentType<DemoProps>>;

export const DEMOS: Partial<Record<DemoKey, DemoLoader>> = {};
