import { describe, expect, it } from "vitest";
import {
  chargeFor,
  cooldownLeft,
  pressWall,
  SHOUT_COOLDOWN_MS,
  wallName,
  WORD_COUNT,
} from "./wall";

const copy = {
  read: "Read the wall",
  next: "Read the next word",
  again: "Shout again",
};

describe("the Word Wall (P-DEC-11)", () => {
  it("has three words", () => {
    expect(WORD_COUNT).toBe(3);
  });

  it("lights FUS, then RO, and the third press shouts", () => {
    expect(pressWall(0, null, 0)).toEqual({ kind: "learn", index: 0 });
    expect(pressWall(1, null, 0)).toEqual({ kind: "learn", index: 1 });
    expect(pressWall(2, null, 0)).toEqual({ kind: "shout", first: true });
  });

  it("the first shout ignores any cooldown (it is the first)", () => {
    expect(pressWall(2, 1000, 1001)).toEqual({ kind: "shout", first: true });
  });

  it("shouts again only after the cooldown", () => {
    const at = 5000;
    expect(pressWall(3, null, at)).toEqual({ kind: "shout", first: false });
    expect(pressWall(3, at, at + 1)).toEqual({
      kind: "cooldown",
      leftMs: SHOUT_COOLDOWN_MS - 1,
    });
    expect(pressWall(3, at, at + SHOUT_COOLDOWN_MS - 1).kind).toBe("cooldown");
    expect(pressWall(3, at, at + SHOUT_COOLDOWN_MS)).toEqual({
      kind: "shout",
      first: false,
    });
  });

  it("counts the cooldown down to zero", () => {
    expect(SHOUT_COOLDOWN_MS).toBe(20_000);
    expect(cooldownLeft(null, 123)).toBe(0);
    expect(cooldownLeft(1000, 1000)).toBe(SHOUT_COOLDOWN_MS);
    expect(cooldownLeft(1000, 6000)).toBe(SHOUT_COOLDOWN_MS - 5000);
    expect(cooldownLeft(1000, 1000 + SHOUT_COOLDOWN_MS + 5)).toBe(0);
  });

  it("names the button for what it does next", () => {
    expect(wallName(0, copy)).toBe("Read the wall");
    expect(wallName(1, copy)).toBe("Read the next word");
    expect(wallName(2, copy)).toBe("Read the next word");
    expect(wallName(3, copy)).toBe("Shout again");
  });

  it("riles Alba up a little more per word", () => {
    expect(chargeFor(0)).toBe(0);
    expect(chargeFor(1)).toBeCloseTo(1 / 3);
    expect(chargeFor(2)).toBeCloseTo(2 / 3);
    expect(chargeFor(3)).toBe(1);
    expect(chargeFor(9)).toBe(1);
  });
});
