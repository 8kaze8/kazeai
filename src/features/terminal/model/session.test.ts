import { afterEach, describe, expect, it, vi } from "vitest";
import { bus } from "@/features/os/model/bus";
import { setShellBridge } from "@/features/os/model/shell-bridge";
import { runInTerminal } from "./run";
import { history, receive, remember, send, type Sent } from "./session";

afterEach(() => setShellBridge(null));

describe("terminal session", () => {
  it("remembers commands, dropping consecutive duplicates (P-TERM-05)", () => {
    history.length = 0;
    remember("ls");
    remember("ls");
    remember("help");
    remember("ls");
    expect(history).toEqual(["ls", "help", "ls"]);
  });

  it("queues commands until the terminal mounts, then delivers live", () => {
    const got: Sent[] = [];
    send({ cmd: "neofetch", from: "/research/a-post" });
    const off = receive((s) => got.push(s));
    expect(got).toEqual([{ cmd: "neofetch", from: "/research/a-post" }]);
    send({ cmd: "/" });
    expect(got).toHaveLength(2);
    off();
    send({ cmd: "sl" });
    expect(got).toHaveLength(2);
    const later: Sent[] = [];
    receive((s) => later.push(s))();
    expect(later).toEqual([{ cmd: "sl" }]);
  });

  it("runInTerminal tells the shell, opens the tab and hands the command over (P-TCMD-32)", () => {
    const openApp = vi.fn();
    setShellBridge({
      openRoute: vi.fn(),
      openApp,
      closeWindow: vi.fn(),
      go: vi.fn(),
      floor: () => 1,
      world: () => null,
      setToy: vi.fn(),
    });
    const ran: string[] = [];
    const off = bus.on("lab-run", ({ cmd }) => ran.push(cmd));
    const got: Sent[] = [];
    const stop = receive((s) => got.push(s));
    runInTerminal("sl", "/research/post");
    expect(ran).toEqual(["sl"]);
    expect(openApp).toHaveBeenCalledWith("terminal");
    expect(got).toEqual([{ cmd: "sl", from: "/research/post" }]);
    stop();
    off();
  });
});
