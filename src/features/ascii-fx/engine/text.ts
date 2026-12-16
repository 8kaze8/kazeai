/**
 * Text art (ascii.js): figlet with KazeOS's own five-row letters and a
 * drafted shadow, the albasay speech bubble, and word wrapping. Pure
 * functions: strings in, strings out.
 */

/* ── figlet: our own five-row letters ── */
const F5: Readonly<Record<string, string>> = {
  A: " ## /#  #/####/#  #/#  #",
  B: "### /#  #/### /#  #/### ",
  C: " ###/#   /#   /#   / ###",
  D: "### /#  #/#  #/#  #/### ",
  E: "####/#   /### /#   /####",
  F: "####/#   /### /#   /#   ",
  G: " ###/#   /# ##/#  #/ ###",
  H: "#  #/#  #/####/#  #/#  #",
  I: "#/#/#/#/#",
  J: "  ##/   #/   #/#  #/ ## ",
  K: "#  #/# # /##  /# # /#  #",
  L: "#   /#   /#   /#   /####",
  M: "#   #/## ##/# # #/#   #/#   #",
  N: "#   #/##  #/# # #/#  ##/#   #",
  O: " ## /#  #/#  #/#  #/ ## ",
  P: "### /#  #/### /#   /#   ",
  Q: " ## /#  #/#  #/# ##/ ###",
  R: "### /#  #/### /# # /#  #",
  S: " ###/#   / ## /   #/### ",
  T: "#####/  #  /  #  /  #  /  #  ",
  U: "#  #/#  #/#  #/#  #/ ## ",
  V: "#   #/#   #/#   #/ # # /  #  ",
  W: "#   #/#   #/# # #/## ##/#   #",
  X: "#   #/ # # /  #  / # # /#   #",
  Y: "#   #/ # # /  #  /  #  /  #  ",
  Z: "####/  # / #  /#   /####",
  0: " ## /# ##/## #/#  #/ ## ",
  1: " # /## / # / # /###",
  2: "### /   #/ ## /#   /####",
  3: "### /   #/ ## /   #/### ",
  4: "#  #/#  #/####/   #/   #",
  5: "####/#   /### /   #/### ",
  6: " ## /#   /### /#  #/ ## ",
  7: "####/   #/  # / #  / #  ",
  8: " ## /#  #/ ## /#  #/ ## ",
  9: " ## /#  #/ ###/   #/ ## ",
  "!": "#/#/#/ /#",
  "?": "### /   #/ ## /    / #  ",
  ".": " / / / /#",
  ",": "  /  /  / #/# ",
  ":": " /#/ /#/ ",
  "-": "   /   /###/   /   ",
  "+": "   / # /###/ # /   ",
  "'": "#/#/ / / ",
  "/": "    #/   # /  #  / #   /#    ",
  _: "    /    /    /    /####",
  "@": " ### /#   #/# ###/# #  / ### ",
  "&": " ##  /#  # / ##  /#  # / ## #",
  "#": " # # /#####/ # # /#####/ # # ",
  "(": " #/# /# /# / #",
  ")": "# / #/ #/ #/# ",
  "=": "   /###/   /###/   ",
  "<": "  #/ # /#  / # /  #",
  ">": "#  / # /  #/ # /#  ",
  "♥": " # # /#####/#####/ ### /  #  ",
  " ": "  /  /  /  /  ",
};

/** Turkish dotless i and accents fold to the plain letters. */
const up = (s: string) =>
  s.replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

/**
 * Big letters fitted to `cols`: double-size blocks with a box-drawing shadow,
 * or a compact half-block style below 62 columns. Wraps on words, then on
 * letters if one word is too wide. Unknown characters are dropped.
 */
export function figlet(text: string, cols: number): string {
  const t = [...up(text)].filter((c) => Object.hasOwn(F5, c));
  const small = cols < 62;
  const sc = small ? 1 : 2;
  const g = t.map((c) => (F5[c] ?? "").split("/"));
  const wd = (r: string[]) =>
    ((r[0] ?? "").length * sc + sc * (small ? 1 : 0.5) + (small ? 0 : 1)) | 0;
  /* wrap on words, then on letters if a single word is too wide */
  const lines: string[][][] = [[]];
  const cur = () => lines[lines.length - 1] ?? [];
  let w = 0;
  let word: string[][] = [];
  let ww = 0;
  const flush = () => {
    if (w && w + ww > cols) {
      lines.push([]);
      w = 0;
    }
    word.forEach((r) => {
      const k = wd(r);
      if (w + k > cols) {
        lines.push([]);
        w = 0;
      }
      cur().push(r);
      w += k;
    });
    word = [];
    ww = 0;
  };
  g.forEach((r, i) => {
    if (t[i] === " ") {
      flush();
      if (w) {
        cur().push(r);
        w += wd(r);
      }
    } else {
      word.push(r);
      ww += wd(r);
    }
  });
  flush();
  return lines
    .filter((l) => l.length)
    .map((line) => {
      const F = Array.from({ length: 5 }, () => "");
      line.forEach((r) => {
        for (let y = 0; y < 5; y++)
          F[y] +=
            [...(r[y] ?? "")].map((c) => c.repeat(sc)).join("") +
            " ".repeat(wd(r) - (r[0] ?? "").length * sc);
      });
      const at = (x: number, y: number) =>
        y >= 0 && y < 5 && (F[y] ?? "")[x] === "#";
      const width = (F[0] ?? "").length;
      if (small)
        return [0, 2, 4]
          .map((y) =>
            Array.from({ length: width }, (_, x) => {
              const a = at(x, y);
              const b = at(x, y + 1);
              return a && b ? "█" : a ? "▀" : b ? "▄" : " ";
            }).join(""),
          )
          .join("\n");
      const S = (x: number, y: number) =>
        !at(x, y) && (at(x - 1, y) || at(x, y - 1) || at(x - 1, y - 1));
      const out: string[] = [];
      for (let y = 0; y < 6; y++) {
        let o = "";
        for (let x = 0; x <= width; x++) {
          if (at(x, y)) {
            o += "█";
            continue;
          }
          if (!S(x, y)) {
            o += " ";
            continue;
          }
          const l = S(x - 1, y);
          const r = S(x + 1, y);
          const u = S(x, y - 1);
          const d = S(x, y + 1);
          o +=
            l && r
              ? "═"
              : u && d
                ? "║"
                : l && d
                  ? "╗"
                  : u && l
                    ? "╝"
                    : u && r
                      ? "╚"
                      : d && r
                        ? "╔"
                        : d
                          ? "╗"
                          : r
                            ? "╚"
                            : "╝";
        }
        out.push(o.replace(/\s+$/, ""));
      }
      return out.join("\n");
    })
    .join("\n");
}

/* ── albasay ── */

/** Wraps on spaces at `w` columns; a word longer than `w` is cut. */
export function wrapText(s: string, w: number): string[] {
  return s.split("\n").flatMap((p) => {
    const o: string[] = [];
    let l = "";
    p.split(/\s+/).forEach((word) => {
      let k = word;
      while (k.length > w) {
        if (l) {
          o.push(l);
          l = "";
        }
        o.push(k.slice(0, w));
        k = k.slice(w);
      }
      if (`${l} ${k}`.trim().length > w) {
        o.push(l);
        l = k;
      } else l = `${l} ${k}`.trim();
    });
    o.push(l);
    return o;
  });
}

const SAYS = String.raw`
    \
     \   /\___/\
        (  o.o  )
        (  =^=  )
         )     (   _
        (  | |  ) ( )
        (__|_|__)_/ /
`
  .replace(/^\n/, "")
  .replace(/\n$/, "")
  .split("\n");

/**
 * Alba says it: a bubble (12–46 columns wide) over the ASCII cat. `face`
 * replaces her eyes (`ooo` talking, `-.-` blinking). `raw` keeps the text's
 * own lines (figlet piped into albasay).
 */
export function albasay(
  text: string,
  cols: number,
  face = "o.o",
  raw = false,
): string {
  const ls = raw
    ? text.split("\n")
    : wrapText(text, Math.max(12, Math.min(46, cols - 6)));
  const w = Math.max(...ls.map((l) => l.length));
  const n = ls.length - 1;
  return [
    ` ${"_".repeat(w + 2)}`,
    ...ls.map((l, i) => {
      const [a, b] = !n
        ? ["<", ">"]
        : i === 0
          ? ["/", "\\"]
          : i === n
            ? ["\\", "/"]
            : ["|", "|"];
      return `${a} ${l.padEnd(w)} ${b}`;
    }),
    ` ${"-".repeat(w + 2)}`,
    ...SAYS,
  ]
    .join("\n")
    .replace("o.o  )", `${face}  )`);
}
