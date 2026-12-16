import { describe, expect, it } from "vitest";
import {
  commandList,
  hiddenLeft,
  knownWords,
  visibleCommands,
  type CommandDef,
} from "./commands";
import {
  findTarget,
  FUS_RO_DAH,
  forcedHack,
  ghostFor,
  highlight,
  loadedRoll,
  paletteOpen,
  paletteOptions,
  parseCommand,
  planPipe,
  runPipe,
  stripQuotes,
  walkTarget,
  type TextCommand,
} from "./parse";

const cmds = commandList(true);
const known = knownWords(cmds);
const none = () => false;
const listed = visibleCommands(cmds, none);
const names = (cs: readonly CommandDef[]) => cs.map((c) => c.name);

describe("command list (P-TCMD-01…05)", () => {
  it("keeps the prototype's order and categories", () => {
    expect(names(cmds).slice(0, 7)).toEqual([
      "help",
      "whoami",
      "about",
      "ls",
      "quests",
      "lab",
      "open",
    ]);
    expect(cmds.filter((c) => c.cat === "play")).toHaveLength(10);
    expect(names(commandList(false))).not.toContain("lab");
  });
  it("hides love, hackkaze, speak friend and fusrodah until their loot is found", () => {
    expect(names(listed)).not.toContain("love");
    expect(names(listed)).not.toContain("hackkaze");
    expect(names(listed)).not.toContain("speak friend");
    expect(names(listed)).not.toContain("fusrodah");
    expect(hiddenLeft(cmds, none)).toBe(4);
    const has = (t: string) => t === "love";
    expect(names(visibleCommands(cmds, has))).toContain("love");
    expect(hiddenLeft(cmds, has)).toBe(3);
    expect(hiddenLeft(cmds, () => true)).toBe(0);
  });
  it("lists fusrodah among the secrets once Alba has shouted (P-DEC-11)", () => {
    const shouted = (t: string) => t === "shout";
    const fus = visibleCommands(cmds, shouted).find(
      (c) => c.name === "fusrodah",
    );
    expect(fus).toMatchObject({ cat: "secrets", hide: "shout" });
    expect(hiddenLeft(cmds, shouted)).toBe(3);
    expect(knownWords(cmds).has("fusrodah")).toBe(true);
  });
  it("reads the shout however it is spelled (P-DEC-11)", () => {
    for (const line of [
      "fusrodah",
      "/fusrodah",
      "FUSRODAH",
      "fus ro dah",
      "Fus Ro Dah!",
      "/fus ro dah",
      "fus-ro-dah",
      "  fus   ro dah!!  ",
    ])
      expect(parseCommand(line), line).toEqual({
        a0: "fusrodah",
        a: "fusrodah",
        rest: "",
        arg: "",
      });
    expect(parseCommand("fus").a).toBe("fus");
    expect(parseCommand("fus ro").a).toBe("fus");
    expect(parseCommand("fus ro dah now").a).toBe("fus");
    expect(FUS_RO_DAH.test("echo fus ro dah")).toBe(false);
  });
  it("lists casper (not a secret) and reads its other name (P-DEC-14)", () => {
    expect(names(listed)).toContain("casper");
    expect(cmds.find((c) => c.name === "casper")).toEqual({
      cat: "play",
      name: "casper",
    });
    const casper = { a0: "dearfriend", a: "casper", rest: "", arg: "" };
    for (const line of [
      "dear friend",
      "/dear friend",
      "Dear Friend",
      "dearfriend",
      "  dear   friend. ",
      "dear-friend",
    ])
      expect(parseCommand(line), line).toEqual(casper);
    expect(parseCommand("casper").a).toBe("casper");
    expect(parseCommand("/casper").a).toBe("casper");
    expect(parseCommand("DearFriend").a).toBe("casper");
    expect(parseCommand("dear").a).toBe("dear");
    expect(parseCommand("dear friends").a).toBe("dear");
    expect(knownWords(cmds).has("casper")).toBe(true);
    expect(knownWords(cmds).has("dearfriend")).toBe(true);
    expect(knownWords(cmds).has("dear")).toBe(true);
  });
  it("knows first words, aliases and the extra words", () => {
    for (const w of [
      "feed",
      "rm",
      "speak",
      "cmatrix",
      "?",
      ":q",
      "cat",
      "cd",
      "mellon",
      "alba",
      "q",
    ])
      expect(known.has(w)).toBe(true);
    expect(known.has("blah")).toBe(false);
  });
});

describe("parseCommand", () => {
  it("makes the leading slash optional (P-TERM-09)", () => {
    expect(parseCommand("/neofetch").a).toBe("neofetch");
    expect(parseCommand("neofetch").a).toBe("neofetch");
  });
  it("resolves aliases (P-TCMD-05)", () => {
    expect(parseCommand("cmatrix").a).toBe("matrix");
    expect(parseCommand("mordor 40").a).toBe("walk");
    expect(parseCommand("cowsay hi").a).toBe("albasay");
    expect(parseCommand("hack").a).toBe("hackkaze");
    expect(parseCommand("hack").a0).toBe("hack");
    expect(parseCommand("adforge").a).toBe("forge");
    expect(parseCommand("?").a).toBe("help");
    expect(parseCommand("man").a).toBe("help");
    expect(parseCommand("inventory").a).toBe("loot");
    expect(parseCommand(":q").a).toBe("exit");
    expect(parseCommand("quit").a).toBe("exit");
    expect(parseCommand("emacs").a).toBe("vim");
  });
  it("turns ls typos into the train, but not a bare s or l x (P-TCMD-31)", () => {
    for (const t of ["sl", "l", "l s", "s l", "lls", "lsl", "sls", "S L"])
      expect(parseCommand(t).a).toBe("sl");
    expect(parseCommand("s").a).toBe("s?");
    expect(parseCommand("l x").a).toBe("l?");
  });
  it("strips one pair of quotes and lower-cases the argument", () => {
    expect(parseCommand('echo "Hello There"').rest).toBe("Hello There");
    expect(parseCommand("open The Watchtower").arg).toBe("the watchtower");
    expect(stripQuotes("'a'")).toBe("a");
    expect(stripQuotes("\"a'")).toBe("\"a'");
  });
});

describe("highlight (P-TERM-03)", () => {
  const kinds = (s: string) =>
    highlight(s, known, listed)
      .filter((t) => t.kind !== "space")
      .map((t) => `${t.kind}:${t.text}`);
  it("colours commands, prefixes, unknown words and arguments", () => {
    expect(kinds("neofetch")).toEqual(["cmd:neofetch"]);
    expect(kinds("neo")).toEqual(["maybe:neo"]);
    expect(kinds("zzz")).toEqual(["bad:zzz"]);
    expect(kinds('/echo "hi" 42 -f x | lolcat')).toEqual([
      "op:/",
      "cmd:echo",
      'str:"hi"',
      "num:42",
      "flag:-f",
      "arg:x",
      "op:|",
      "cmd:lolcat",
    ]);
    expect(kinds("/")).toEqual(["op:/", "maybe:"]);
  });
  it("keeps every character", () => {
    const s = '  figlet  "a b" | albasay ';
    expect(
      highlight(s, known, listed)
        .map((t) => t.text)
        .join(""),
    ).toBe(s);
  });
});

describe("ghost completion (P-TERM-04)", () => {
  const hint = (c: CommandDef) => (c.name === "open" ? "<quest>" : "[text]");
  it("prefers history, then command names", () => {
    expect(ghostFor("fi", true, ["figlet hi"], listed, hint).text).toBe(
      "glet hi",
    );
    expect(ghostFor("fi", true, [], listed, hint).text).toBe("glet");
    expect(ghostFor("fi", false, [], listed, hint).text).toBe("");
    expect(ghostFor("/fi", true, [], listed, hint).text).toBe("");
  });
  it("shows the argument hint after `name `", () => {
    expect(ghostFor("open ", true, [], listed, hint)).toEqual({
      text: "<quest>",
      hint: true,
    });
    expect(ghostFor("/open ", true, [], listed, hint).hint).toBe(true);
    expect(ghostFor("help ", true, [], listed, hint).text).toBe("");
  });
});

describe("slash palette (P-TERM-12…16)", () => {
  const describe_ = (c: CommandDef) =>
    c.name === "pipes" ? "Plumbing as a screensaver" : "";
  it("opens on /, closes on pipes and arguments except multi-word names", () => {
    expect(paletteOpen("/", listed)).toBe(true);
    expect(paletteOpen("help", listed)).toBe(false);
    expect(paletteOpen("/figlet | lolcat", listed)).toBe(false);
    expect(paletteOpen("/open x", listed)).toBe(false);
    expect(paletteOpen("/feed a", listed)).toBe(true);
    expect(paletteOpen("/rm -", listed)).toBe(true);
  });
  it("orders prefix, substring, then description matches", () => {
    expect(names(paletteOptions("/", listed, describe_))).toEqual(
      names(listed),
    );
    expect(names(paletteOptions("/l", listed, describe_)).slice(0, 4)).toEqual([
      "ls",
      "lab",
      "loot",
      "lolcat",
    ]);
    expect(names(paletteOptions("/plumb", listed, describe_))).toEqual([
      "pipes",
    ]);
    expect(names(paletteOptions("/pl", listed, describe_))).toEqual([]);
    expect(names(paletteOptions("/zz", listed, describe_))).toEqual([]);
  });
});

describe("open targets (P-TCMD-12)", () => {
  const quests = [
    { id: "forge", name: "The Creative Factory" },
    { id: "watch", name: "The Watchtower" },
  ];
  it("finds quest ids, partial names and named views", () => {
    expect(findTarget("forge", quests)).toBe("forge");
    expect(findTarget("watchtower", quests)).toBe("watch");
    expect(findTarget("creative fac", quests)).toBe("forge");
    expect(findTarget("loot", quests)).toBe("inventory");
    expect(findTarget("timeline", quests)).toBe("archives");
    expect(findTarget("mordor", quests)).toBe("road");
    expect(findTarget("nope", quests)).toBeNull();
    expect(findTarget("", quests)).toBeNull();
  });
});

describe("pipes (P-TERM-19…22)", () => {
  const text: Record<string, TextCommand> = {
    echo: (a, i) => a || i || "",
    fortune: () => "fortune",
    figlet: (a, i) => `BIG(${a || i || "kazeos"})`,
    albasay: (a, i) => `CAT(${a || i || "?"})`,
  };
  it("peels the final lolcat and spots shows", () => {
    expect(planPipe("donut | lolcat")).toEqual({
      kind: "show",
      name: "donut",
      rainbow: true,
    });
    expect(planPipe("/cmatrix")).toEqual({
      kind: "show",
      name: "matrix",
      rainbow: false,
    });
    const p = planPipe("figlet hi | lolcat");
    expect(p).toEqual({
      kind: "text",
      steps: [{ n: "figlet", a: "hi" }],
      bowed: true,
    });
  });
  it("runs text through each command", () => {
    const p = planPipe("fortune | albasay | lolcat");
    if (p.kind !== "text") throw new Error("expected text");
    expect(runPipe(p.steps, text, known)).toEqual({
      ok: true,
      text: "CAT(fortune)",
      art: true,
    });
    const q = planPipe('echo "a b" | echo');
    if (q.kind !== "text") throw new Error("expected text");
    expect(runPipe(q.steps, text, known)).toEqual({
      ok: true,
      text: "a b",
      art: false,
    });
  });
  it("reports pipes that do not fit, dry pipes and empty lolcat", () => {
    const run = (l: string) => {
      const p = planPipe(l);
      if (p.kind !== "text") throw new Error("expected text");
      return runPipe(p.steps, text, known);
    };
    expect(run("help | lolcat")).toEqual({
      ok: false,
      error: "notText",
      cmd: "help",
    });
    expect(run("blah | lolcat")).toEqual({
      ok: false,
      error: "dry",
      cmd: "blah",
    });
    expect(run("lolcat | lolcat")).toEqual({
      ok: false,
      error: "empty",
      cmd: "",
    });
    expect(run("| lolcat")).toEqual({ ok: false, error: "dry", cmd: "" });
  });
});

describe("arguments", () => {
  it("loads the die only with 1–20 (P-DICE-09)", () => {
    expect(loadedRoll("d20 7")).toBe(7);
    expect(loadedRoll("20 20")).toBe(20);
    expect(loadedRoll("d20 21")).toBe(0);
    expect(loadedRoll("d20")).toBe(0);
    expect(loadedRoll("")).toBe(0);
  });
  it("forces hackkaze's stealth roll (P-HACK-05)", () => {
    expect(forcedHack("1")).toBe(1);
    expect(forcedHack("12")).toBe(12);
    expect(forcedHack("12.7")).toBe(12);
    expect(forcedHack("21")).toBe(0);
    expect(forcedHack("")).toBe(0);
  });
  it("walks to a percentage, with the right default (P-TERM-33)", () => {
    expect(walkTarget("", 1)).toBe(1);
    expect(walkTarget("40", 1)).toBe(0.4);
    expect(walkTarget("x", 0.62)).toBe(0.62);
    expect(walkTarget("250", 1)).toBe(1);
    expect(walkTarget("-5", 1)).toBe(0);
  });
});
