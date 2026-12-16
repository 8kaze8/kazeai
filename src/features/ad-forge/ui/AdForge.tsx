"use client";
/**
 * The Ad Forge window (ad.js `KOS.views.adforge`, P-AD-01…19): pick a
 * product, a hook and a format; "Forge it" runs a six-step pipeline that
 * draws the ad on the bench, checks it and reads its Creative DNA back.
 * Then: other formats, another take, a PNG, or the moon.
 *
 * Loaded only when the window opens (apps/registry), so none of this, the
 * ad engine or Alba's still renderer weighs on the first page load.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fill } from "@/content/fill";
import { createScope, type Scope } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion, viewport } from "@/engine/signals";
import { useLocale } from "@/i18n/link";
import { formatDecimal } from "@/lib/format";
import { bus } from "@/features/os/model/bus";
import { useShell } from "@/features/os/ui/shell-context";
import { grantTrigger } from "@/features/loot/model/loot";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";
import { useWindowsApi } from "@/features/windows/ui/context";
import {
  adSpec,
  adTags,
  adTexts,
  drawAd,
  EMPTY,
  HOOKS,
  loadAdFont,
  PRODUCTS,
  productArt,
  safeArea,
  CONTRAST_MIN,
  type AdFormat,
  type AdInfo,
  type AdSpec,
  type AdSteps,
  type AdTag,
  type Box,
  type HookKey,
  type ProductKey,
} from "../engine/ad";
import { FORGE_STEPS, forgeTotal } from "../model/forge";

/** The formats the picker and the variants offer (no 16:9 here). */
const PICK_FORMATS = ["4:5", "9:16", "1:1"] as const satisfies AdFormat[];

interface Pick {
  product: ProductKey;
  hook: HookKey;
  fmt: AdFormat;
}

interface Live {
  pick: Pick;
  spec: AdSpec | null;
  info: AdInfo | null;
  /** Pipeline run token: a newer forge (or unmount) cancels older ones. */
  run: number;
  fontReady: boolean;
}

/** The evidence box as CSS percentages of the ad (ad.js `show`). */
function hlStyle(b: Box, info: AdInfo): CSSProperties {
  const k = 100 / info.w;
  const j = 100 / info.h;
  const c = (v: number) => Math.max(0, Math.min(100, v));
  const l = c(b.x * k - 1);
  const t = c(b.y * j - 1);
  return {
    left: `${l}%`,
    top: `${t}%`,
    width: `${Math.min(100 - l, b.w * k + 2)}%`,
    height: `${Math.min(100 - t, b.h * j + 2)}%`,
  };
}

const smooth = (): ScrollBehavior => (reducedMotion.get() ? "auto" : "smooth");

export function AdForge() {
  const { copy: shellCopy, catalog } = useShell();
  const copy = shellCopy.adforge;
  const locale = useLocale();
  const wm = useWindowsApi();

  const [pick, setPick] = useState<Pick>({
    product: "laser",
    hook: "question",
    fmt: "4:5",
  });
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  /** "Forge it" becomes "Forge another" after the first ad. */
  const [forged, setForged] = useState(false);
  /** Bumped on every tag read-back, so the chips pop in again. */
  const [gen, setGen] = useState(0);
  const [log, setLog] = useState(copy.benchEmpty);
  const [label, setLabel] = useState(copy.canvasEmpty);
  const [tags, setTags] = useState<AdTag[]>([]);
  const [tagOn, setTagOn] = useState(-1);
  const [hl, setHl] = useState<CSSProperties | null>(null);
  /** Which format the variants and the main ad show (after forging). */
  const [shown, setShown] = useState<AdFormat>("4:5");

  const cv = useRef<HTMLCanvasElement>(null);
  const road = useRef<MordorHandle>(null);
  const roadBox = useRef<HTMLDivElement>(null);
  const picksRef = useRef<HTMLDivElement>(null);
  const variantsRef = useRef<HTMLDivElement>(null);
  const scope = useRef<Scope | null>(null);
  /** Live values the pipeline reads between frames (ad.js closures). */
  const live = useRef<Live>({
    pick,
    spec: null,
    info: null,
    run: 0,
    fontReady: false,
  });
  /** The latest layout info (read through a function: it changes between
   *  awaits, which control-flow narrowing cannot see). */
  const info = (): AdInfo | null => live.current.info;

  const blank = () => {
    const c = cv.current;
    if (!c) return;
    drawAd(c, adSpec({ seed: 1 }), live.current.pick.fmt, 4, copy, EMPTY);
  };

  /* one scope for every frame and timer; the bench starts empty */
  useEffect(() => {
    const s = createScope();
    scope.current = s;
    const l = live.current;
    void loadAdFont(adTexts(copy)).then(() => {
      if (s.destroyed) return;
      l.fontReady = true;
      // the product cards (44 px pixel art)
      picksRef.current
        ?.querySelectorAll<HTMLCanvasElement>("canvas[data-p]")
        .forEach((c) => {
          const id = c.dataset.p as ProductKey | undefined;
          const x = c.getContext("2d");
          if (id && x) x.drawImage(productArt(id, 44), 0, 0);
        });
      if (!l.spec) blank();
    });
    return () => {
      s.destroy();
      if (scope.current === s) scope.current = null;
      l.run++;
    };
    // mount only: the copy is per page load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Re-render the finished ad in another format (ad.js `fmt`). */
  const showFormat = (f: AdFormat) => {
    const l = live.current;
    const c = cv.current;
    if (!l.spec || !c) return;
    l.pick = { ...l.pick, fmt: f };
    setPick(l.pick);
    l.info = drawAd(c, l.spec, f, 4, copy);
    tagUI(l.spec, l.info, f);
  };

  /** Creative DNA chips and the variants (ad.js `tagUI`). */
  const tagUI = (s: AdSpec, info: AdInfo, f: AdFormat) => {
    setHl(null);
    setTagOn(-1);
    setTags(adTags(s, info, copy, locale));
    setGen((g) => g + 1);
    setShown(f);
  };

  /* the variants draw themselves once their canvases exist */
  useEffect(() => {
    const s = live.current.spec;
    if (!made || !s || !live.current.fontReady) return;
    variantsRef.current
      ?.querySelectorAll<HTMLCanvasElement>("canvas[data-f]")
      .forEach((c) => {
        const f = c.dataset.f as AdFormat | undefined;
        if (f) drawAd(c, s, f, 2, copy);
      });
  }, [made, tags, copy]);

  const choose = <K extends keyof Pick>(k: K, v: Pick[K]) => {
    const l = live.current;
    l.pick = { ...l.pick, [k]: v };
    setPick(l.pick);
    if (k !== "fmt") return;
    if (l.spec && !busy) showFormat(v as AdFormat);
    else if (!l.spec) blank();
  };

  const step = (
    me: number,
    msg: string,
    keys: ReadonlyArray<keyof AdSteps>,
    ms: number,
    st: AdSteps,
    gone: number,
  ) =>
    new Promise<boolean>((resolve) => {
      const s = scope.current;
      const l = live.current;
      if (!s || me !== l.run) return resolve(false);
      setLog(msg);
      const t0 = performance.now();
      const all = forgeTotal();
      const off = onFrame((_dt, now) => {
        if (me !== l.run || s.destroyed) {
          off();
          return resolve(false);
        }
        const p = reducedMotion.get() ? 1 : Math.min(1, (now - t0) / ms);
        road.current?.set((gone + p * ms) / all);
        keys.forEach((k) => (st[k] = p));
        const c = cv.current;
        if (keys.length && c && l.spec)
          l.info = drawAd(c, l.spec, l.pick.fmt, 4, copy, st);
        if (p >= 1) {
          off();
          resolve(true);
        }
      });
      s.add(() => {
        off();
        resolve(false);
      });
    });

  const forge = async () => {
    const l = live.current;
    const me = ++l.run;
    setBusy(true);
    setHl(null);
    setMade(false);
    l.spec = adSpec({ product: l.pick.product, hook: l.pick.hook });
    l.info = null;
    const s = l.spec;
    const st: AdSteps = { ...EMPTY };
    road.current?.reset();
    roadBox.current?.scrollIntoView({
      block: viewport.get().small ? "start" : "nearest",
      behavior: smooth(),
    });
    const lower = (t: string) => t.toLocaleLowerCase(locale);
    const msgs = [
      fill(copy.steps.backdrop, {
        backdrop: lower(copy.backdrops[s.bg]),
        palette: copy.palettes[s.pal] ?? "",
      }),
      fill(copy.steps.product, { product: copy.products[s.product].name }),
      fill(copy.steps.talent, { pose: lower(copy.poses[s.pose]) }),
      copy.steps.copy,
      copy.steps.button,
    ];
    let gone = 0;
    for (const [i, def] of FORGE_STEPS.entries()) {
      if (def.check) {
        const done = info();
        if (!done) return;
        const ok = done.contrast >= CONTRAST_MIN;
        setHl(hlStyle({ x: 6, y: 6, w: done.w - 12, h: done.h - 12 }, done));
        const msg = fill(copy.steps.check, {
          ratio: formatDecimal(done.contrast, locale),
          contrast: ok ? copy.steps.pass : copy.steps.fail,
          safe: safeArea(done) ? copy.steps.pass : copy.steps.fail,
        });
        if (!(await step(me, msg, [], def.ms, st, gone))) return;
      } else if (!(await step(me, msgs[i] ?? "", def.keys, def.ms, st, gone)))
        return;
      gone += def.ms;
    }
    const done = info();
    if (me !== l.run || !done) return;
    road.current?.set(1);
    setBusy(false);
    setMade(true);
    setForged(true);
    tagUI(s, done, l.pick.fmt);
    setLabel(
      fill(copy.canvasDone, {
        product: copy.products[s.product].name,
        headline: done.txt,
      }),
    );
    grantTrigger(bus, "made", catalog);
    bus.emit("made", {});
  };

  const tapTag = (i: number) => {
    const l = live.current;
    const t = tags[i];
    if (!t || !l.info) return;
    const on = tagOn === i;
    setTagOn(on ? -1 : i);
    setHl(on || !t.box ? null : hlStyle(t.box, l.info));
    if (!on && viewport.get().small)
      cv.current?.scrollIntoView({ block: "center", behavior: smooth() });
  };

  const save = () => {
    const l = live.current;
    if (!l.spec) return;
    const c = document.createElement("canvas");
    drawAd(c, l.spec, l.pick.fmt, 8, copy);
    const name = `ad-forge-${l.spec.product}-${l.pick.fmt.replace(":", "x")}.png`;
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  };

  const moon = () => {
    const l = live.current;
    if (!l.spec) return;
    const c = document.createElement("canvas");
    drawAd(c, l.spec, "1:1", 2, copy);
    bus.emit("moon", { image: c });
    wm.closeAll();
  };

  const headline = copy.products[pick.product].copy[pick.hook];

  return (
    <>
      <h2 tabIndex={-1}>{copy.title}</h2>
      <p className="lead">{copy.lead}</p>
      <div className="forge">
        <div>
          <fieldset>
            <legend>{copy.legends.product}</legend>
            <div className="picks" ref={picksRef}>
              {PRODUCTS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={pick.product === k}
                  onClick={() => choose("product", k)}
                >
                  <canvas
                    data-p={k}
                    width={44}
                    height={44}
                    aria-hidden="true"
                  />
                  <span>{copy.products[k].name}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{copy.legends.hook}</legend>
            <div className="opt">
              {HOOKS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={pick.hook === k}
                  onClick={() => choose("hook", k)}
                >
                  {copy.hooks[k]}
                </button>
              ))}
            </div>
            <p className="meta" style={{ marginTop: 8 }}>
              “{headline}”
            </p>
          </fieldset>
          <fieldset>
            <legend>{copy.legends.format}</legend>
            <div className="opt">
              {PICK_FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={pick.fmt === f}
                  onClick={() => choose("fmt", f)}
                >
                  {shellCopy.ui.adFormats[f]}
                </button>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            className="btn main"
            disabled={busy}
            onClick={() => void forge()}
          >
            {forged ? copy.again : copy.forge}
          </button>
        </div>
        <div>
          <div className="forge-md" ref={roadBox}>
            <MordorBar camps={6} pct={false} name={copy.barName} ref={road} />
          </div>
          <p className="steplog" role="status">
            {log}
          </p>
          <div className="bench">
            <div className="sheetx">
              <canvas ref={cv} role="img" aria-label={label} />
              <span className="hl" hidden={!hl} style={hl ?? undefined} />
            </div>
          </div>
        </div>
      </div>
      <div hidden={!made}>
        <h3>{copy.dna.heading}</h3>
        <p className="meta">{copy.dna.lead}</p>
        <div className="tags" style={{ marginTop: 12 }}>
          {tags.map((t, i) => (
            <button
              key={`${gen}-${i}`}
              type="button"
              aria-pressed={tagOn === i}
              style={{ "--i": i } as CSSProperties}
              onClick={() => tapTag(i)}
            >
              <small>{t.k}</small>
              <b>{t.v}</b>
            </button>
          ))}
        </div>
        <h3>{copy.homes}</h3>
        <div className="variants" ref={variantsRef}>
          {PICK_FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={shown === f}
              onClick={() => {
                showFormat(f);
                cv.current?.scrollIntoView({
                  block: "center",
                  behavior: smooth(),
                });
              }}
            >
              <canvas data-f={f} aria-hidden="true" />
              <span>{shellCopy.ui.adFormats[f]}</span>
            </button>
          ))}
        </div>
        <div className="row">
          <button type="button" className="btn main" onClick={moon}>
            {copy.moon}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => void forge()}
          >
            {copy.take}
          </button>
          <button type="button" className="btn" onClick={save}>
            {copy.save}
          </button>
        </div>
      </div>
    </>
  );
}
