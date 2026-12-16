import { describe, expect, it } from "vitest";
import { idSql, upsertSql } from "../../../scripts/seed";

/*
 * The seed must not rewrite rows that did not change: the `touch_row`
 * trigger would stamp them with the seed run's time, and that time would
 * become every page's sitemap lastmod and JSON-LD dateModified.
 */
describe("seed upsert SQL", () => {
  it("updates only when a seeded column differs", () => {
    expect(
      upsertSql("quests", ["key", "status", "sort_order"], ["key"], true),
    ).toBe(
      'insert into public."quests" as cur ("key", "status", "sort_order") ' +
        "values ($1, $2, $3) " +
        'on conflict ("key") do update set "status" = excluded."status", ' +
        '"sort_order" = excluded."sort_order" ' +
        'where (cur."status", cur."sort_order") is distinct from ' +
        '(excluded."status", excluded."sort_order") returning id, key',
    );
  });

  it("does nothing when every column is part of the key", () => {
    expect(upsertSql("locales", ["code"], ["code"])).toBe(
      'insert into public."locales" as cur ("code") values ($1) ' +
        'on conflict ("code") do nothing',
    );
  });

  it("finds the id of a row the upsert left alone", () => {
    expect(idSql("posts", ["key"])).toBe(
      'select id, key from public."posts" where "key" = $1',
    );
  });

  it("refuses identifiers it cannot quote safely", () => {
    expect(() => upsertSql("quests x", ["key"], ["key"])).toThrow();
  });
});
