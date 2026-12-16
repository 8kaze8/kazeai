import { describe, expect, it } from "vitest";
import { watchDemoSchema } from "@/content/demo";
import seed from "../../../../../supabase/seed/quests.json";
import { tr } from "../../../../../scripts/prototype/tr";
import { evaluate, fresh } from "./model";

const row = (seed as Array<{ key: string; translations: unknown }>).find(
  (q) => q.key === "watch",
);
const en = (row?.translations as { en: { demoContent: unknown } } | undefined)
  ?.en.demoContent;

describe("Watchtower demo content", () => {
  it("parses in both languages", () => {
    expect(() => watchDemoSchema.parse(en)).not.toThrow();
    expect(() =>
      watchDemoSchema.parse(tr.quests.watch.demoContent),
    ).not.toThrow();
  });

  it("shows the same toy board and rules in both languages", () => {
    const e = watchDemoSchema.parse(en).sentinel;
    const t = watchDemoSchema.parse(tr.quests.watch.demoContent).sentinel;
    const nums = (s: typeof e) => ({
      target: [s.target.cpa, s.target.roas],
      cap: s.cap,
      clock: [s.clock.start, s.clock.every],
      sets: s.sets.map(({ cpa, roas, spend, winner }) => [
        cpa,
        roas,
        spend,
        winner,
      ]),
    });
    expect(nums(t)).toEqual(nums(e));
  });

  it("makes every safeguard show up on the first run", () => {
    const s = watchDemoSchema.parse(en).sentinel;
    const r = evaluate(s.sets, fresh(s.sets.length), s.target, s.cap, 1, {
      shadow: false,
      kill: false,
    });
    for (const v of ["pause", "scale", "notify", "protected", "capped"]) {
      expect(r.verdicts).toContain(v);
    }
  });
});
