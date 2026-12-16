/**
 * love (love.js): a few lines of code, then a drawing. The code is typed,
 * the screen turns into blueprint paper, and a heart is drafted the way an
 * architect would: centre lines, construction geometry, the outline traced
 * by a crosshair, dimensions (∞ both ways), a material note and a title
 * block. Then Alba sits on the title block and the days are counted.
 *
 * Facts on this sheet: a name, a date, a profession. Nothing else.
 * The SVG is built with createElementNS; its text is set as text.
 */
import { onFrame } from "@/engine/scheduler";
import { createSession, isStop } from "@/features/ascii-fx/engine/session";
import { Cat } from "@/features/alba/engine/cat";
import { POSES } from "@/features/alba/engine/poses";
import { daysTogether, uptimeText } from "../model/love";
import { h, svg } from "./dom";
import type { TermCtx } from "./types";

type LoveCopy = TermCtx["deps"]["data"]["love"];

export interface Seat {
  x: number;
  y: number;
  u: number;
}

export interface Sheet {
  el: SVGSVGElement;
  /** When and for how long the heart outline is traced (s). */
  H0: number;
  HT: number;
  seat: Seat;
}

/** The sheet is laid out in real pixels, so lettering stays readable. */
export function sheet(W: number, H: number, copy: LoveCopy): Sheet {
  const small = W < 620;
  const m = small ? 12 : 20;
  const o: SVGElement[] = [];
  const T: SVGElement[] = [];
  const s = (d: string, cls: string, at: number, dur: number) => {
    const p = svg("path", { class: `dr ${cls}`, pathLength: 1, d });
    p.style.setProperty("--d", `${at}s`);
    p.style.setProperty("--t", `${dur}s`);
    o.push(p);
    return p;
  };
  const t = (
    x: number,
    y: number,
    txt: string,
    cls: string,
    at: number,
    a = "start",
  ) => {
    const e = svg("text", { class: `lt ${cls}`, x, y, "text-anchor": a }, txt);
    e.style.setProperty("--d", `${at}s`);
    T.push(e);
  };
  /* dash-dot lines slide in from one end */
  const cl = (x1: number, y1: number, x2: number, y2: number, at: number) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.ceil(L / 26);
    const e = svg("line", { class: "cl", x1, y1, x2, y2 });
    e.style.setProperty("--d", `${at}s`);
    e.style.setProperty("--l", `${L.toFixed(1)}px`);
    e.style.setProperty("--o", `${(-L).toFixed(1)}px`);
    e.style.strokeDasharray = `${"16 4 2 4 ".repeat(n)}0 ${L.toFixed(1)}`;
    o.push(e);
  };
  /* frame */
  s(`M${m} ${m}H${W - m}V${H - m}H${m}Z`, "mid", 0, 0.8);
  if (!small)
    s(
      `M${m - 7} ${m - 7}H${W - m + 7}V${H - m + 7}H${m - 7}Z`,
      "thin",
      0.1,
      0.8,
    );
  /* title block */
  const bw = small ? W - 2 * m : Math.min(380, W * 0.46);
  const bh = small ? 126 : 138;
  const bx = W - m - bw;
  const by = H - m - bh;
  const r = bh / 3;
  const mid = bx + bw * 0.54;
  s(`M${bx} ${H - m}V${by}H${W - m}`, "mid", 0.5, 0.6);
  s(`M${bx} ${by + r}H${W - m}`, "thin", 0.7, 0.5);
  s(`M${bx} ${by + 2 * r}H${W - m}`, "thin", 0.8, 0.5);
  s(`M${mid} ${small ? by : by + r}V${H - m}`, "thin", 0.9, 0.4);
  const tb = copy.titleBlock;
  const fields: Array<[string, string, number, number]> = [
    [tb.project.label, tb.project.value, bx, by],
    ...(small
      ? [
          [tb.scale.label, tb.scale.value, mid, by] as [
            string,
            string,
            number,
            number,
          ],
        ]
      : []),
    [tb.architect.label, tb.architect.value, bx, by + r],
    [tb.engineer.label, tb.engineer.value, mid, by + r],
    [tb.date.label, tb.date.value, bx, by + 2 * r],
    [tb.rev.label, tb.rev.value, mid, by + 2 * r],
  ];
  fields.forEach(([k, v, x, y], i) => {
    t(x + 10, y + 16, k, "lab", 1 + i * 0.12);
    t(x + 10, y + r - 7, v, "val", 1.06 + i * 0.12);
  });
  /* heart: a square standing on its corner, and a half circle on each
     upper side */
  const top = m + (small ? 50 : 54);
  const bot = small ? by - 64 : H - m - 64;
  const aw = small ? W - 2 * m - 84 : W - 2 * m - 240;
  const sq = Math.min(
    (bot - top) / 1.5607,
    aw / 1.7071,
    small ? 1e9 : (by - top + 70) / 1.5607,
  );
  const cx = small ? W / 2 + 14 : m + (W - 2 * m) * 0.43;
  const q = sq / Math.SQRT2;
  const cy = top + sq * 0.8536 + Math.max(0, (bot - top - sq * 1.5607) / 2);
  const R = sq / 2;
  const k = q / 2;
  /* inset copy: arcs shrink, sides move in, notch and tip slide down the
     centre line */
  const heart = (g: number) => {
    const a = R - g;
    const f = 1 / Math.SQRT2;
    const px = k + a * f;
    const py = -k + a * f;
    const ny = -k + k * 0 - Math.sqrt(Math.max(0, a * a - k * k));
    const tip = q - g * Math.SQRT2;
    return `M${cx} ${cy + ny}A${a} ${a} 0 0 1 ${cx + px} ${cy + py}L${cx} ${cy + tip}L${cx - px} ${cy + py}A${a} ${a} 0 0 1 ${cx} ${cy + ny}Z`;
  };
  cl(cx, top - 18, cx, cy + q + 16, 1.2);
  cl(cx - k - R - 14, cy - k, cx + k + R + 14, cy - k, 1.35);
  s(
    `M${cx} ${cy - q}L${cx + q} ${cy}L${cx} ${cy + q}L${cx - q} ${cy}Z`,
    "ghost",
    1.5,
    0.9,
  );
  [-1, 1].forEach((d, i) =>
    s(
      `M${cx + d * k + R} ${cy - k}A${R} ${R} 0 1 1 ${cx + d * k - R} ${cy - k}A${R} ${R} 0 1 1 ${cx + d * k + R} ${cy - k}`,
      "ghost",
      1.7 + i * 0.25,
      0.9,
    ),
  );
  const H0 = 2.5;
  const HT = 2.6;
  const beat = svg("g", { class: "beat" });
  beat.append(
    svg("path", { class: "dr main", id: "h0", pathLength: 1, d: heart(0) }),
  );
  beat.append(s(heart(Math.max(7, sq * 0.04)), "thin", H0 + HT - 0.3, 1.4));
  o.pop();
  o.push(beat);
  /* dimensions, with the slanted ticks architects use */
  const tick = (x: number, y: number, at: number) =>
    s(`M${x - 6} ${y + 6}L${x + 6} ${y - 6}`, "mid", at, 0.2);
  const xl = cx - k - R;
  const xr = cx + k + R;
  const yt = cy - k - R;
  const yb = cy + q;
  const dy = yt - (small ? 20 : 26);
  const dx = xl - (small ? 22 : 40);
  const A = 5.6;
  s(`M${xl} ${cy - k - 8}V${dy - 8}`, "thin", A, 0.4);
  s(`M${xr} ${cy - k - 8}V${dy - 8}`, "thin", A + 0.1, 0.4);
  s(`M${xl} ${dy}H${cx - 18}M${cx + 18} ${dy}H${xr}`, "thin", A + 0.3, 0.5);
  tick(xl, dy, A + 0.7);
  tick(xr, dy, A + 0.7);
  t(cx, dy + 9, "∞", "inf", A + 0.8, "middle");
  s(`M${cx - k - 6} ${yt}H${dx - 8}`, "thin", A + 0.2, 0.4);
  s(`M${cx - 8} ${yb}H${dx - 8}`, "thin", A + 0.3, 0.4);
  const my = (yt + yb) / 2;
  s(`M${dx} ${yt}V${my - 18}M${dx} ${my + 18}V${yb}`, "thin", A + 0.5, 0.5);
  tick(dx, yt, A + 0.9);
  tick(dx, yb, A + 0.9);
  t(dx, my + 9, "∞", "inf", A + 1, "middle");
  /* material note on a leader */
  const dot = (x: number, y: number, rad: number) => {
    const c = svg("circle", { class: "dot", cx: x, cy: y, r: rad });
    c.style.setProperty("--d", `${A + 0.9}s`);
    o.push(c);
  };
  if (small) {
    const lx = cx - R * 0.42;
    const ly = cy + q * 0.42;
    s(`M${lx} ${ly}L${lx - 34} ${yb - 2}H${m + 12}`, "thin", A + 0.9, 0.5);
    dot(lx, ly, 3);
    t(m + 12, yb + 16, copy.notes.material, "note", A + 1.2);
  } else {
    const lx = cx + k + R * 0.45;
    const ly = cy - k + R * 0.2;
    const ex = xr + 34;
    s(
      `M${lx} ${ly}L${ex} ${ly - 46}H${Math.min(W - m - 12, ex + 168)}`,
      "thin",
      A + 0.9,
      0.5,
    );
    dot(lx, ly, 3.5);
    t(ex + 6, ly - 54, copy.notes.material, "note", A + 1.2);
    t(m + 16, H - m - 44, copy.notes.scale, "note", A + 1.5);
  }
  t(
    m + (small ? 12 : 16),
    small ? by - 16 : H - m - 18,
    uptimeText(0, copy.uptime),
    "up",
    A + 1.6,
  );
  const root = svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  root.style.setProperty("--cx", `${cx}px`);
  root.style.setProperty("--cy", `${cy}px`);
  root.append(
    ...o,
    ...T,
    svg(
      "g",
      { class: "cross" },
      svg("path", { d: "M-9999 0H9999M0 -9999V9999" }),
      svg("rect", { x: -5, y: -5, width: 10, height: 10 }),
      svg("text", { x: 12, y: -10 }),
    ),
  );
  return {
    el: root,
    H0,
    HT,
    seat: {
      x: W - m - (small ? 46 : 62),
      y: by + 1,
      u: W < 350 ? 0.7 : small ? 0.82 : 1.15,
    },
  };
}

const KIND: Record<string, string> = {
  plain: "",
  keyword: "k",
  operator: "o",
  type: "t",
  string: "s",
  function: "f",
  comment: "c",
};

export async function runLove(ctx: TermCtx): Promise<void> {
  const { deps } = ctx;
  const copy = deps.data.love;
  const small = deps.small();
  const still = deps.still();
  const ses = createSession(small ? document.body : ctx.root, {
    cls: "love",
    label: "love",
    foot: deps.touch() ? copy.footer.mobile : copy.footer.desktop,
    bus: deps.bus,
    still: deps.still,
  });
  const el = ses.el;
  el.setAttribute("role", "img");
  /* the loot waits until the drawing is closed; nothing should pop up over
     it */
  let drawn = false;
  const cleanup: Array<() => void> = [
    () => {
      if (drawn) deps.grant("love");
      document.body.classList.remove("alba-moved");
    },
  ];
  if (small) document.body.classList.add("alba-moved");
  void ses.done.then(() => cleanup.forEach((f) => f()));
  try {
    const pre = h("pre", { class: "love-code" });
    el.prepend(pre);
    for (const line of copy.code) {
      const p = h("code");
      pre.append(p);
      for (const tok of line) {
        const k = KIND[tok.kind] ?? "";
        const e = h("span", { class: `k-${k}` });
        p.append(e);
        if (still) {
          e.textContent = tok.text;
          continue;
        }
        for (const ch of tok.text) {
          e.textContent += ch;
          await ses.wait(
            k === "c" ? 20 : ch === " " ? 58 : 34 + Math.random() * 38,
          );
        }
      }
      await ses.wait(420);
    }
    await ses.wait(900);
    if (still) pre.remove();
    else {
      pre.classList.add("out");
      el.classList.add("bp");
      await ses.wait(700);
      pre.remove();
    }
    el.classList.add("bp");
    if (still) el.classList.add("done");
    const box = h("div", { class: "bp-sheet" });
    el.prepend(box);
    const born = performance.now();
    let cat: Cat | null = null;
    let geo: Sheet | null = null;
    const n = daysTogether(copy.married);
    let shown = still ? n : 0;
    /** The count-up is over: from now on it follows the calendar. */
    let counted = still;
    const label = (d: number) =>
      el.setAttribute(
        "aria-label",
        copy.label.replace("{uptime}", uptimeText(d, copy.uptime)),
      );
    label(n);
    const count = () => {
      const u = box.querySelector(".up");
      if (u) u.textContent = uptimeText(shown, copy.uptime);
    };
    const seat = () => {
      if (!cat || !geo) return;
      cat.cv.style.left = `${geo.seat.x - cat.OX * cat.px}px`;
      cat.cv.style.top = `${geo.seat.y - cat.OY * cat.px}px`;
    };
    const put = (first: boolean) => {
      const r = el.getBoundingClientRect();
      const f = el.querySelector<HTMLElement>(".show-stop")?.offsetHeight ?? 0;
      geo = sheet(Math.round(r.width), Math.round(r.height - f), copy);
      box.replaceChildren(geo.el);
      if (!first) el.classList.add("done");
      if (cat) {
        cat.resize(geo.seat.u);
        box.append(cat.cv);
        seat();
      }
      count();
    };
    put(true);
    const rs = () => put(false);
    addEventListener("resize", rs);
    cleanup.push(() => removeEventListener("resize", rs));
    /* she takes the corner above the title block */
    const pose = (t: number) => {
      if (!cat) return;
      const q = POSES.sit;
      const w = Math.sin(t * 1.9) * 0.5 + Math.sin(t * 0.83) * 0.3;
      cat.time = t;
      cat.tail = cat.tail.map((_, i) => {
        const u = i / 9;
        const b =
          u < 0.5
            ? q.t0 + (q.t1 - q.t0) * u * 2
            : q.t1 + (q.t2 - q.t1) * (u * 2 - 1);
        return ((b + Math.max(0, u - 0.35) * (58 + w * 62)) * Math.PI) / 180;
      });
      const bl = t % 4.7;
      cat.p.eye = bl > 4.5 ? 0.08 : 1;
      cat.lx = 0.5 + Math.sin(t * 0.4) * 0.25;
      cat.render();
    };
    const sit = () => {
      if (!geo) return;
      cat = new Cat({ layer: box, unit: geo.seat.u, coat: deps.coat() });
      document.body.classList.add("alba-moved");
      drawn = true;
      cat.p = { ...POSES.sit };
      cat.state = "sit";
      cat.surf = { key: "love", x1: 0, x2: 0, y: 0 };
      cat.dir = cat.flip = -1;
      cat.lx = 0.4;
      cat.ly = 0;
      cat.cv.className = "sitter";
      seat();
      pose(0);
    };
    /* the counter follows the calendar once it has counted up, even when
       today is the date itself (P-DEC-08) */
    const iv = setInterval(() => {
      if (!counted) return;
      const d = daysTogether(copy.married);
      if (d !== shown) {
        shown = d;
        count();
        label(d);
      }
    }, 1000);
    cleanup.push(() => clearInterval(iv));
    if (still) {
      sit();
      await ses.done;
      return;
    }
    const off = onFrame((_dt, now) => {
      if (ses.over || !geo) return;
      const t = (now - born) / 1000;
      const hp = box.querySelector<SVGPathElement>("#h0");
      const c = box.querySelector<SVGGElement>(".cross");
      const k = (t - geo.H0) / geo.HT;
      if (hp)
        hp.style.strokeDashoffset = String(1 - Math.max(-0.05, Math.min(1, k)));
      if (hp && c && k > -0.2 && k < 1.05 && !el.classList.contains("done")) {
        const e = Math.max(0, Math.min(1, k));
        const p = hp.getPointAtLength(hp.getTotalLength() * e);
        c.style.opacity = String(k < 0 ? (k + 0.2) * 5 : k > 1 ? 0 : 1);
        c.setAttribute(
          "transform",
          `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`,
        );
        const tx = c.querySelector("text");
        if (tx) tx.textContent = `${p.x.toFixed(0)}, ${p.y.toFixed(0)}`;
      } else if (c) c.style.opacity = "0";
      if (t > 7.2 && shown < n) {
        shown = Math.min(n, Math.ceil(((t - 7.2) / 1.1) * n));
        count();
      }
      if (t > 7.2 && shown >= n) counted = true;
      if (t > 8 && !cat) sit();
      if (cat) pose(t - 8);
    });
    cleanup.push(off);
    await ses.done;
  } catch (e) {
    if (!isStop(e)) throw e;
  }
}
