import { describe, expect, it } from "vitest";
import blocks from "../../../../supabase/seed/blocks.json";
import { adforgeCopySchema } from "@/content/blocks/adforge";
import { FORGE_STEPS, forgeTotal } from "../model/forge";
import fixtures from "./ad.fixtures.json";
import {
  adPlan,
  adSpec,
  adTags,
  adZone,
  boxesHit,
  catBoxIn,
  contrast,
  CONTRAST_MIN,
  fitHeadline,
  FORMATS,
  HEAD_MIN_FS,
  layoutAd,
  PALETTES,
  safeArea,
  wrapText,
  type AdFormat,
  type AdInfo,
  type AdSpec,
} from "./ad";

/* ── the prototype's own code (ad.js), as the reference ── */
const rngRef = (s: number) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const P = ["laser", "yarn", "bowl", "box"];
const HOOKS = ["question", "secret", "proof", "offer"];
const LAY = ["loud", "still", "star"];
const BG = ["rays", "checks", "moon", "stripes", "dots"];
const POSES = ["sit", "stand", "loaf", "stalk", "angry", "air"];
const specRef = (seed: number) => {
  const r = rngRef(seed);
  const pk = (a: string[]) => a[(r() * a.length) | 0];
  return {
    seed,
    product: pk(P),
    hook: pk(HOOKS),
    pal: (r() * 6) | 0,
    layout: pk(LAY),
    bg: pk(BG),
    pose: pk(POSES),
  };
};
const F: Record<string, [number, number]> = {
  "9:16": [135, 240],
  "4:5": [135, 169],
  "1:1": [135, 135],
  "16:9": [240, 135],
};
// prettier-ignore
const planRef = (s: { layout: string }, fmt: string) => {const[w,h]=F[fmt] as [number,number],m=10,wide=w>h,sq=w===h;let L;
 if(wide)L={head:{x:m,y:14,w:108,h:74},prod:{cx:148,cy:46,s:s.layout==='still'?62:46},cat:{cx:188,by:h-9,k:s.layout==='star'?.95:.8},cta:{x:m,y:h-30,w:64,h:18}};
 else{const t=sq?.36:h<200?.4:.36,H=h*t;
  if(s.layout==='still')L={prod:{cx:w*.5,cy:h*(sq?.27:.25),s:sq?60:h<200?76:96},head:{x:m,y:h*(sq?.5:.49),w:sq?70:w-m*2,h:sq?40:h*.2},cat:{cx:w*.71,by:h-8,k:sq?.6:h<200?.62:.85},cta:{x:m,y:h-27,w:50,h:17}};
  else if(s.layout==='star')L={head:{x:m,y:m+2,w:w-m*2,h:h*(sq?.3:.25)},cat:{cx:w*.62,by:h-8,k:sq?.86:h<200?1.05:1.3},prod:{cx:w*.2,cy:h*(sq?.6:.56),s:sq?30:40},cta:{x:m,y:h-27,w:50,h:17}};
  else L={head:{x:m,y:m+4,w:w-m*2,h:H},prod:{cx:w*.24,cy:h*(sq?.63:.62),s:sq?38:h<200?50:60},cat:{cx:w*.69,by:h-8,k:sq?.66:h<200?.76:1},cta:{x:m,y:h-27,w:50,h:17}}}
 return{w,h,...L}};

const copyOf = (l: "en" | "tr") =>
  adforgeCopySchema.parse(
    (blocks as Record<string, Record<string, unknown>>)["adforge.copy"]?.[l],
  );
const vocab = copyOf("en");

describe("ad spec (ad.js spec)", () => {
  it("matches the prototype for the same seed", () => {
    for (let seed = 0; seed < 400; seed += 7)
      expect(adSpec({ seed })).toEqual(specRef(seed));
  });
  it("overrides keep every other pick of the seed", () => {
    const a = adSpec({ seed: 21 });
    const b = adSpec({ seed: 21, pal: 4, product: "box" });
    expect(b).toEqual({ ...a, pal: 4, product: "box" });
  });
  it("draws a seed from rnd when none is given", () => {
    expect(adSpec({}, () => 0.5).seed).toBe(5e8);
  });
});

describe("ad plan (ad.js plan)", () => {
  it("matches the prototype in every format but 9:16, in every layout", () => {
    for (const fmt of ["4:5", "1:1", "16:9"] as AdFormat[])
      for (const layout of LAY) {
        const s = { ...adSpec({ seed: 1 }), layout } as AdSpec;
        expect(adPlan(s, fmt)).toEqual(planRef(s, fmt));
      }
  });
  it("9:16 keeps headline and CTA out of the platform UI (C-09)", () => {
    const z = adZone(135, 240);
    expect(z).toEqual({ x: 6, y: 34, w: 112, h: 158 });
    for (const layout of LAY) {
      const s = { ...adSpec({ seed: 1 }), layout } as AdSpec;
      const p = adPlan(s, "9:16");
      const ref = planRef(s, "9:16");
      expect(p.head.y).toBeGreaterThanOrEqual(z.y);
      expect(p.head.x + p.head.w).toBeLessThanOrEqual(z.x + z.w);
      // the headline keeps its bottom edge, the CTA ends on the 80 % line
      expect(p.head.y + p.head.h).toBeCloseTo(ref.head.y + ref.head.h, 5);
      expect(p.cta.y + p.cta.h).toBe(z.y + z.h - 2);
      expect({ ...p, head: ref.head, cta: ref.cta }).toEqual(ref);
    }
  });
});

describe("checks (P-AD-10)", () => {
  it("contrast is the WCAG ratio", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
  it("every palette's ink passes on its background", () => {
    for (const p of PALETTES)
      expect(contrast(p.ink, p.bg)).toBeGreaterThanOrEqual(CONTRAST_MIN);
  });
  const base = {
    w: 135,
    h: 169,
    head: { x: 10, y: 14, w: 100, h: 40 },
    cta: { x: 10, y: 142, w: 50, h: 17 },
    brand: { x: 9, y: 129, w: 40, h: 11 },
    cat: { x: 80, y: 90, w: 50, h: 71 },
  };
  it("the safe area wants 6 px of margin for headline and CTA", () => {
    expect(safeArea(base)).toBe(true);
    expect(safeArea({ ...base, head: { ...base.head, w: 125 } })).toBe(false);
    expect(safeArea({ ...base, cta: { ...base.cta, y: 150 } })).toBe(false);
  });
  it("fails when anything covers the headline (C-08)", () => {
    const low = { ...base.head, y: 100, h: 32 };
    expect(safeArea({ ...base, head: low })).toBe(false); // the brand line
    expect(safeArea({ ...base, head: { ...base.head, w: 75 } })).toBe(true);
    expect(
      safeArea({ ...base, head: { ...base.head, h: 80 }, cat: base.cat }),
    ).toBe(false); // the cat
    expect(safeArea({ ...base, cat: null })).toBe(true);
  });
  it("on 9:16 the platform UI zones fail (C-09)", () => {
    const ok = {
      ...base,
      h: 240,
      head: { x: 10, y: 40, w: 100, h: 40 },
      cta: { x: 10, y: 173, w: 50, h: 17 },
      brand: { ...base.brand, y: 160 },
    };
    expect(safeArea(ok)).toBe(true);
    // the CTA under the captions, the headline under the status bar
    expect(safeArea({ ...ok, cta: { ...ok.cta, y: 213 } })).toBe(false);
    expect(safeArea({ ...ok, head: { ...ok.head, y: 20 } })).toBe(false);
    // the right 12 % (the like / share buttons)
    expect(safeArea({ ...ok, head: { ...ok.head, w: 115 } })).toBe(false);
  });
  it("boxes that only touch do not overlap", () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    expect(boxesHit(a, { x: 10, y: 0, w: 5, h: 5 })).toBe(false);
    expect(boxesHit(a, { x: 9, y: 9, w: 5, h: 5 })).toBe(true);
  });
});

describe("headline wrap", () => {
  const m = (s: string) => s.length * 8;
  it("breaks on words to fit the width", () => {
    expect(wrapText(m, "Bored at 3 a.m.?", 64)).toEqual([
      "Bored at",
      "3 a.m.?",
    ]);
  });
  it("keeps a too-long single word on its own line", () => {
    expect(wrapText(m, "Supercalifragilistic", 40)).toEqual([
      "Supercalifragilistic",
    ]);
  });
});

/* Real metrics, measured once in Chromium (see ad.fixtures.json). */
const W = fixtures.widths as Record<string, number>;
const CATS: Record<string, number[]> = fixtures.cats;
const measure = (t: string, fs: number) =>
  [...t].reduce((a, ch) => a + (W[ch] ?? 0.6), 0) * fs;
const catBox = (s: AdSpec, p: ReturnType<typeof adPlan>) => {
  const d = CATS[`${s.pose}@${p.cat.k.toFixed(2)}`];
  if (!d) throw new Error(`no cat size for ${s.pose}@${p.cat.k}`);
  return catBoxIn(s, p, { w: d[0] ?? 0, h: d[1] ?? 0 });
};

describe("headline layout (C-08)", () => {
  it("shrinks, then wraps beside an obstacle, then gives up honestly", () => {
    const head = { x: 10, y: 60, w: 115, h: 40 };
    const zone = { x: 6, y: 6, w: 123, h: 157 };
    const free = fitHeadline({
      txt: "Bored at 3 a.m.?",
      head,
      zone,
      avoid: [],
      measure,
    });
    const cat = { x: 70, y: 70, w: 60, h: 60 };
    const beside = fitHeadline({
      txt: "Bored at 3 a.m.?",
      head,
      zone,
      avoid: [cat],
      measure,
    });
    expect(free.ok && beside.ok).toBe(true);
    expect(boxesHit(beside.box, cat)).toBe(false);
    expect(beside.box.x + beside.box.w).toBeLessThanOrEqual(68);
    const wall = { x: 0, y: 0, w: 135, h: 169 };
    const none = fitHeadline({
      txt: "Bored",
      head,
      zone,
      avoid: [wall],
      measure,
    });
    expect(none.ok).toBe(false);
    expect(none.fs).toBe(HEAD_MIN_FS);
  });

  it("no headline ever overlaps the brand line, the CTA or the cat", () => {
    let repicked = 0;
    let n = 0;
    for (const l of ["en", "tr"] as const) {
      const v = copyOf(l);
      for (let seed = 0; seed < 600; seed++)
        for (const fmt of Object.keys(FORMATS) as AdFormat[]) {
          const s = adSpec({ seed });
          const L = layoutAd(s, fmt, v, measure, catBox);
          n++;
          if (L.s.layout !== s.layout) repicked++;
          const where = `${l} seed ${seed} ${fmt}`;
          expect(L.fit.ok, where).toBe(true);
          expect(L.fit.fs, where).toBeGreaterThanOrEqual(HEAD_MIN_FS);
          for (const b of [L.brand, L.cta, L.cat])
            expect(boxesHit(L.fit.box, b), where).toBe(false);
          const info = {
            w: L.p.w,
            h: L.p.h,
            head: L.fit.box,
            cta: L.cta,
            brand: L.brand,
            cat: L.cat,
          };
          expect(safeArea(info), where).toBe(true);
        }
    }
    // the spec's own layout almost always works; a re-pick is the exception
    expect(repicked / n).toBeLessThan(0.05);
  });
});

describe("Creative DNA read-back (P-AD-13)", () => {
  const info: AdInfo = {
    w: 135,
    h: 169,
    layout: "star",
    txt: "Bored at 3 a.m.?",
    head: { x: 10, y: 14, w: 90, h: 40 },
    prod: { x: 2, y: 80, w: 50, h: 50 },
    cat: { x: 70, y: 90, w: 60, h: 70 },
    cta: { x: 10, y: 142, w: 70, h: 17 },
    brand: { x: 9, y: 129, w: 40, h: 11 },
    contrast: 12.345,
  };
  it("gives ten tags with the vocabulary's words", () => {
    const s: AdSpec = { ...adSpec({ seed: 3 }), layout: "star", pose: "air" };
    const t = adTags(s, info, vocab);
    expect(t.map((x) => x.k)).toEqual([
      "Hook",
      "Words",
      "Layout",
      "Product",
      "Talent",
      "Pose",
      "Palette",
      "Backdrop",
      "Contrast",
      "Button",
    ]);
    expect(t[1]?.v).toBe("4 in the headline");
    expect(t[2]).toEqual({ k: "Layout", v: "Talent first", box: info.cat });
    expect(t[5]?.v).toBe("Mid-leap");
    expect(t[6]?.box).toEqual({ x: 0, y: 0, w: 135, h: 169 });
    expect(t[8]?.v).toBe("12.3 : 1");
    expect(t[9]?.box).toBe(info.cta);
  });
  it("reads the layout that was drawn, and the ratio in the page's language", () => {
    const s: AdSpec = { ...adSpec({ seed: 3 }), layout: "loud" };
    const t = adTags(s, info, copyOf("tr"), "tr");
    expect(t[2]?.box).toBe(info.cat); // star, as drawn, not loud
    expect(t[8]?.v).toBe("12,3 : 1");
  });
});

describe("forge pipeline (P-AD-09/12)", () => {
  it("takes 3510 ms in six steps, the last one the check", () => {
    expect(forgeTotal()).toBe(3510);
    expect(FORGE_STEPS.map((s) => s.ms)).toEqual([
      650, 480, 520, 700, 360, 800,
    ]);
    expect(FORGE_STEPS[5]?.check).toBe(true);
  });
});
