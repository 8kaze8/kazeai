/**
 * The terminal (terminal.js `KOS.views.terminal.mount`): the log, the
 * highlighted line editor with ghost completion and history, the slash
 * palette, chips, pipes and every command. Shows, hackkaze and the love
 * drawing are loaded when first used.
 *
 * Framework-free: the React pane mounts it with `useEngine` and injects the
 * shell (`TerminalDeps`). Output is built from elements and text nodes only.
 */
import { fill } from "@/content/fill";
import { createScope, type Engine } from "@/engine/lifecycle";
import { asciiAlba } from "@/features/ascii-fx/engine/asciiAlba";
import { liveSession } from "@/features/ascii-fx/engine/session";
import { albasay, figlet, wrapText } from "@/features/ascii-fx/engine/text";
import {
  mordorParts,
  mordorPlain,
  mordorQuip,
} from "@/features/mordor/model/text";
import type { ToyMode } from "@/features/os/model/bus";
import {
  CATEGORIES,
  commandList,
  hiddenLeft,
  isShowCommand,
  knownWords,
  visibleCommands,
  type CommandDef,
  type Show,
} from "../model/commands";
import {
  findTarget,
  forcedHack,
  ghostFor,
  highlight,
  loadedRoll,
  paletteOpen,
  paletteOptions,
  parseCommand,
  planPipe,
  runPipe,
  TOKEN_CLASS,
  unslash,
  walkTarget,
  type TextCommand,
} from "../model/parse";
import { hear, startListening, type Listening } from "../model/casper";
import { history, receive, remember, saveLog, takeLog } from "../model/session";
import { append, h, span, tpl, type Child } from "./dom";
import type { TermCtx, TerminalDeps } from "./types";
import { formatDecimal } from "@/lib/format";

const CMD_ID = "term-cmd";
const PAL_ID = "term-pal";
/** Rejection of the terminal's own waits once it is gone. */
const DEAD = Symbol("dead");
const SWATCHES = [
  "line",
  "cyan",
  "mint",
  "lime",
  "amber",
  "coral",
  "rose",
  "lilac",
  "sky",
  "ink",
];

/** `kaze@kazeos ~ %` (user cyan, path lilac, `%` dim). */
function prompt(trailing: boolean): Child[] {
  return [
    span("y-user", "kaze@kazeos"),
    " ",
    span("y-path", "~"),
    " ",
    span("y-op", "%"),
    trailing ? " " : null,
  ];
}

/** `toString()`'s "Wed Dec 16 2026 10:00:00", in the page's language. */
export function dateLine(locale: string, d: Date = new Date()): string {
  if (locale === "en") return d.toString().slice(0, 24);
  const part = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, o).format(d).replace(/\.$/, "");
  const two = (n: number) => String(n).padStart(2, "0");
  // Turkish order: weekday, day, month ("Çar 16 Ara 2026 14:03:05").
  return `${part({ weekday: "short" })} ${d.getDate()} ${part({
    month: "short",
  })} ${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(
    d.getSeconds(),
  )}`;
}

export function createTerminal(host: HTMLElement, deps: TerminalDeps): Engine {
  const scope = createScope();
  const { data, bus } = deps;
  const { help, outputs: T } = data;
  const pick = <V>(a: readonly V[]): V | undefined =>
    a[(Math.random() * a.length) | 0];

  /* ── commands for this page ── */
  const cmds = commandList(data.posts.length > 0);
  const known = knownWords(cmds);
  const seen = () => visibleCommands(cmds, deps.found);
  const helpOf = (c: CommandDef): { description: string; arg?: string } =>
    (c.name === "fusrodah"
      ? { description: data.shout.description }
      : c.name === "casper"
        ? { description: data.casper.terminal.description }
        : c.name === "agent"
          ? { description: data.agent.description }
          : c.name === "tour"
            ? { description: data.tour.description }
            : help.commands[c.name]) ?? { description: "" };
  const describe = (c: CommandDef) => helpOf(c).description;
  const argHint = (c: CommandDef) => helpOf(c).arg ?? "";

  /* ── the DOM ── */
  const log = h("div", {
    class: "term-log",
    role: "log",
    tabindex: "0",
    "aria-label": help.logLabel,
  });
  const view = h("div", { class: "term-view" }, log);
  const keys = h(
    "div",
    { class: "term-keys", role: "group", "aria-label": help.chipsLabel },
    h(
      "button",
      { type: "button", data: { pal: "" }, "aria-label": help.paletteButton },
      "/",
    ),
    ...data.chips.map((c) => h("button", { type: "button", data: { c } }, c)),
  );
  const pal = h("div", {
    class: "pal",
    id: PAL_ID,
    role: "listbox",
    "aria-label": help.paletteLabel,
  });
  pal.hidden = true;
  const hlE = span("ed-hl");
  const ghost = span("ed-ghost");
  const cur = h("i", { class: "ed-cur" });
  const edIn = h(
    "div",
    { class: "ed-in", "aria-hidden": "true" },
    hlE,
    ghost,
    cur,
  );
  const inp = h("input", {
    id: CMD_ID,
    role: "combobox",
    "aria-expanded": "false",
    "aria-controls": PAL_ID,
    "aria-autocomplete": "list",
    autocomplete: "off",
    autocapitalize: "off",
    autocorrect: "off",
    spellcheck: "false",
    enterkeyhint: "go",
    maxlength: "160",
  });
  const termIn = h(
    "div",
    { class: "term-in" },
    pal,
    h("label", { for: CMD_ID }, ...prompt(false)),
    h("div", { class: "ed" }, edIn, inp),
  );
  host.classList.add("term");
  host.append(view, keys, termIn);

  let busy = false;
  let dead = false;
  /** `casper` (P-DEC-14): he is listening to typed lines. */
  let listening: Listening | null = null;
  /** While he listens, a line that is not a `/command` is just words. */
  const words = (v: string) => !!listening && !v.trimStart().startsWith("/");
  let hi = history.length;
  let draft = "";
  let opts: CommandDef[] = [];
  let sel = 0;
  const waits = new Set<{
    id: ReturnType<typeof setTimeout>;
    no: (e: unknown) => void;
  }>();

  const wait = (ms: number) =>
    new Promise<void>((ok, no) => {
      if (dead) {
        no(DEAD);
        return;
      }
      const w = {
        no,
        id: setTimeout(
          () => {
            waits.delete(w);
            ok();
          },
          deps.still() ? 20 : ms,
        ),
      };
      waits.add(w);
    });

  /* ── output ── */
  const down = () => {
    log.scrollTop = log.scrollHeight;
  };
  const out = (kids: Child | Child[], cls = "") => {
    const p = h("p", cls ? { class: cls } : null);
    append(p, Array.isArray(kids) ? kids : [kids]);
    log.append(p);
    down();
    return p;
  };
  /* art never wraps; how many characters fit is measured, not guessed */
  const cols = () => {
    const p = out("0".repeat(20), "art");
    p.style.display = "inline-block";
    const w = p.getBoundingClientRect().width / 20;
    p.remove();
    const s = getComputedStyle(log);
    const n = Math.floor(
      (log.clientWidth -
        parseFloat(s.paddingLeft) -
        parseFloat(s.paddingRight)) /
        w,
    );
    return Number.isFinite(n) && n > 0 ? n : 40;
  };
  const art = (t: string, c = "") => {
    const p = out("", `art ${c}`.trim());
    p.textContent = t;
    down();
    return p;
  };
  const reveal = async (t: string, c: string) => {
    const p = art("", c);
    const ls = t.split("\n");
    p.style.minHeight = `${ls.length * 1.2}em`;
    for (let i = 1; i <= ls.length; i++) {
      p.textContent = ls.slice(0, i).join("\n");
      down();
      if (!deps.still()) await wait(34);
    }
    p.style.minHeight = "";
    return p;
  };
  const link = (id: string, t: string) =>
    h("button", { type: "button", data: { open: id } }, t);
  const cmdBtn = (c: string, t: string) =>
    h("button", { type: "button", data: { c } }, t);
  const tokens = (v: string): Child[] =>
    highlight(v, known, seen()).map((t) =>
      t.kind === "space" ? t.text : span(TOKEN_CLASS[t.kind], t.text),
    );
  const reach = (): Child[] => {
    const w = Math.max(11, ...data.links.map((l) => l.label.length + 2));
    return data.links.flatMap((l, i) => [
      i ? "\n" : null,
      `${l.label}:`.padEnd(w),
      h(
        "a",
        /^http/.test(l.href)
          ? { href: l.href, target: "_blank", rel: "noopener" }
          : { href: l.href },
        l.text,
      ),
    ]);
  };
  const paneHidden = () => !host.isConnected || !!host.closest("[hidden]");
  const focus = () => {
    if (!paneHidden() && !deps.small()) inp.focus({ preventScroll: true });
    down();
  };

  const saved = takeLog();
  if (saved) log.append(...saved);
  else
    out(
      tpl(help.welcome, {
        slash: h("button", { type: "button", data: { pal: "" } }, "/"),
        neofetch: cmdBtn("neofetch", "neofetch"),
      }),
      "dim",
    );
  down();

  /* ── the line editor ── */
  const paint = () => {
    const v = inp.value;
    const at = inp.selectionStart ?? v.length;
    hlE.replaceChildren();
    append(hlE, words(v) ? [v] : tokens(v));
    const g = words(v)
      ? { text: "", hint: false }
      : ghostFor(v, at === v.length, history, seen(), argHint);
    ghost.textContent = g.text;
    ghost.dataset.hint = g.hint ? "1" : "";
    cur.style.left = `${at}ch`;
    edIn.style.transform = `translateX(${-inp.scrollLeft}px)`;
    // restart the blink so the cursor is visible while typing
    cur.style.animation = "none";
    void cur.offsetWidth;
    cur.style.animation = "";
  };
  const set = (v: string) => {
    inp.value = v;
    inp.setSelectionRange(v.length, v.length);
    palette();
    paint();
  };

  /* ── the slash palette ── */
  const close = () => {
    pal.hidden = true;
    opts = [];
    inp.setAttribute("aria-expanded", "false");
    inp.removeAttribute("aria-activedescendant");
  };
  const options = () => [...pal.querySelectorAll<HTMLElement>("[role=option]")];
  const mark = (n: number) => {
    if (!opts.length) return;
    sel = (n + opts.length) % opts.length;
    options().forEach((e, i) => {
      e.setAttribute("aria-selected", String(i === sel));
      if (i !== sel) return;
      inp.setAttribute("aria-activedescendant", e.id);
      const a = e.offsetTop;
      const b = a + e.offsetHeight;
      if (sel === 0) pal.scrollTop = 0;
      else if (a < pal.scrollTop + 30) pal.scrollTop = a - 30;
      else if (b > pal.scrollTop + pal.clientHeight)
        pal.scrollTop = b - pal.clientHeight + 4;
    });
  };
  const palette = () => {
    const v = inp.value;
    const listed = seen();
    if (!paletteOpen(v, listed)) {
      close();
      return;
    }
    const q = v.slice(1).toLowerCase();
    opts = paletteOptions(v, listed, describe);
    const left = hiddenLeft(cmds, deps.found);
    let last = "";
    pal.replaceChildren();
    opts.forEach((c, i) => {
      if (!q && c.cat !== last) {
        last = c.cat;
        pal.append(
          h(
            "div",
            { class: "pal-h", role: "presentation" },
            help.categories[c.cat],
            c.cat === "secrets" && left
              ? [" ", span("", fill(help.notListed, { n: left }))]
              : null,
          ),
        );
      }
      const n = c.name.indexOf(q);
      const name: Child[] =
        q && n >= 0
          ? [
              c.name.slice(0, n),
              h("u", null, c.name.slice(n, n + q.length)),
              c.name.slice(n + q.length),
            ]
          : [c.name];
      pal.append(
        h(
          "div",
          {
            class: "pal-o",
            role: "option",
            id: `term-po-${i}`,
            data: { i: String(i) },
          },
          h(
            "b",
            null,
            "/",
            ...name,
            c.ask ? [" ", h("em", null, argHint(c))] : null,
          ),
          span("", describe(c)),
        ),
      );
    });
    if (!opts.length) pal.append(h("div", { class: "pal-h" }, help.empty));
    pal.hidden = false;
    inp.setAttribute("aria-expanded", "true");
    pal.scrollTop = 0;
    mark(0);
  };
  const choose = (c: CommandDef | undefined, tab = false) => {
    if (!c) return;
    if (tab || (c.ask && !c.opt)) {
      set(`/${c.name}${c.ask ? " " : ""}`);
      if ((!tab && !deps.small()) || tab) inp.focus({ preventScroll: true });
      else inp.focus();
      if (tab && !c.ask) close();
      return;
    }
    set("");
    close();
    void go(`/${c.run ?? c.name}`);
  };
  scope.listen(pal, "pointerdown", (e) => e.preventDefault());
  scope.listen(pal, "click", (e) => {
    const o = (e.target as Element).closest<HTMLElement>("[data-i]");
    if (o) choose(opts[Number(o.dataset.i)]);
  });
  scope.listen(pal, "pointermove", (e) => {
    const o = (e.target as Element).closest<HTMLElement>("[data-i]");
    const i = Number(o?.dataset.i);
    if (o && i !== sel) {
      sel = i;
      options().forEach((x, k) =>
        x.setAttribute("aria-selected", String(k === sel)),
      );
    }
  });

  /* ── neofetch fields ── */
  const info = (): Array<[string, string]> => {
    const t = data.neofetch.title;
    return [
      ["", t],
      ["", "-".repeat(t.length)],
      ...data.neofetch.fields.map(
        (f) =>
          [f.label, fill(f.value, { w: innerWidth, h: innerHeight })] as [
            string,
            string,
          ],
      ),
    ];
  };

  /* ── commands that are just text, and can therefore be piped ── */
  const TEXT: Record<string, TextCommand> = {
    walk: (a) => {
      const p = walkTarget(a, 0.62);
      const n = Math.max(6, Math.min(28, Math.floor(cols() * 0.93) - 14));
      return `${mordorPlain(p, n, deps.locale)} — "${mordorQuip(p, data.quips)}"`;
    },
    fortune: () => pick(data.fortunes) ?? "",
    echo: (a, i) => a || i || "",
    date: () => fill(T.date, { date: dateLine(deps.locale) }),
    whoami: () => T.whoami.join("\n"),
    figlet: (a, i) => figlet((a || i || "kazeos").slice(0, 24), cols()),
    albasay: (a, i) =>
      albasay(
        a || i || pick(data.catLines) || "",
        cols(),
        "o.o",
        !a && !!i && /[█▀▄]/.test(i),
      ),
    ls: () => Object.values(T.ls).join("  "),
    neofetch: () =>
      info()
        .map(([k, v]) => (k ? `${k}: ${v}` : v))
        .join("\n"),
  };

  const pipe = async (line: string) => {
    const plan = planPipe(line);
    if (plan.kind === "show") return show(plan.name, plan.rainbow);
    const r = runPipe(plan.steps, TEXT, known);
    if (!r.ok) {
      if (r.error === "empty") out(T.pipe.lolcatEmpty, "dim");
      else
        out(
          r.error === "notText"
            ? fill(T.pipe.notText, { cmd: r.cmd })
            : fill(T.pipe.dry, { cmd: r.cmd || T.nothing }),
          "bad",
        );
      return;
    }
    if (r.art) await reveal(r.text, plan.bowed ? "bow" : "hot");
    else out(r.text, plan.bowed ? "bow" : "");
    down();
  };

  /* ── shows ── */
  const show = async (name: Show, rainbow = false) => {
    const { playFx } = await import("@/features/ascii-fx/engine/play");
    const s = data.shows;
    const r = await playFx(name, {
      host: view,
      wideHost: deps.wideHost(),
      rainbow,
      wide: true,
      small: deps.small(),
      touch: deps.touch(),
      still: deps.still(),
      bus,
      copy: {
        stop: s.stop,
        label: (n) => fill(s.label, { name: n }),
        matrixWords: s.matrixWords,
        trainCars: s.trainCars,
        nyanCaption: (secs) =>
          fill(s.nyan.caption, { s: formatDecimal(secs, deps.locale) }),
      },
    });
    if (r.by !== "end") out("^C", "dim");
    out(
      name === "nyan"
        ? fill(s.nyan.bye, { s: formatDecimal(r.secs, deps.locale) })
        : s.byes[name],
      "dim",
    );
    focus();
  };

  /* ── neofetch: Alba's pixels next to the system info ── */
  const neofetch = async () => {
    const small = cols() < 74;
    const logo = asciiAlba(small ? 26 : 34, deps.coat());
    const p = out("", "neo");
    const A = h("pre", { "aria-hidden": "true" });
    const B = h("div");
    p.append(A, B);
    /* on a phone, keep the cat in view instead of chasing the last line */
    const follow = () => {
      if (small) log.scrollTop = p.offsetTop - log.offsetTop - 34;
      else down();
    };
    const row = (r: ReadonlyArray<readonly [string, string]>) => {
      const kids: Child[] = [];
      let c: string | null = null;
      let b = "";
      const fl = () => {
        if (b) kids.push(c ? span(`n-${c}`, b) : b);
        b = "";
      };
      r.forEach(([ch, k]) => {
        if (k !== c) {
          fl();
          c = k;
        }
        b += ch;
      });
      fl();
      kids.push("\n");
      return kids;
    };
    const lines = info().map(([k, v], i): Child[] =>
      k ? [h("b", null, `${k}:`), ` ${v}`] : [span(i ? "dim" : "y-user", v)],
    );
    A.style.minHeight = `${logo.length * 1.2}em`;
    for (let i = 0; i < Math.max(logo.length, lines.length); i++) {
      const l = logo[i];
      if (l) append(A, row(l));
      const f = lines[i];
      if (f) B.append(h("div", null, ...f));
      follow();
      if (!deps.still()) await wait(38);
    }
    B.append(
      h(
        "div",
        { class: "sw" },
        ...SWATCHES.map((c) => h("i", { style: `background:var(--${c})` })),
      ),
    );
    follow();
  };

  /* ── albasay: she types it, then blinks twice ── */
  const albasayCmd = async (a: string) => {
    const t = a || pick(data.catLines) || "";
    const w = cols();
    const p = art(albasay(t, w), "hot");
    down();
    if (deps.still()) return;
    const full = wrapText(t, Math.max(12, Math.min(46, w - 6)));
    const n = full.join("").length;
    const W = Math.max(...full.map((l) => l.length));
    for (let k = 0; k <= n; k += 2) {
      let c = k;
      const part = full.map((l) => {
        const o = l.slice(0, Math.max(0, c)).padEnd(l.length);
        c -= l.length;
        return o;
      });
      const f = k % 8 < 4 ? "o.o" : "ooo";
      p.textContent = albasay(
        part.map((l) => l.padEnd(W)).join("\n"),
        w,
        f,
        true,
      );
      await wait(26);
    }
    p.textContent = albasay(t, w);
    void (async () => {
      try {
        for (let i = 0; i < 2; i++) {
          await wait(900 + i * 900);
          p.textContent = albasay(t, w, "-.-");
          await wait(130);
          p.textContent = albasay(t, w);
        }
      } catch {
        /* the terminal closed mid-blink */
      }
    })();
  };

  /* ── walking to Mordor, in letters ── */
  const walk = async (a: string) => {
    const end = walkTarget(a, 1);
    const N = Math.max(6, Math.min(28, Math.floor(cols() * 0.93) - 14));
    const p = out("", "md-line");
    const T0 = Math.max(700, end * 3400);
    const t0 = performance.now();
    let last = "";
    const put = (f: number) => {
      const m = mordorParts(f, N, deps.locale);
      const quip = mordorQuip(f, data.quips);
      const key = `${m.on}|${m.pctPadded}|${m.hot}|${quip}`;
      if (key === last) return;
      last = key;
      p.replaceChildren(
        h(
          "span",
          { class: "md-bar" },
          "[",
          h("i", { class: "md-e" }, "🧙"),
          span("md-on", m.on),
          span("md-off", m.off),
          h("i", { class: m.hot ? "md-e md-hot" : "md-e" }, "🌋"),
          `] ${m.pctPadded}`,
        ),
        " ",
        h("q", null, `— “${quip}”`),
      );
      down();
    };
    /* he slows down at 99%, as tradition requires */
    if (!deps.still())
      for (let k = 0; k < 1 && host.isConnected;) {
        k = Math.min(1, (performance.now() - t0) / T0);
        put(
          end *
            (end < 1
              ? 1 - Math.pow(1 - k, 2)
              : k < 0.7
                ? (k / 0.7) * 0.9
                : k < 0.92
                  ? 0.9 + ((k - 0.7) / 0.22) * 0.09
                  : k < 1
                    ? 0.99
                    : 1),
        );
        await wait(40);
      }
    put(end);
    if (end === 1)
      out(tpl(T.walk.scenic, { link: link("road", T.walk.link) }), "dim");
  };

  /* ── what the lazily loaded parts may use ── */
  const ctx: TermCtx = {
    deps,
    root: host,
    view,
    log,
    out,
    art,
    link,
    cmd: cmdBtn,
    reach,
    cols,
    wait,
    focus,
  };

  const textCv = (): Child[] => {
    const w = Math.max(16, ...data.cv.rows.map((r) => r.label.length + 2));
    return [
      data.cv.heading,
      ...data.cv.rows.map((r) => `\n${r.label.padEnd(w)}${r.text}`),
      "\n",
      link("cv", data.cv.openFull),
      "   ",
      h("a", { href: "/cv.pdf" }, data.cv.pdf),
    ];
  };

  const help_ = () => {
    for (const k of CATEGORIES) {
      const v = seen().filter((c) => c.cat === k);
      const btns: Child[] = v.flatMap((c, i) => {
        const fills = c.ask && !c.opt;
        const run = c.run && c.name !== "lolcat" ? c.run : fills ? "" : c.name;
        const b = h(
          "button",
          {
            type: "button",
            data: fills ? { c: run, fill: `${c.name} ` } : { c: run },
          },
          c.name,
        );
        return i ? [" ", b] : [b];
      });
      out([span("hot", help.categories[k]), span("", ...btns)], "hp");
    }
    const n = hiddenLeft(cmds, deps.found);
    out(
      `${help.footer} ${
        n
          ? fill(n > 1 ? help.missingMany : help.missingOne, { n })
          : help.allFound
      }`,
      "dim",
    );
  };

  /* ── casper: while he listens, typed words are for him ── */
  const lend = async (raw: string): Promise<boolean> => {
    if (!listening) return false;
    const c = data.casper.terminal;
    const r = hear(listening, raw, c.replies.length);
    if (r.kind === "command") return false;
    out([...prompt(true), raw.trim()], "in");
    if (r.kind === "end") {
      listening = null;
      out(c.rest, "dim");
      paint();
      return true;
    }
    listening = r.next;
    // a moment before he answers
    await wait(420 + Math.random() * 380);
    out(fill(c.say, { reply: c.replies[r.reply] ?? "" }), "casper-say");
    if (!listening) {
      await wait(500);
      out(c.rest, "dim");
      paint();
    }
    return true;
  };

  const run = async (raw: string, typed = false) => {
    if (typed && (await lend(raw))) return;
    const s0 = raw.trim();
    out([...prompt(true), ...tokens(raw)], "in");
    if (!s0) return;
    bus.emit("command", {});
    remember(s0);
    hi = history.length;
    const s = unslash(s0);
    if (s.includes("|")) return pipe(s);
    const { a0, a, rest, arg } = parseCommand(s);

    if (isShowCommand(a)) {
      if (a === "sl") out(T.train, "dim");
      return show(a);
    }
    // `man kaze` (B-27): the manual page is the person, not the help.
    if (a0 === "man" && /^(kaze|kadir)\b/i.test(arg)) {
      out(T.whoami.join("\n"));
      out([T.about, " ", link("about", T.more)]);
    } else if (a === "help") help_();
    else if (a === "neofetch") await neofetch();
    else if (a === "albasay") await albasayCmd(rest);
    else if (a === "figlet") {
      if (!rest) out(T.figlet.empty, "dim");
      if (rest.length > 24) out(T.figlet.tooLong, "dim");
      const t = TEXT.figlet?.(rest, null) ?? "";
      if (t) await reveal(t, "cy");
      else out(T.figlet.unsupported, "bad");
    } else if (a === "walk") await walk(rest);
    else if (a === "lolcat") await pipe("figlet kazeos|lolcat");
    else if (a === "fortune" || a === "echo")
      out(TEXT[a]?.(rest, null) ?? "", a === "fortune" ? "hot" : "");
    else if (a === "love") {
      const { runLove } = await import("./love");
      await runLove(ctx);
      out(data.love.saved, "y-com");
      focus();
    } else if (a === "hackkaze") {
      if (a0 === "hack") out(T.hackAlias, "dim");
      const { runHack } = await import("./hack");
      await runHack(ctx, forcedHack(arg));
    } else if (a === "agent") out(data.agent.lines.join("\n"), "cy");
    else if (a === "tour") {
      // Alba's tour, from its first stop (the tour opens its own windows)
      out(data.tour.label, "dim");
      bus.emit("tour", {});
    } else if (a === "whoami")
      out([T.whoami.join("\n"), " ", link("about", T.more)]);
    else if ((a === "ls" && arg.startsWith("loot")) || a === "loot") {
      const l = deps.loot();
      out(
        [
          fill(T.loot.count, { found: l.found.length, total: l.total }),
          " ",
          link("inventory", T.loot.open),
        ],
        "ok",
      );
      l.found.forEach((x) => out([x.name, "  ", span("dim", x.value)]));
    } else if (a === "quests" || (a === "ls" && /quest/.test(arg)))
      out(
        data.quests.flatMap((q, i) => [
          i ? "\n" : null,
          link(q.id, q.id),
          " ".repeat(Math.max(0, 9 - q.id.length)),
          span("dim", `${q.name}. ${q.num}`),
        ]),
      );
    else if (a === "ls") {
      const L = T.ls;
      out([
        link("quests", L.quests),
        "  ",
        link("about", L.about),
        "  ",
        link("cv", L.cv),
        "  ",
        link("contact", L.contact),
        "  ",
        link("adforge", L.adforge),
        "  ",
        link("inventory", L.loot),
        "  ",
        link("friend", L.sealed),
        "  ",
        span("dim", L.alba),
      ]);
    } else if (a === "cv" || (a === "cat" && arg === "cv")) out(textCv());
    else if (a === "contact" || (a === "cat" && arg === "contact"))
      out(reach());
    else if (a === "about" || (a === "cat" && arg === "about"))
      out([T.about, " ", link("about", T.more)]);
    else if (a === "cat" && (arg === "alba" || !arg))
      art(albasay(T.cat, cols()), "hot");
    else if (a === "cat" || a === "open" || a === "cd") {
      const id = findTarget(arg, data.quests);
      if (id) {
        out(fill(T.opening, { target: arg }), "ok");
        await wait(160);
        deps.open(id);
      } else out(fill(T.noPass, { cmd: a, target: arg || T.nothing }), "bad");
    } else if (a === "feed") out(deps.feed() ? T.feed.ok : T.feed.busy, "ok");
    else if (a === "pet") {
      deps.pet();
      out(T.pet, "ok");
    } else if (a === "roll") {
      const n = loadedRoll(arg);
      if (n) out(T.roll.loaded, "dim");
      const v = await deps.throwDie(n || undefined);
      if (v)
        out(
          v === 20
            ? fill(T.roll.crit, { n: v })
            : v === 1
              ? fill(T.roll.fail, { n: v })
              : fill(T.roll.result, { n: v, note: deps.diceNote(v) }),
          v === 20 ? "hot" : v === 1 ? "bad" : "ok",
        );
    } else if (a === "wake") {
      deps.wake();
      out(T.wake, "ok");
    } else if (a === "calm") {
      deps.calm();
      out(T.calm, "ok");
    } else if (a === "laser" || a === "yarn" || a === "nap") {
      deps.setToy(a as ToyMode);
      out(
        a === "nap" ? T.nap : fill(T.toy, { toy: deps.toyName(a as ToyMode) }),
        "ok",
      );
    } else if (a === "forge") deps.open("adforge");
    else if (a === "lab" && data.posts.length) {
      out(
        data.posts.flatMap((p, i) => [
          i ? "\n" : null,
          link(p.href, p.title),
          "  ",
          span("dim", p.meta),
        ]),
      );
      out(link("lab", T.lab.goDown), "dim");
    } else if (a === "date") out(TEXT.date?.("", null) ?? "");
    else if (a === "clear") log.replaceChildren();
    else if (a === "exit") deps.close();
    else if (a === "q") out(T.quit, "dim");
    else if (a === "vim") out(T.vim, "dim");
    else if (a === "sudo") {
      out(T.sudo[0], "hot");
      out(T.sudo[1], "dim");
      deps.grant("hacker");
    } else if (a === "rm" && /rf/.test(arg)) {
      for (const f of T.rm.paths) {
        out(fill(T.rm.removed, { path: f }), "bad");
        await wait(260);
      }
      bus.emit("rmrf", {});
      await wait(300);
      out(T.rm.cannot, "hot");
      await wait(400);
      out(T.rm.rollback, "ok");
      deps.grant("hacker");
    } else if (a === "speak" || a === "mellon") {
      if (a === "mellon" || deps.doorWords.some((w) => arg.includes(w))) {
        deps.openDoor();
        out(T.speak.moves, "ok");
        await wait(350);
        deps.open("friend");
      } else out(T.speak.what);
    } else if (a === "fusrodah") {
      // the Roof shouts at the same time as the log is blasted
      deps.shout();
      const { blastLog } = await import("./fusrodah");
      await blastLog(ctx);
      out(data.shout.done, "hot");
    } else if (a === "casper") {
      listening = null;
      const { drawCasper } = await import("./casper");
      await drawCasper(ctx);
      deps.grant("casper");
      listening = startListening();
      paint();
    } else if (a === "alba") out(T.alba, "hot");
    else out(tpl(T.notFound, { cmd: a0, help: cmdBtn("help", "help") }), "bad");
  };

  const go = async (c: string, typed = false) => {
    if (busy) return;
    busy = true;
    host.classList.add("busy");
    try {
      await run(c, typed);
    } catch (e) {
      if (e !== DEAD) throw e;
    } finally {
      busy = false;
      host.classList.remove("busy");
    }
  };

  /* other rooms can hand the terminal a command */
  scope.add(
    receive(({ cmd, from }) => {
      if (busy) return;
      if (from) out(tpl(T.labSent, { link: link(from, T.backToPost) }), "dim");
      if (cmd === "/") {
        set("/");
        if (!deps.small()) inp.focus({ preventScroll: true });
      } else {
        if (inp.value) set("");
        void go(cmd);
      }
    }),
  );

  scope.listen(host, "click", (e) => {
    const t = e.target as Element;
    if (t.closest("[data-pal]")) {
      if (pal.hidden) {
        set("/");
        if (!deps.small()) inp.focus({ preventScroll: true });
      } else set("");
      return;
    }
    const f = t.closest<HTMLElement>("[data-fill]");
    if (f) {
      set(f.dataset.fill ?? "");
      inp.focus({ preventScroll: true });
      return;
    }
    const b = t.closest<HTMLElement>("[data-c]");
    if (b) {
      if (inp.value) set("");
      void go(b.dataset.c ?? "");
      return;
    }
    const o = t.closest<HTMLElement>("[data-open]");
    if (o) {
      deps.open(o.dataset.open ?? "");
      return;
    }
    if (!t.closest(".pal,.term-in") && !pal.hidden) set("");
  });
  scope.listen(log, "click", (e) => {
    const t = e.target as Element;
    if (
      !deps.small() &&
      !t.closest("button,a") &&
      !String(getSelection() ?? "")
    )
      inp.focus({ preventScroll: true });
  });
  for (const n of ["input", "keyup", "click", "select", "focus", "scroll"])
    scope.listen(inp, n, () => {
      if (n === "input") palette();
      paint();
    });
  scope.listen(inp, "keydown", (e) => {
    const open = !pal.hidden;
    const k = e.key;
    if (e.isComposing) return;
    if (open && k === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (open && opts.length && (k === "ArrowDown" || k === "ArrowUp")) {
      e.preventDefault();
      mark(sel + (k === "ArrowDown" ? 1 : -1));
      return;
    }
    if (open && opts.length && k === "Tab" && !e.shiftKey) {
      e.preventDefault();
      choose(opts[sel], true);
      return;
    }
    if (k === "Enter") {
      e.preventDefault();
      const v = inp.value;
      if (open && opts.length) {
        const ex = opts.find((c) => `/${c.name}` === v.trim().toLowerCase());
        choose(ex ?? opts[sel]);
        return;
      }
      close();
      set("");
      void go(v, true);
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      if (hi === history.length) draft = inp.value;
      hi = Math.max(
        0,
        Math.min(history.length, hi + (k === "ArrowUp" ? -1 : 1)),
      );
      inp.value = history[hi] ?? draft;
      inp.setSelectionRange(160, 160);
      close();
      paint();
    } else if (
      ((k === "Tab" && !e.shiftKey) ||
        (k === "ArrowRight" && inp.selectionStart === inp.value.length)) &&
      ghost.textContent &&
      !ghost.dataset.hint
    ) {
      e.preventDefault();
      set(inp.value + ghost.textContent);
    } else if (
      e.ctrlKey &&
      k === "c" &&
      inp.selectionStart === inp.selectionEnd
    ) {
      e.preventDefault();
      out([...prompt(true), ...tokens(inp.value), "^C"], "in");
      set("");
    } else if (e.ctrlKey && k === "l") {
      e.preventDefault();
      log.replaceChildren();
    }
  });
  /* the window focuses its pane; on desktop the input takes it (wm.js
     `v.focus`) */
  const pane = host.closest<HTMLElement>(".pane");
  if (pane) {
    scope.listen(pane, "focus", () => {
      if (!deps.small()) inp.focus({ preventScroll: true });
    });
    // the pane was focused while this chunk and its copy were loading
    if (document.activeElement === pane && !deps.small())
      inp.focus({ preventScroll: true });
  }
  void document.fonts?.ready.then(() => {
    if (!dead) paint();
  });
  paint();

  return {
    destroy() {
      // closed while he listened: he rests (the saved log says so)
      if (listening) out(data.casper.terminal.rest, "dim");
      listening = null;
      dead = true;
      waits.forEach((w) => {
        clearTimeout(w.id);
        w.no(DEAD);
      });
      waits.clear();
      liveSession()?.stop("away");
      saveLog([...log.childNodes]);
      scope.destroy();
      host.classList.remove("term", "busy");
      view.remove();
      keys.remove();
      termIn.remove();
    },
  };
}
