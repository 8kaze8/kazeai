/** How the post directives render on the site (server/markdown). */
import { AlbaTrigger } from "./AlbaTrigger";
import { RunInTerminal } from "./RunInTerminal";
import { TableChartToggle } from "./TableChartToggle";

export const siteComponents = {
  "kos-cmd": RunInTerminal,
  "kos-alba": AlbaTrigger,
  "kos-chart": TableChartToggle,
};
