/**
 * Quest demos by `demoKey` (P5). Each entry is a lazy loader for a client
 * component that receives the quest's validated `demo` content, so no demo
 * weighs on a page that does not show it.
 */
import type { ComponentType } from "react";
import type { DemoKey, QuestDemo } from "@/content/demo";

export interface DemoProps {
  demo: QuestDemo;
}

export type DemoLoader = () => Promise<ComponentType<DemoProps>>;

export const DEMOS: Partial<Record<DemoKey, DemoLoader>> = {
  forge: () => import("./forge/ForgeDemo").then((m) => m.ForgeDemo),
  dna: () => import("./dna/DnaDemo").then((m) => m.DnaDemo),
  mcp: () => import("./mcp/McpDemo").then((m) => m.McpDemo),
  watch: () => import("./watch/WatchDemo").then((m) => m.WatchDemo),
  leanbot: () => import("./leanbot/LeanbotDemo").then((m) => m.LeanbotDemo),
  mimario: () => import("./mimario/MimarioDemo").then((m) => m.MimarioDemo),
  social: () => import("./social/SocialDemo").then((m) => m.SocialDemo),
  medi: () => import("./medi/MediDemo").then((m) => m.MediDemo),
  catapult: () => import("./catapult/CatapultDemo").then((m) => m.CatapultDemo),
  scrying: () => import("./scrying/ScryingDemo").then((m) => m.ScryingDemo),
  babel: () => import("./babel/BabelDemo").then((m) => m.BabelDemo),
  night: () => import("./night/NightDemo").then((m) => m.NightDemo),
  treasury: () => import("./treasury/TreasuryDemo").then((m) => m.TreasuryDemo),
  workshop: () => import("./workshop/WorkshopDemo").then((m) => m.WorkshopDemo),
  guild: () => import("./guild/GuildDemo").then((m) => m.GuildDemo),
};
