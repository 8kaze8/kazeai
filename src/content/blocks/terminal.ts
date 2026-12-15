import { z } from "zod";
import { rawText, template, text } from "@/content/common";

/**
 * Every command the terminal knows, as typed. Behaviour is code; the
 * descriptions and argument hints are copy (`terminal.help`).
 */
export const TERMINAL_COMMANDS = [
  "help",
  "whoami",
  "about",
  "ls",
  "quests",
  "lab",
  "open",
  "cv",
  "contact",
  "loot",
  "date",
  "echo",
  "clear",
  "exit",
  "neofetch",
  "albasay",
  "figlet",
  "lolcat",
  "fortune",
  "donut",
  "matrix",
  "fire",
  "pipes",
  "aquarium",
  "nyan",
  "walk",
  "sl",
  "feed alba",
  "pet alba",
  "roll d20",
  "forge",
  "laser",
  "yarn",
  "nap",
  "wake",
  "calm",
  "sudo",
  "rm -rf /",
  "vim",
  "love",
  "hackkaze",
  "speak friend",
] as const;
export const terminalCommandSchema = z.enum(TERMINAL_COMMANDS);
export type TerminalCommand = z.infer<typeof terminalCommandSchema>;

/** `terminal.help`: palette, `help`, chrome labels. */
export const terminalHelpSchema = z.strictObject({
  title: text(30),
  /** First line in the log. `{slash}` and `{neofetch}` become buttons. */
  welcome: template("slash", "neofetch"),
  logLabel: text(40),
  chipsLabel: text(40),
  paletteLabel: text(40),
  paletteButton: text(40),
  categories: z.strictObject({
    core: text(20),
    art: text(20),
    play: text(20),
    secrets: text(20),
  }),
  commands: z.record(
    terminalCommandSchema,
    z.strictObject({
      description: text(80),
      /** Argument hint shown in the palette and as ghost text. */
      arg: text(20).optional(),
    }),
  ),
  notListed: template("n"),
  empty: text(),
  footer: text(),
  missingOne: template("n"),
  missingMany: template("n"),
  allFound: text(),
});

/** `terminal.chips`: the one-tap command row (commands are not translated). */
export const terminalChipsSchema = z.strictObject({
  chips: z.array(text(40)).min(1).max(24),
});

/** `terminal.outputs`: what commands print. */
export const terminalOutputsSchema = z.strictObject({
  whoami: z.array(text()).length(3),
  about: text(),
  more: text(20),
  ls: z.strictObject({
    quests: text(20),
    about: text(20),
    cv: text(20),
    contact: text(20),
    adforge: text(20),
    loot: text(20),
    sealed: text(20),
    alba: text(30),
  }),
  lab: z.strictObject({ draftSample: text(30), goDown: text(40) }),
  loot: z.strictObject({ count: template("found", "total"), open: text(30) }),
  date: template("date"),
  opening: template("target"),
  noPass: template("cmd", "target"),
  nothing: text(20),
  feed: z.strictObject({ ok: text(), busy: text() }),
  pet: text(20),
  toy: template("toy"),
  nap: text(40),
  wake: text(),
  calm: text(20),
  vim: text(),
  quit: text(),
  sudo: z.array(text()).length(2),
  rm: z.strictObject({
    removed: template("path"),
    paths: z.array(rawText(80)).min(1).max(8),
    cannot: text(),
    rollback: text(),
  }),
  speak: z.strictObject({ moves: text(), what: text() }),
  alba: text(20),
  notFound: template("cmd", "help"),
  train: text(),
  roll: z.strictObject({
    loaded: text(),
    result: template("n", "note"),
    crit: template("n"),
    fail: template("n"),
  }),
  pipe: z.strictObject({
    notText: template("cmd"),
    dry: template("cmd"),
    lolcatEmpty: text(),
  }),
  figlet: z.strictObject({
    empty: text(),
    tooLong: text(),
    unsupported: text(),
  }),
  walk: z.strictObject({ scenic: template("link"), link: text(40) }),
  labSent: template("link"),
  backToPost: text(40),
  cat: text(),
  hackAlias: text(40),
});

/** `terminal.cv`: the text CV the `cv` command prints. */
export const terminalCvSchema = z.strictObject({
  heading: text(60),
  rows: z
    .array(z.strictObject({ label: text(20), text: text(200) }))
    .min(1)
    .max(12),
  openFull: text(40),
  pdf: text(20),
});

/** `terminal.neofetch`: the info column next to the ASCII Alba. */
export const terminalNeofetchSchema = z.strictObject({
  title: text(40),
  fields: z
    .array(
      z.strictObject({
        label: text(20),
        /** `{w}` and `{h}` are replaced with the window size. */
        value: text(120),
      }),
    )
    .min(1)
    .max(20),
});

/** `terminal.fortunes`. */
export const terminalFortunesSchema = z.strictObject({
  lines: z.array(text(200)).min(1).max(100),
});

/** `terminal.catLines`: what `albasay` says when you give it nothing. */
export const terminalCatLinesSchema = z.strictObject({
  lines: z.array(text(200)).min(1).max(100),
});

/** ASCII art only renders plain printable ASCII reliably. */
const asciiWord = z
  .string()
  .min(1)
  .max(18)
  .regex(/^[A-Z0-9]+$/);

/** `terminal.shows`: the ASCII shows (donut, matrix, sl, …). */
export const terminalShowsSchema = z.strictObject({
  byes: z.strictObject({
    donut: text(),
    fire: text(),
    pipes: text(),
    matrix: text(),
    aquarium: text(),
    sl: text(),
  }),
  nyan: z.strictObject({ caption: template("s"), bye: template("s") }),
  /** Amber words falling in `matrix`. */
  matrixWords: z.array(asciiWord).min(1).max(20),
  /** The `sl` train's cars: two lines each, painted inside 17 columns. */
  trainCars: z
    .array(
      z.strictObject({
        top: z.string().min(1).max(15),
        bottom: z.string().min(1).max(15),
      }),
    )
    .min(1)
    .max(6),
  stop: z.strictObject({ desktop: text(60), mobile: text(40) }),
  label: template("name"),
});

/** `terminal.hackkaze`: the fake hacking sequence. Everything is made up. */
export const terminalHackkazeSchema = z.strictObject({
  simulation: text(),
  abortHint: z.strictObject({ desktop: text(40), mobile: text(40) }),
  init: text(60),
  target: text(60),
  targetNote: text(60),
  scanning: text(40),
  ports: z
    .array(
      z.strictObject({
        port: z.string().regex(/^\d{1,5}\/(tcp|udp)$/),
        state: z.enum(["open", "filtered", "closed"]),
        note: text(60),
      }),
    )
    .min(1)
    .max(8),
  firewall: text(60),
  purrwall: text(60),
  /** Amber words in the hex dumps (8 characters each). */
  dumpWords: z.array(z.string().length(8)).min(1).max(12),
  mainframe: text(60),
  stealth: rawText(60),
  signalLost: text(40),
  noCarrier: text(40),
  cracking: text(60),
  found: template("pw"),
  foundNote: text(60),
  /** Dummy passwords. They open nothing. */
  passwords: z
    .array(
      z
        .string()
        .min(4)
        .max(24)
        .regex(/^[a-z0-9_]+$/),
    )
    .min(1)
    .max(12),
  /** Drawn big with figlet (A–Z, 0–9, basic punctuation). */
  granted: text(30),
  /** What the paw types on the keyboard. */
  paw: z.string().min(1).max(60),
  success: z.strictObject({
    result: template("n"),
    kidding: text(),
    albasay: text(),
    contact: text(30),
    cv: text(30),
  }),
  failure: z.strictObject({
    result: text(),
    error: text(),
    reason: text(),
    retry: text(30),
  }),
  aborted: template("link"),
  abortedLink: text(30),
});
