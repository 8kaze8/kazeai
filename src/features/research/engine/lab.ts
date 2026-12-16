/**
 * The Research Lab floor, live (lab.js `KOS.lab`): the category and tag
 * filters over the server-rendered pile, the "found" line and the dusty
 * shelf wall behind it. Loaded only when the Lab floor is reached, so the
 * Desk's first load carries none of it.
 *
 * DOM contract (features/research/ui/LabFloor.tsx):
 *   root          .rl-lab
 *   categories    .by [data-cat]           (aria-pressed)
 *   tags          .index [data-tag]        (aria-pressed)
 *   items         .pile li[data-cat][data-tags]   (.off + inert when out)
 *   found line    .found
 *   empty state   .none (hidden), its button [data-cat=""] resets both
 *   wall          canvas.rl-wall (a sibling before the root)
 */
import { fill } from "@/content/fill";
import { createScope, type Engine } from "@/engine/lifecycle";
import type { AppBus } from "@/features/os/model/bus";
import {
  labFilter,
  matches,
  pickCategory,
  pickTag,
  type LabFilter,
} from "../model/labFilter";

export interface LabOptions {
  wall: HTMLCanvasElement | null;
  /** The unfiltered line ("4 on the bench, one of them finished."). */
  all: string;
  /** "{n} of {total} on the bench." */
  some: string;
  bus: AppBus;
  filter?: typeof labFilter;
}

/** The pile is re-measured (Alba's ledge) after items finish moving. */
const SETTLE_MS = 620;

export function createLab(root: HTMLElement, o: LabOptions): Engine {
  const scope = createScope();
  const filter = o.filter ?? labFilter;
  const items = [...root.querySelectorAll<HTMLLIElement>(".pile li")];
  const cats = [...root.querySelectorAll<HTMLElement>(".by [data-cat]")];
  const tags = [...root.querySelectorAll<HTMLElement>(".index [data-tag]")];
  const found = root.querySelector<HTMLElement>(".found");
  const none = root.querySelector<HTMLElement>(".none");
  const post = (li: HTMLElement) => ({
    cat: li.dataset.cat ?? "",
    tags: (li.dataset.tags ?? "").split(" ").filter(Boolean),
  });

  let settle: () => void = () => {};
  const apply = (f: LabFilter) => {
    let n = 0;
    for (const li of items) {
      const on = matches(f, post(li));
      if (on) n++;
      li.classList.toggle("off", !on);
      li.inert = !on;
    }
    for (const b of cats) {
      b.setAttribute("aria-pressed", String(b.dataset.cat === f.cat));
    }
    for (const b of tags) {
      b.setAttribute("aria-pressed", String(b.dataset.tag === f.tag));
    }
    if (found) {
      found.textContent =
        n === items.length ? o.all : fill(o.some, { n, total: items.length });
    }
    if (none) none.hidden = n > 0;
    // Focus that sat on an item that just left goes to the first one left.
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(".pile li.off")) {
      root
        .querySelector<HTMLElement>(".pile li:not(.off) a, .none .btn")
        ?.focus({ preventScroll: true });
    }
    o.bus.emit("layout", {});
    settle();
    settle = scope.timeout(() => o.bus.emit("layout", {}), SETTLE_MS);
  };

  scope.listen(root, "click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    const c = t?.closest<HTMLElement>("[data-cat]");
    const g = t?.closest<HTMLElement>("[data-tag]");
    const f = filter.get();
    if (c) {
      filter.set(
        pickCategory(f, c.dataset.cat ?? "", c.classList.contains("btn")),
      );
    }
    if (g) filter.set(pickTag(filter.get(), g.dataset.tag ?? ""));
  });
  scope.add(filter.subscribe(apply));
  apply(filter.get());

  if (o.wall) {
    const wall = o.wall;
    const paint = () => paintWall(wall);
    paint();
    scope.listen(window, "resize", paint);
  }

  return { destroy: () => scope.destroy() };
}

/**
 * The far wall: shelves nobody has dusted, drawn at a quarter of the
 * size and scaled up (lab.js `paint`, same seed, same numbers).
 */
export function paintWall(cv: HTMLCanvasElement): void {
  const r = cv.getBoundingClientRect();
  const W = (cv.width = Math.ceil(r.width / 4));
  const H = (cv.height = Math.ceil(r.height / 4));
  const x = cv.getContext("2d");
  if (!W || !H || !x) return;
  let s = 77;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const css = getComputedStyle(document.documentElement);
  const g = (k: string) => css.getPropertyValue(k).trim();
  const bk = ["--wall-1", "--wall-2", "--wall-3", "--wall-4"].map(g);
  const plank = g("--wall-plank");
  const jar = ["--lilac", "--mint", "--cyan"].map(g);
  const pick = (a: string[], i: number) => a[i] ?? a[0] ?? "#000";
  x.fillStyle = g("--deep");
  x.fillRect(0, 0, W, H);
  const bot = H - 7;
  for (let y = bot - 34; y > -34; y -= 34) {
    x.fillStyle = plank;
    x.fillRect(0, y + 30, W, 3);
    let c = 2;
    while (c < W) {
      const k = R();
      if (k < 0.07) {
        const w = 10;
        const h = 14;
        const q = pick(jar, (R() * 3) | 0);
        x.fillStyle = pick(bk, 3);
        x.fillRect(c + 3, y + 30 - h - 3, 4, 2);
        x.fillRect(c, y + 30 - h, w, h);
        x.globalAlpha = 0.28;
        x.fillStyle = q;
        x.fillRect(c + 1, y + 30 - h + 5, w - 2, h - 6);
        x.globalAlpha = 0.6;
        x.fillRect(c + 3, y + 30 - 5 - ((R() * 3) | 0), 1, 1);
        x.fillRect(c + 6, y + 30 - 8, 1, 1);
        x.globalAlpha = 1;
        c += w + 3;
      } else if (k < 0.16) {
        c += (5 + R() * 12) | 0;
      } else {
        const w = (3 + R() * 5) | 0;
        const h = (15 + R() * 12) | 0;
        x.fillStyle = pick(bk, (R() * 4) | 0);
        x.fillRect(c, y + 30 - h, w, h);
        x.fillStyle = plank;
        if (R() < 0.6) x.fillRect(c, y + 30 - h + 3, w, 1);
        if (R() < 0.4) x.fillRect(c, y + 26, w, 1);
        c += w + (R() < 0.2 ? 1 : 0);
      }
    }
  }
  x.fillStyle = plank;
  x.fillRect(0, bot, W, 1);
}
