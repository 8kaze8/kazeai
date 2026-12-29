/** How the post directives render on the site (server/markdown). */
import { AlbaTrigger } from "./AlbaTrigger";
import { Play } from "./play/Play";
import { RunInTerminal } from "./RunInTerminal";
import { TableChartToggle } from "./TableChartToggle";
import { WithoutAi } from "./WithoutAi";

export const siteComponents = {
  "kos-cmd": RunInTerminal,
  "kos-alba": AlbaTrigger,
  "kos-chart": TableChartToggle,
  "kos-without-ai": WithoutAi,
  "kos-play": Play,
};
