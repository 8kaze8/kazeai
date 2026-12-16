import { describe, expect, it } from "vitest";
import {
  AD_ART,
  allCodes,
  clockAt,
  clockMs,
  runOrder,
  statusLine,
  toggle,
  type Language,
} from "./model";

const lang = (code: string): Language => ({
  code,
  name: code,
  headline: code,
  cta: code,
  rtl: code === "ar",
});
const L = [lang("en"), lang("tr"), lang("de"), lang("ar")];

const S = {
  idle: "waiting",
  running: "making {n}",
  review: "{a}/{n}",
  done: "all {n}",
};

const T = {
  heading: "h",
  image: "Image",
  video: "Video",
  imageMinutes: 2,
  videoMinutes: 49,
  value: "~{m} min",
  secondsPerMinute: 0.1,
  scale: "{s} s",
  run: "go",
};

describe("Babel Gate languages", () => {
  it("starts with every language picked", () => {
    expect(allCodes(L)).toEqual(["en", "tr", "de", "ar"]);
  });
  it("toggles a language and keeps content order", () => {
    const off = toggle(L, allCodes(L), "tr");
    expect(off).toEqual(["en", "de", "ar"]);
    expect(toggle(L, off, "tr")).toEqual(["en", "tr", "de", "ar"]);
  });
  it("never drops the source language", () => {
    expect(toggle(L, ["en", "de"], "en")).toEqual(["en", "de"]);
    expect(runOrder(L, [])).toEqual([L[0]]);
  });
  it("runs the picked languages, source first", () => {
    expect(runOrder(L, ["ar", "en", "tr"]).map((l) => l.code)).toEqual([
      "en",
      "tr",
      "ar",
    ]);
  });
});

describe("Babel Gate status", () => {
  it("says what the gate is doing", () => {
    expect(statusLine(S, "idle", 4, 0)).toBe("waiting");
    expect(statusLine(S, "running", 4, 0)).toBe("making 4");
    expect(statusLine(S, "out", 4, 1)).toBe("1/4");
    expect(statusLine(S, "out", 4, 4)).toBe("all 4");
  });
});

describe("Babel Gate clock", () => {
  it("starts empty", () => {
    expect(clockAt(T, 0)).toEqual({
      image: { m: 0, p: 0 },
      video: { m: 0, p: 0 },
    });
  });
  it("stops the image at its median while the video runs on", () => {
    const c = clockAt(T, 10.6);
    expect(c.image).toEqual({ m: 2, p: 2 / 49 });
    expect(c.video.m).toBe(10);
    expect(c.video.p).toBeCloseTo(10.6 / 49);
  });
  it("ends on both medians with a full video bar", () => {
    expect(clockAt(T, 60)).toEqual({
      image: { m: 2, p: 2 / 49 },
      video: { m: 49, p: 1 },
    });
  });
  it("plays one median minute in secondsPerMinute", () => {
    expect(clockMs(T)).toBeCloseTo(4900);
  });
});

describe("Babel Gate art", () => {
  it("is 12 rows of 12 cells", () => {
    expect(AD_ART).toHaveLength(12);
    for (const r of AD_ART) expect(r).toMatch(/^[#+.]{12}$/);
  });
});
