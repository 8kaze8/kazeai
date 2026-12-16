import { describe, expect, it } from "vitest";
import {
  casperArt,
  casperText,
  hear,
  LISTEN_TURNS,
  pickReply,
  startListening,
  type Listening,
} from "./casper";

/** A fixed sequence of "random" numbers. */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length] ?? 0;
};

describe("casper's drawing (P-DEC-14)", () => {
  it("is plain ASCII, narrow enough for a phone", () => {
    const t = casperText();
    expect(t).toMatch(/^[\x20-\x7e\n]+$/);
    const w = Math.max(...t.split("\n").map((l) => l.length));
    expect(w).toBeLessThanOrEqual(26);
  });

  it("has a blue eye on the left, an amber eye on the right, a pink nose", () => {
    const art = casperArt();
    const coloured = art.flatMap((line, y) => {
      let x = 0;
      return line.flatMap((p) => {
        const at = x;
        x += p.text.length;
        return p.color ? [{ color: p.color, text: p.text, x: at, y }] : [];
      });
    });
    expect(coloured.map((c) => c.color)).toEqual(["blue", "amber", "pink"]);
    const [blue, amber, nose] = coloured;
    expect(blue?.text).toBe("(o)");
    expect(amber?.text).toBe("(o)");
    expect(blue?.y).toBe(amber?.y);
    expect(blue?.x ?? 0).toBeLessThan(amber?.x ?? 0);
    // the nose sits between and below the eyes
    expect(nose?.y ?? 0).toBeGreaterThan(blue?.y ?? 0);
    expect(nose?.x ?? 0).toBeGreaterThan(blue?.x ?? 0);
    expect(nose?.x ?? 0).toBeLessThan(amber?.x ?? 0);
  });

  it("starts with two tall ears", () => {
    const [a, b] = casperText().split("\n");
    expect(a?.match(/\/\\/g)).toHaveLength(2);
    expect(b?.match(/\/ {2}\\/g)).toHaveLength(2);
  });
});

describe("pickReply", () => {
  it("never repeats the last reply", () => {
    for (let last = 0; last < 5; last++)
      for (const r of [0, 0.2, 0.5, 0.79, 0.999])
        expect(pickReply(5, last, () => r)).not.toBe(last);
  });

  it("reaches every other reply", () => {
    const seen = new Set<number>();
    for (let k = 0; k < 40; k++) seen.add(pickReply(5, 2, () => k / 40));
    expect([...seen].sort()).toEqual([0, 1, 3, 4]);
  });

  it("any reply first; one reply only: that one", () => {
    expect(pickReply(5, -1, () => 0.99)).toBe(4);
    expect(pickReply(5, -1, () => 0)).toBe(0);
    expect(pickReply(1, 0, () => 0.5)).toBe(0);
  });
});

describe("listening (P-DEC-14)", () => {
  it("answers each typed line, never the same reply twice in a row", () => {
    const rnd = seq(0, 0, 0, 0, 0, 0);
    let s: Listening | null = startListening();
    const replies: number[] = [];
    while (s) {
      const r = hear(s, "you were a good listener", 4, rnd);
      if (r.kind !== "reply") throw new Error(r.kind);
      replies.push(r.reply);
      s = r.next;
    }
    expect(replies).toHaveLength(LISTEN_TURNS);
    replies.slice(1).forEach((r, i) => expect(r).not.toBe(replies[i]));
  });

  it("the last of the turns ends it", () => {
    const one = { left: 1, last: 0 };
    expect(hear(one, "hi", 4, () => 0.5)).toMatchObject({
      kind: "reply",
      next: null,
    });
    expect(hear(startListening(), "hi", 4, () => 0.5)).toMatchObject({
      kind: "reply",
      next: { left: LISTEN_TURNS - 1 },
    });
  });

  it("an empty line or exit lets him rest", () => {
    const s = startListening();
    for (const l of ["", "   ", "exit", " EXIT "])
      expect(hear(s, l, 4), JSON.stringify(l)).toEqual({ kind: "end" });
    expect(hear(s, "exit now", 4).kind).toBe("reply");
  });

  it("a /command runs as usual and does not use a turn", () => {
    const s = startListening();
    for (const l of ["/help", " /loot", "/exit", "/"])
      expect(hear(s, l, 4)).toEqual({ kind: "command" });
    // words that happen to be commands are still words for him
    for (const l of ["help", "loot", "casper"])
      expect(hear(s, l, 4).kind).toBe("reply");
  });
});
