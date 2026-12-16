"use client";
/**
 * App tabs: windows without a route (architecture §4). Each pane is loaded
 * on first open, so none of them weighs on the first page load.
 *
 * Hooks for later phases:
 *   - TODO(P6): replace `terminal` with the real terminal
 *     (`features/terminal/ui/Terminal`). On desktop it should focus its
 *     input when its tab is shown (wm.js `v.focus`).
 *   - `adforge` is the Ad Forge (P5, `features/ad-forge/ui/AdForge`).
 * Panes receive no props: copy comes from `useShell().copy` or their own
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
  terminal: () => <Soon app="terminal" />,
  adforge: AdForge,
  alba: AlbaPane,
  road: RoadPane,
  friend: FriendDoor,
};
