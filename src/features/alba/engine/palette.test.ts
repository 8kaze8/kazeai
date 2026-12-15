import { describe, expect, it } from "vitest";
import { hexToRgb, packRgba } from "@/engine/math";
import { COATS, COAT_KEYS, EYE } from "./coats";
import { createPalette, finishPixels, snapIndex } from "./palette";

describe("palette snapping", () => {
  const pal = createPalette(COATS.tabby);
  it("orders coat, eyes, white, near-black (prototype order)", () => {
    expect(pal.rgb).toHaveLength(COAT_KEYS.length + 3 + 2);
    expect(pal.rgb[0]).toEqual(hexToRgb(COATS.tabby.base));
    expect(pal.rgb[COAT_KEYS.length]).toEqual(hexToRgb(EYE.calm));
    expect(pal.rgb.at(-2)).toEqual([255, 255, 255]);
  });
  it("maps every palette colour to itself", () => {
    pal.rgb.forEach((c, i) => {
      const n = snapIndex(pal, c[0], c[1], c[2]);
      // first match wins for duplicates (#05090a is both `line` and the last)
      expect(pal.rgb[n]).toEqual(c);
      if (i === pal.rgb.findIndex((q) => q.join() === c.join()))
        expect(n).toBe(i);
    });
  });
  it("snaps an off-palette colour to the nearest one and caches it", () => {
    const n = snapIndex(pal, 125, 94, 54); // ~ base #7b5c34
    expect(n).toBe(0);
    const k = ((125 >> 3) << 10) | ((94 >> 3) << 5) | (54 >> 3);
    expect(pal.lut[k]).toBe(0);
  });
  it("black coat has its own palette", () => {
    const b = createPalette(COATS.black);
    expect(b.rgb[0]).toEqual(hexToRgb("#1c2329"));
  });
});

describe("outline pass", () => {
  it("inks a 1px outline and a 1px (8-neighbour) rim around the silhouette", () => {
    const pal = createPalette(COATS.tabby);
    const W = 7;
    const H = 7;
    const px = new Uint32Array(W * H);
    const mask = new Uint8Array(W * H);
    const body = packRgba(hexToRgb(COATS.tabby.base));
    px[3 * W + 3] = body; // one opaque pixel in the middle
    const ink = packRgba([1, 1, 1]);
    const rim = packRgba([2, 2, 2]);
    finishPixels(px, mask, W, H, pal, ink, rim, []);
    expect(px[3 * W + 3]).toBe(body);
    for (const [x, y] of [
      [2, 3],
      [4, 3],
      [3, 2],
      [3, 4],
    ])
      expect(px[(y ?? 0) * W + (x ?? 0)]).toBe(ink);
    // diagonal of the body is not ink (4-neighbour outline) but rim (8-neighbour of ink)
    expect(px[2 * W + 2]).toBe(rim);
    expect(px[1 * W + 3]).toBe(rim);
    expect(px[0]).toBe(0);
  });
  it("drops translucent pixels and draws whiskers over non-body pixels only", () => {
    const pal = createPalette(COATS.tabby);
    const W = 10;
    const H = 4;
    const px = new Uint32Array(W * H);
    px[1 * W + 1] = 0x10ffffff; // alpha 16 → dropped
    const mask = new Uint8Array(W * H);
    const rim = packRgba([9, 9, 9]);
    finishPixels(px, mask, W, H, pal, 0, rim, [[1, 2, 8, 2]]);
    expect(px[1 * W + 1]).toBe(0);
    for (let x = 1; x <= 8; x++) expect(px[2 * W + x]).toBe(rim);
  });
});
