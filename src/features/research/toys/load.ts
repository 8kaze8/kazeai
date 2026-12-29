/** One chunk per toy, fetched when its post is read and the toy is shown. */
import type { KitToyId } from "./registry";
import type { ToyModule } from "./types";

export const LOAD: Readonly<
  Record<KitToyId, () => Promise<{ toy: ToyModule }>>
> = {
  stretch: () => import("./stretch"),
  windup: () => import("./windup"),
  wall: () => import("./wall"),
  flipbook: () => import("./flipbook"),
  stamp: () => import("./stamp"),
  tags: () => import("./tags"),
  domino: () => import("./domino"),
  ghosts: () => import("./ghosts"),
  magnet: () => import("./magnet"),
  dial: () => import("./dial"),
  pigeon: () => import("./pigeon"),
  cables: () => import("./cables"),
  plug: () => import("./plug"),
};
