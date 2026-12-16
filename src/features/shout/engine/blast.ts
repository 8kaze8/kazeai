/**
 * The shout blows the Roof's sign away (P-DEC-11): the heading flies apart
 * letter by letter, the lead word by word, the buttons whole; after ~2 s
 * everything drifts back into place. What flies is an aria-hidden copy in
 * one overlay inside the floor (it moves with the floor and clips to it);
 * the real heading, text and buttons stay in the DOM untouched, only
 * `visibility: hidden` while the copy is out (a focused button gets its
 * focus back). Measured once at the start, then only transforms on the
 * shared scheduler. A hidden tab, a resize or `destroy()` puts everything
 * back at once. The caller skips it under reduced motion.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { pageVisible, viewport } from "@/engine/signals";
import { blastLength, planBlast, pose } from "../model/blast";

export interface TextBlastOptions {
  /** What to blow away: headings by letter, text by word, buttons whole. */
  targets: readonly HTMLElement[];
  /** The positioned box the copy goes into (the Roof's floor). */
  stage: HTMLElement;
  /** Alba's mouth, page px. */
  origin: { x: number; y: number };
  /** The wave's reach (CSS px) and length (ms), to be hit when it arrives. */
  wave: { reach: number; ms: number };
  rnd?: () => number;
}

export interface TextBlast extends Engine {
  /** Resolves when everything is back (or it was cut short). */
  readonly done: Promise<void>;
  /** Still out (false once everything is back). */
  readonly running: boolean;
}

/** The class that hides the real elements while their copy flies. */
export const BLOWN = "shout-blown";

interface Measured {
  rect: DOMRect;
  /** Text, or the element to copy as a box. */
  text: string | null;
  from: HTMLElement;
  bg: string | null;
}

const isBox = (el: Element) => el.matches("button, a, .btn");

/** Every letter (headings) or word (anything else) and its box. */
function measure(targets: readonly HTMLElement[]): Measured[] {
  const out: Measured[] = [];
  const range = document.createRange();
  for (const el of targets) {
    if (isBox(el)) {
      out.push({
        rect: el.getBoundingClientRect(),
        text: null,
        from: el,
        bg: null,
      });
      continue;
    }
    const letters = el.matches("h1, h2, h3");
    const bg = getComputedStyle(el).backgroundColor;
    const fill = bg && !/^(transparent|rgba\(.*,\s*0\))$/.test(bg) ? bg : null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const s = n.textContent ?? "";
      const from = n.parentElement ?? el;
      const re = letters ? /\S/gu : /\S+/gu;
      for (const m of s.matchAll(re)) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const rect = range.getBoundingClientRect();
        if (rect.width && rect.height)
          out.push({ rect, text: m[0], from, bg: fill });
      }
    }
  }
  range.detach();
  return out;
}

/** The copy of one piece, where the real one is (stage px). */
function piece(
  m: Measured,
  sx: number,
  sy: number,
  style: (el: Element) => CSSStyleDeclaration,
): HTMLElement {
  const { rect } = m;
  let e: HTMLElement;
  if (m.text === null) {
    // a button as a plain box: same classes and text, nothing to press
    e = document.createElement("span");
    e.className = m.from.className;
    e.textContent = m.from.textContent;
    e.style.width = `${rect.width}px`;
    e.style.height = `${rect.height}px`;
    e.style.boxSizing = "border-box";
    e.style.margin = "0";
  } else {
    e = document.createElement("span");
    e.textContent = m.text;
    const c = style(m.from);
    e.style.fontFamily = c.fontFamily;
    e.style.fontSize = c.fontSize;
    e.style.fontWeight = c.fontWeight;
    e.style.fontStyle = c.fontStyle;
    e.style.letterSpacing = c.letterSpacing;
    e.style.textTransform = c.textTransform;
    e.style.color = c.color;
    e.style.lineHeight = `${rect.height}px`;
    e.style.height = `${rect.height}px`;
    if (m.bg) e.style.background = m.bg;
  }
  e.classList.add("shout-piece");
  e.style.left = `${rect.left - sx}px`;
  e.style.top = `${rect.top - sy}px`;
  return e;
}

export function blastText(o: TextBlastOptions): TextBlast {
  const scope = createScope();
  let finish: () => void = () => {};
  const done = new Promise<void>((r) => (finish = r));
  scope.add(() => finish());
  const stop = () => scope.destroy();
  const api: TextBlast = {
    done,
    get running() {
      return !scope.destroyed;
    },
    destroy: stop,
  };

  /* read everything first, then write */
  const s = o.stage.getBoundingClientRect();
  const found = measure(o.targets);
  if (!found.length) {
    stop();
    return api;
  }
  const kicks = planBlast(
    found.map(({ rect: r }) => ({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    })),
    o.origin,
    o.wave,
    o.rnd,
  );
  const length = blastLength(kicks);

  const layer = document.createElement("div");
  layer.className = "shout-blast";
  layer.setAttribute("aria-hidden", "true");
  const styles = new Map<Element, CSSStyleDeclaration>();
  const style = (el: Element) => {
    let c = styles.get(el);
    if (!c) styles.set(el, (c = getComputedStyle(el)));
    return c;
  };
  const pieces = found.map((m) => piece(m, s.left, s.top, style));
  layer.append(...pieces);
  o.stage.append(layer);
  const focused = document.activeElement;
  for (const t of o.targets) t.classList.add(BLOWN);
  scope.add(() => {
    layer.remove();
    for (const t of o.targets) t.classList.remove(BLOWN);
    // hiding a focused button can drop its focus: give it back
    if (
      focused instanceof HTMLElement &&
      focused !== document.activeElement &&
      (document.activeElement === document.body || !document.activeElement) &&
      o.targets.some((t) => t.contains(focused))
    )
      focused.focus({ preventScroll: true });
  });

  /* a hidden tab or a new layout: everything home at once */
  scope.add(pageVisible.subscribe((v) => v || stop()));
  scope.add(viewport.subscribe(stop));

  let t = 0;
  scope.add(
    onFrame((dt) => {
      t += dt * 1000;
      if (t >= length) {
        stop();
        return;
      }
      pieces.forEach((e, i) => {
        const k = kicks[i];
        if (!k) return;
        const p = pose(k, t);
        e.style.transform =
          p.x || p.y || p.r
            ? `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(1)}deg)`
            : "";
      });
    }),
  );

  return api;
}
