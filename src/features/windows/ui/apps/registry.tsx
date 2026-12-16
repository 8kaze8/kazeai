"use client";
/**
 * App tabs: windows without a route (architecture §4). Each pane is loaded
 * on first open, so none of them weighs on the first page load.
 *
 * Hooks for later phases:
 *   - The terminal (P6) is `features/terminal/ui/Terminal`; it focuses its
 *     input when its pane is focused on desktop (wm.js `v.focus`).
 *   - TODO(P5): replace `adforge` with the Ad Forge
 *     (`features/ad-forge/ui/AdForge`).
 * Both receive no props: copy comes from `useShell().copy` or their own
 * server-provided data, game state from the stores.
 */
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useShell } from "@/features/os/ui/shell-context";
import type { AppId } from "../../model/views";

function Soon({ app }: { app: AppId }) {
  const { copy } = useShell();
  const title =
    app === "terminal"
      ? copy.chrome.strip.terminal.full
      : copy.chrome.strip.forge.full;
  return (
    <>
      <h2 tabIndex={-1}>{title}</h2>
      <p className="lead later">{copy.ui.soon}</p>
    </>
  );
}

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
  adforge: () => <Soon app="adforge" />,
  alba: AlbaPane,
  road: RoadPane,
  friend: FriendDoor,
};
