"use client";
/**
 * App tabs: windows without a route (architecture §4). Each pane is loaded
 * on first open, so none of them weighs on the first page load.
 *
 * The terminal (`features/terminal/ui/Terminal`) focuses its input when its
 * pane is focused on desktop (wm.js `v.focus`). Panes receive no props: copy comes from `useShell().copy` or their own
 * server-provided data, game state from the stores.
 */
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useShell } from "@/features/os/ui/shell-context";
import type { AppId } from "../../model/views";

const Road = dynamic(() => import("./Road").then((m) => m.Road), {
  ssr: false,
});
const AlbaFile = dynamic(() => import("./AlbaFile").then((m) => m.AlbaFile), {
  ssr: false,
});
const Terminal = dynamic(
  () => import("@/features/terminal/ui/Terminal").then((m) => m.Terminal),
  { ssr: false },
);
const AdForge = dynamic(
  () => import("@/features/ad-forge/ui/AdForge").then((m) => m.AdForge),
  { ssr: false },
);
const FriendDoor = dynamic(
  () => import("./FriendDoor").then((m) => m.FriendDoor),
  { ssr: false },
);

function RoadPane() {
  return <Road copy={useShell().copy.road} />;
}
function AlbaPane() {
  return <AlbaFile copy={useShell().copy.albaFile} />;
}

export const APP_PANES: Record<AppId, ComponentType> = {
  terminal: Terminal,
  adforge: AdForge,
  alba: AlbaPane,
  road: RoadPane,
  friend: FriendDoor,
};
