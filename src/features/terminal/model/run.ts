/**
 * Public hook for other rooms (terminal.js `KOS.runInTerminal`): open the
 * terminal tab and run a command in it. Posts use it for their runnable
 * `:cmd[…]` snippets (P-POST-12), passing their own href so the terminal
 * prints "Sent from the Research Lab. Back to the post".
 *
 * Tiny on purpose: importing it does not load the terminal; the terminal
 * chunk loads when its tab opens and then picks up the queued command.
 * `"/"` opens the slash palette instead of running anything.
 */
import { bus } from "@/features/os/model/bus";
import { getShellBridge } from "@/features/os/model/shell-bridge";
import { send } from "./session";

export function runInTerminal(cmd: string, from?: string): void {
  // The shell hears about it first (`sl` brings the camera to the Desk).
  bus.emit("lab-run", { cmd });
  getShellBridge()?.openApp("terminal");
  send(from ? { cmd, from } : { cmd });
}
