/**
 * hackkaze (terminal.js `hack()`): a fake intrusion with a SIMULATION
 * disclaimer. Every host, port and password is invented and says so. A
 * stealth d20 decides: 1 → Alba unplugs the router (quake, no loot);
 * anything else → ACCESS GRANTED, a dummy password, a paw on the keyboard,
 * the Root Access Badge and confetti. Any key aborts.
 */
import { fill } from "@/content/fill";
import { createSession, isStop } from "@/features/ascii-fx/engine/session";
import { albasay, figlet } from "@/features/ascii-fx/engine/text";
import { mordorParts } from "@/features/mordor/model/text";
import { formatPercent } from "@/lib/format";
import { PIX_PATHS } from "@/features/os/ui/pixels";
import { append, h, span, svg, tpl, type Child } from "./dom";
import type { TermCtx } from "./types";

const pick = <V>(a: readonly V[]): V => a[(Math.random() * a.length) | 0] as V;
const n16 = () => ((Math.random() * 65536) | 0).toString(16).padStart(4, "0");

/** The paw icon, drawn from the pixel-icon path data. */
function paw(): SVGSVGElement {
  const [solid, tone] = PIX_PATHS.paw;
  return svg(
    "svg",
    {
      class: "od-icon",
      viewBox: "0 0 12 12",
      "shape-rendering": "crispEdges",
      "aria-hidden": "true",
      focusable: "false",
    },
    svg("path", { fill: "currentColor", d: solid }),
    svg("path", { fill: "currentColor", opacity: ".45", d: tone }),
  );
}

/** Mordor text bar as nodes (`KOS.mordor.html`). */
function mordorNodes(p: number, n: number, locale: string): Child[] {
  const m = mordorParts(p, n, locale);
  return [
    "[",
    h("i", { class: "md-e" }, "🧙"),
    span("md-on", m.on),
    span("md-off", m.off),
    h("i", { class: m.hot ? "md-e md-hot" : "md-e" }, "🌋"),
    `] ${m.pctPadded}`,
  ];
}

export async function runHack(ctx: TermCtx, force: number): Promise<void> {
  const { deps, out } = ctx;
  const H = deps.data.hackkaze;
  const small = deps.small();
  out(H.simulation, "dim");
  const s = createSession(ctx.view, {
    cls: "hackers",
    label: "hackkaze",
    foot: deps.touch() ? H.abortHint.mobile : H.abortHint.desktop,
    bus: deps.bus,
    still: deps.still,
  });
  const box = h("div", { class: "hk" });
  s.el.prepend(box);
  const ln = (kids: Child | Child[], cls = "") => {
    const p = h("p", cls ? { class: cls } : null);
    append(p, Array.isArray(kids) ? kids : [kids]);
    box.append(p);
    while (box.children.length > 70) box.firstChild?.remove();
    box.scrollTop = box.scrollHeight;
    return p;
  };
  const wide = () => box.clientWidth > 560;
  const dump = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const b = Array.from({ length: wide() ? 8 : 4 }, n16);
      ln([
        span("dim", `0x${n16()}`),
        `  ${b.join(" ")}  `,
        span("hot", pick(H.dumpWords)),
      ]);
      await s.wait(34);
    }
  };
  const bar = async (t: string, ms: number, odd = false) => {
    const p = ln("");
    const N = wide() ? 28 : 14;
    const st = 26;
    for (let i = 0; i <= st; i++) {
      const stall = odd && i > 18 && i < 23;
      const f = stall ? 0.99 : i / st;
      const k = Math.round(f * N);
      p.replaceChildren(
        `${t}\n[`,
        span("cy", "#".repeat(k)),
        `${".".repeat(N - k)}] ${formatPercent(f * 100, deps.locale).padStart(4)}`,
      );
      box.scrollTop = box.scrollHeight;
      await s.wait(ms / st + (stall ? 160 : 0));
    }
    return p;
  };

  let r = 0;
  let fail = false;
  try {
    const t = ln("");
    for (const c of H.init) {
      t.textContent += c;
      await s.wait(30);
    }
    await s.wait(260);
    ln([`${H.target} `, span("dim", H.targetNote)]);
    await s.wait(300);
    ln(H.scanning);
    for (const p of H.ports) {
      await s.wait(190);
      ln([
        `${p.port.padEnd(9)} `,
        span(
          p.state === "open" ? "ok" : p.state === "closed" ? "bad" : "hot",
          p.state.padEnd(8),
        ),
        ` ${p.note}`,
      ]);
    }
    await s.wait(260);
    await bar(H.firewall, 700);
    await dump(9);
    await bar(H.purrwall, 900, true);
    await dump(3);
    const wp = ln("");
    const wn = wide() ? 28 : 14;
    for (let i = 0; i <= wn; i++) {
      wp.replaceChildren(`${H.mainframe}\n`);
      append(wp, mordorNodes(i / wn, wn, deps.locale));
      box.scrollTop = box.scrollHeight;
      await s.wait(1100 / wn);
    }
    await s.wait(220);
    r = force || 1 + Math.floor(Math.random() * 20);
    const d = ln(H.stealth);
    const b = h("b");
    d.append(b);
    for (let i = 0; i < 12; i++) {
      b.textContent = String((1 + Math.random() * 20) | 0);
      await s.wait(45 + i * 9);
    }
    b.textContent = String(r);
    b.className = r === 1 ? "bad" : "hot";
    await s.wait(600);
    if (r === 1) {
      fail = true;
      deps.bus.emit("router", {});
      s.el.classList.add("cut");
      ln(H.signalLost, "bad");
      await s.wait(350);
      ln(H.noCarrier, "bad");
      await s.wait(1100);
    } else {
      const pw = pick(H.passwords);
      const A = "abcdefghijklmnopqrstuvwxyz0123456789_#$%&@";
      const p = ln(H.cracking);
      const g = h("div", { class: "slots" });
      g.style.setProperty("--n", String(pw.length));
      const c = [...pw].map(() => h("i"));
      g.append(...c);
      box.append(g);
      box.scrollTop = box.scrollHeight;
      const order = [...pw].map((_, i) => i).sort(() => Math.random() - 0.5);
      const lock = new Set<number>();
      for (let k = 0; k < order.length; k++) {
        for (let j = 0; j < (k < 2 ? 9 : 5); j++) {
          c.forEach((e, i) => {
            if (!lock.has(i)) e.textContent = pick([...A]);
          });
          await s.wait(38);
        }
        const i = order[k] ?? 0;
        lock.add(i);
        const slot = c[i];
        if (slot) {
          slot.textContent = pw.charAt(i);
          slot.className = "on";
        }
      }
      c.forEach((e, i) => (e.textContent = pw.charAt(i)));
      const [before, after] = H.found.split("{pw}");
      p.replaceChildren(
        before ?? "",
        h("b", { class: "hot" }, pw),
        after ?? "",
        " ",
        span("dim", H.foundNote),
      );
      await s.wait(900);
      await dump(3);
      const f = h("pre", { class: "fig" });
      f.textContent = figlet(
        H.granted,
        Math.floor(
          small ? (box.clientWidth - 28) / 7.8 : (box.clientWidth - 40) / 8.4,
        ),
      );
      box.append(f);
      box.scrollTop = box.scrollHeight;
      await s.wait(1700);
      /* and then somebody walks across the keyboard */
      const k = ln("", "cy");
      s.el.append(h("div", { class: "paw" }, paw()));
      await s.wait(380);
      for (const ch of H.paw) {
        k.textContent += ch;
        box.scrollTop = box.scrollHeight;
        await s.wait(36);
      }
      await s.wait(500);
    }
    s.stop("end");
  } catch (e) {
    if (!isStop(e)) throw e;
  }
  const done = await s.done;
  if (done.by !== "end") {
    out("^C", "dim");
    out(tpl(H.aborted, { link: ctx.link("contact", H.abortedLink) }), "dim");
    ctx.focus();
    return;
  }
  if (fail) {
    out(H.failure.result, "bad");
    out(H.failure.error, "hot");
    out([H.failure.reason, " ", ctx.cmd("hackkaze", H.failure.retry)]);
    ctx.focus();
    return;
  }
  out(fill(H.success.result, { n: r }), "ok");
  const q = out("", "hot");
  for (const c of H.success.kidding) {
    q.textContent += c;
    if (!deps.still()) await ctx.wait(26);
  }
  ctx.art(albasay(H.success.albasay, ctx.cols()), "hot");
  out(ctx.reach());
  out([
    ctx.link("contact", H.success.contact),
    "   ",
    ctx.link("cv", H.success.cv),
  ]);
  deps.grant("rootbadge");
  deps.party();
  ctx.focus();
}
