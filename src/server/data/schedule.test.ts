import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { SeedBundle } from "@/content/seed";
import { fakeSupabase } from "@/test/fakeSupabase";
import {
  MAX_LIFE,
  contentLife,
  dbNextPublishAt,
  seedNextPublishAt,
} from "./schedule";
import { loadSeedBundle } from "./seed-bundle";
import { createSeedSource } from "./seed-source";

const NOW = Date.parse("2026-12-20T12:00:00Z");
const at = (ms: number) => new Date(NOW + ms).toISOString();

let bundle: SeedBundle;
beforeAll(async () => {
  bundle = await loadSeedBundle();
});

describe("contentLife", () => {
  it("lives forever while nothing is scheduled", () => {
    expect(contentLife(null, NOW)).toEqual(MAX_LIFE);
    expect(MAX_LIFE).toEqual({
      stale: 300,
      revalidate: 30 * 86400,
      expire: 365 * 86400,
    });
  });

  it("goes stale at the scheduled moment", () => {
    expect(contentLife(at(2 * 3600 * 1000), NOW)).toEqual({
      stale: 300,
      revalidate: 7200,
      expire: 7260,
    });
    // Rounded up: never stale before the moment.
    expect(contentLife(at(1500), NOW).revalidate).toBe(2);
  });

  it("keeps prerenderable lives for moments close by (or just passed)", () => {
    for (const ms of [1000, 0, -5000]) {
      const life = contentLife(at(ms), NOW);
      expect(life.revalidate).toBeGreaterThanOrEqual(1);
      expect(life.expire).toBeGreaterThanOrEqual(300);
      expect(life.expire).toBeGreaterThan(life.revalidate);
    }
  });

  it("needs nothing for moments beyond the max window", () => {
    expect(contentLife(at(31 * 86400 * 1000), NOW)).toEqual(MAX_LIFE);
    expect(contentLife("not a date", NOW)).toEqual(MAX_LIFE);
  });
});

describe("next scheduled moment", () => {
  it("seed: the earliest future publishedAt across every entity", () => {
    expect(seedNextPublishAt(bundle, NOW)).toBeNull();
    const b = structuredClone(bundle);
    const skillTr = b.skills[3]?.translations.tr;
    const profileTr = b.profile.translations.tr;
    if (!skillTr || !profileTr) throw new Error("fixture");
    skillTr.publishedAt = "2027-02-01T00:00:00Z";
    profileTr.publishedAt = "2027-01-01T09:00:00+03:00";
    expect(seedNextPublishAt(b, NOW)).toBe("2027-01-01T06:00:00.000Z");
    // Before the seed's own publish date, that date is next.
    expect(seedNextPublishAt(bundle, Date.parse("2026-12-14T00:00:00Z"))).toBe(
      "2026-12-15T00:00:00.000Z",
    );
  });

  it("seed source: none in drafts mode (drafts show scheduled rows)", async () => {
    const early = () => Date.parse("2026-12-14T00:00:00Z");
    expect(await createSeedSource(bundle, { now: early }).nextPublishAt()).toBe(
      "2026-12-15T00:00:00.000Z",
    );
    expect(
      await createSeedSource(bundle, {
        now: early,
        drafts: true,
      }).nextPublishAt(),
    ).toBeNull();
  });

  it("supabase: asks next_publish_at() and normalizes the timestamp", async () => {
    const fake = fakeSupabase((op) =>
      op.kind === "rpc"
        ? { data: "2027-01-01T06:00:00+00:00", error: null }
        : undefined,
    );
    const db = fake.client as unknown as SupabaseClient;
    expect(await dbNextPublishAt(db)).toBe("2027-01-01T06:00:00.000Z");
    expect(fake.ops).toMatchObject([
      { kind: "rpc", target: "next_publish_at" },
    ]);
    expect(await dbNextPublishAt(fakeSupabase().client as never)).toBeNull();
    const broken = fakeSupabase(() => ({
      data: null,
      error: { message: "function missing" },
    }));
    await expect(dbNextPublishAt(broken.client as never)).rejects.toThrow(
      /next_publish_at: function missing/,
    );
  });
});
