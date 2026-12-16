import { describe, expect, it } from "vitest";
import { COATS } from "@/features/alba/engine/coats";
import { logoFromPixels } from "./asciiAlba";
import { albasay, figlet, wrapText } from "./text";

describe("figlet (P-TERM-34)", () => {
  it("draws double-size blocks with a box-drawing shadow when wide", () => {
    const out = figlet("hi", 80).split("\n");
    expect(out).toHaveLength(6);
    expect(out.join("")).toMatch(/█/);
    expect(out.join("")).toMatch(/[═║╗╝╚╔]/);
  });
  it("uses compact half blocks under 62 columns", () => {
    const out = figlet("hi", 40).split("\n");
    expect(out).toHaveLength(3);
    expect(out.join("")).toMatch(/[▀▄█]/);
    expect(out.join("")).not.toMatch(/[═║]/);
  });
  it("folds Turkish letters and accents, drops what it cannot draw", () => {
    expect(figlet("ışık", 40)).toBe(figlet("isik", 40));
    expect(figlet("é", 40)).toBe(figlet("e", 40));
    expect(figlet("€€", 40)).toBe("");
  });
  it("wraps on words to fit the columns", () => {
    const lines = figlet("access granted", 40).split("\n");
    expect(lines.length).toBe(6);
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(40);
  });
});

describe("albasay (P-TERM-26)", () => {
  it("wraps text between 12 and 46 columns", () => {
    expect(wrapText("a b c", 3)).toEqual(["a b", "c"]);
    expect(wrapText("abcdefgh", 3)).toEqual(["abc", "def", "gh"]);
    const long = albasay("x ".repeat(80), 200).split("\n");
    expect(long[0]).toBe(` ${"_".repeat(47)}`);
  });
  it("draws a one-line bubble with angle brackets and the cat", () => {
    const out = albasay("Hi", 80).split("\n");
    expect(out[0]).toBe(" ____");
    expect(out[1]).toBe("< Hi >");
    expect(out[2]).toBe(" ----");
    expect(out.join("\n")).toContain("(  o.o  )");
  });
  it("swaps the face and keeps raw lines (figlet | albasay)", () => {
    expect(albasay("Hi", 80, "-.-")).toContain("(  -.-  )");
    const big = figlet("hi", 40);
    const said = albasay(big, 80, "o.o", true);
    for (const l of big.split("\n")) expect(said).toContain(l);
  });
});

describe("neofetch logo (P-TERM-25)", () => {
  it("reads her pixels back as glyphs and colour classes", () => {
    const c = COATS.tabby;
    const px = (hex: string) => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
      255,
    ];
    // 4×2 pixels: base, white, nose, transparent / white ×4
    const d = [
      ...px(c.base),
      ...px(c.white),
      ...px(c.nose),
      0,
      0,
      0,
      0,
      ...px(c.white),
      ...px(c.white),
      ...px(c.white),
      ...px(c.white),
    ];
    const rows = logoFromPixels(d, 4, 2, 2, "tabby");
    expect(rows).toEqual([
      [
        ["@", "ink"],
        ["o", "rose"],
      ],
    ]);
  });
});
