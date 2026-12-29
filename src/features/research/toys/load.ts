/** One chunk per toy, fetched when its post is read and the toy is shown. */
import type { KitToyId } from "./registry";
import type { ToyModule } from "./types";

export const LOAD: Readonly<
  Record<KitToyId, () => Promise<{ toy: ToyModule }>>
> = {
  stretch: () => import("./stretch"),
};
