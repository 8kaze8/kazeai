import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import blocksSeed from "../../../supabase/seed/blocks.json";
import linksSeed from "../../../supabase/seed/links.json";
import lootSeed from "../../../supabase/seed/loot.json";
import postsSeed from "../../../supabase/seed/posts.json";
import profileSeed from "../../../supabase/seed/profile.json";
import questsSeed from "../../../supabase/seed/quests.json";
import skillsSeed from "../../../supabase/seed/skills.json";
import timelineSeed from "../../../supabase/seed/timeline.json";
import { seedBundleSchema } from "@/content/seed";
import { fakeSupabase, type Op, type Responder } from "@/test/fakeSupabase";

/*
 * Every admin server action: authorization first (requireAdmin), zod
 * validation with the content schemas, writes through the admin's own
 * client, and the exact cache tags expired on success.
 */

const h = vi.hoisted(() => ({
  updateTag: vi.fn<(tag: string) => void>(),
  requireAdmin: vi.fn<() => Promise<unknown>>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag: h.updateTag }));
vi.mock("@/server/auth/admin", () => ({ requireAdmin: h.requireAdmin }));

const links = await import("./links");
const quests = await import("./quests");
const loot = await import("./loot");
const timeline = await import("./timeline");
const skills = await import("./skills");
const posts = await import("./posts");
const profile = await import("./profile");
const blocks = await import("./blocks");
const media = await import("./media");

const ID = "00000000-0000-4000-8000-000000000001";

type Action = (input: never) => Promise<unknown>;
const call = (fn: Action, input: unknown) =>
  (fn as (input: unknown) => Promise<unknown>)(input);

/* ── fixtures: the seed, typed by its own schemas ─────────────────────── */

const seed = seedBundleSchema.parse({
  profile: profileSeed,
  links: linksSeed,
  quests: questsSeed,
  loot: lootSeed,
  timeline: timelineSeed,
  skills: skillsSeed,
  posts: postsSeed,
  blocks: blocksSeed,
});

function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`seed fixture missing: ${what}`);
  return v;
}

const forge = need(seed.quests[0], "quest");
const link = need(seed.links[0], "link");
const skill = need(seed.skills[0], "skill");
const entry = need(seed.timeline[0], "timeline entry");
const curio = need(
  seed.loot.find((l) => l.kind === "curio"),
  "curio",
);
const result = need(
  seed.loot.find((l) => l.trigger === "quest"),
  "quest result",
);
const article = need(
  seed.posts.find((p) => p.kind === "article"),
  "article",
);
const forgeEn = need(forge.translations.en, "forge en");
const forgeTr = need(forge.translations.tr, "forge tr");
const articleEn = need(article.translations.en, "article en");
const linkEn = need(link.translations.en, "link en");
const linkTr = need(link.translations.tr, "link tr");
const skillEn = need(skill.translations.en, "skill en");
const skillTr = need(skill.translations.tr, "skill tr");
const entryEn = need(entry.translations.en, "entry en");
const curioEn = need(curio.translations.en, "curio en");
const curioTr = need(curio.translations.tr, "curio tr");
const profileEn = need(seed.profile.translations.en, "profile en");
const profileTr = need(seed.profile.translations.tr, "profile tr");

const omitSort = <T extends { sortOrder: number; translations: unknown }>(
  row: T,
) => {
  const { sortOrder: _s, translations: _t, ...base } = row;
  void _s;
  void _t;
  return base;
};

/* ── harness ──────────────────────────────────────────────────────────── */

let ops: Op[] = [];
function allow(respond?: Responder) {
  const fake = fakeSupabase(respond);
  ops = fake.ops;
  h.requireAdmin.mockResolvedValue({
    supabase: fake.client,
    claims: { app_metadata: { role: "admin" } },
  });
}
const tags = () => h.updateTag.mock.calls.map(([t]) => t);
const writes = () => ops.filter((o) => o.action !== "select");

beforeEach(() => {
  h.updateTag.mockReset();
  h.requireAdmin.mockReset();
  ops = [];
});

/* ── every action, with one valid input ───────────────────────────────── */

const VALID: [string, Action, unknown][] = [
  ["createLink", links.createLink, { base: omitSort(link) }],
  ["updateLink", links.updateLink, { id: ID, base: omitSort(link) }],
  ["deleteLink", links.deleteLink, { id: ID }],
  ["reorderLinks", links.reorderLinks, { ids: [ID] }],
  [
    "saveLinkTranslation",
    links.saveLinkTranslation,
    { id: ID, locale: "tr", translation: linkTr },
  ],
  [
    "deleteLinkTranslation",
    links.deleteLinkTranslation,
    { id: ID, locale: "tr" },
  ],
  ["createQuest", quests.createQuest, { base: omitSort(forge) }],
  ["updateQuest", quests.updateQuest, { id: ID, base: omitSort(forge) }],
  ["deleteQuest", quests.deleteQuest, { id: ID }],
  ["reorderQuests", quests.reorderQuests, { ids: [ID] }],
  [
    "saveQuestTranslation",
    quests.saveQuestTranslation,
    { id: ID, locale: "en", translation: forgeEn },
  ],
  [
    "deleteQuestTranslation",
    quests.deleteQuestTranslation,
    { id: ID, locale: "tr" },
  ],
  ["createLootItem", loot.createLootItem, { base: omitSort(curio) }],
  ["updateLootItem", loot.updateLootItem, { id: ID, base: omitSort(curio) }],
  ["deleteLootItem", loot.deleteLootItem, { id: ID }],
  ["reorderLootItems", loot.reorderLootItems, { ids: [ID] }],
  [
    "saveLootItemTranslation",
    loot.saveLootItemTranslation,
    { id: ID, locale: "en", translation: curioEn },
  ],
  [
    "deleteLootItemTranslation",
    loot.deleteLootItemTranslation,
    { id: ID, locale: "tr" },
  ],
  [
    "createTimelineEntry",
    timeline.createTimelineEntry,
    { base: omitSort(entry) },
  ],
  [
    "updateTimelineEntry",
    timeline.updateTimelineEntry,
    { id: ID, base: omitSort(entry) },
  ],
  ["deleteTimelineEntry", timeline.deleteTimelineEntry, { id: ID }],
  ["reorderTimelineEntries", timeline.reorderTimelineEntries, { ids: [ID] }],
  [
    "saveTimelineEntryTranslation",
    timeline.saveTimelineEntryTranslation,
    { id: ID, locale: "en", translation: entryEn },
  ],
  [
    "deleteTimelineEntryTranslation",
    timeline.deleteTimelineEntryTranslation,
    { id: ID, locale: "tr" },
  ],
  ["createSkill", skills.createSkill, { base: omitSort(skill) }],
  ["updateSkill", skills.updateSkill, { id: ID, base: omitSort(skill) }],
  ["deleteSkill", skills.deleteSkill, { id: ID }],
  ["reorderSkills", skills.reorderSkills, { ids: [ID] }],
  [
    "saveSkillTranslation",
    skills.saveSkillTranslation,
    { id: ID, locale: "tr", translation: skillTr },
  ],
  [
    "deleteSkillTranslation",
    skills.deleteSkillTranslation,
    { id: ID, locale: "tr" },
  ],
  ["createPost", posts.createPost, { base: omitSort(article) }],
  ["updatePost", posts.updatePost, { id: ID, base: omitSort(article) }],
  ["deletePost", posts.deletePost, { id: ID }],
  ["reorderPosts", posts.reorderPosts, { ids: [ID] }],
  [
    "savePostTranslation",
    posts.savePostTranslation,
    { id: ID, locale: "en", translation: articleEn },
  ],
  [
    "deletePostTranslation",
    posts.deletePostTranslation,
    { id: ID, locale: "tr" },
  ],
  ["saveProfileBase", profile.saveProfileBase, { cvPath: "cv.pdf" }],
  [
    "saveProfileTranslation",
    profile.saveProfileTranslation,
    { locale: "tr", translation: profileTr },
  ],
  [
    "saveBlock",
    blocks.saveBlock,
    { key: "notFound", locale: "tr", data: blocksSeed.notFound.tr },
  ],
  ["deleteBlock", blocks.deleteBlock, { key: "notFound", locale: "tr" }],
  [
    "createMediaUpload",
    media.createMediaUpload,
    { fileName: "Cover.PNG", contentType: "image/png", size: 1000 },
  ],
  ["deleteMedia", media.deleteMedia, { path: "cover-abc.png" }],
  [
    "createCvUpload",
    media.createCvUpload,
    { contentType: "application/pdf", size: 1000 },
  ],
];

/** Answers the reads some actions make before writing. */
const reads: Responder = (op) => {
  if (op.action !== "select") return undefined;
  if (op.columns === "demo_key")
    return { data: [{ demo_key: "forge" }], error: null };
  if (op.columns === "kind") {
    const kind = op.target === "posts" ? "article" : "curio";
    return { data: [{ kind }], error: null };
  }
  if (op.target === "site_profile") {
    return { data: [{ cv_path: "cv.pdf" }], error: null };
  }
  if (op.target === "quests" && op.columns === "id") {
    return { data: [{ id: ID }], error: null };
  }
  return undefined;
};

describe("authorization", () => {
  it("covers every exported action", () => {
    const exported = [
      links,
      quests,
      loot,
      timeline,
      skills,
      posts,
      profile,
      blocks,
      media,
    ].flatMap((m) =>
      Object.entries(m)
        .filter(([, v]) => typeof v === "function")
        .map(([k]) => k),
    );
    expect(VALID.map(([name]) => name).sort()).toEqual(exported.sort());
  });

  it.each(VALID)(
    "%s refuses a non-admin before touching anything",
    async (_name, action, input) => {
      h.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT"));
      await expect(call(action, input)).rejects.toThrow("NEXT_REDIRECT");
      expect(h.updateTag).not.toHaveBeenCalled();
      // Garbage input is refused the same way (auth before validation).
      await expect(call(action, { evil: true })).rejects.toThrow(
        "NEXT_REDIRECT",
      );
    },
  );

  it.each(VALID)("%s succeeds for an admin", async (_name, action, input) => {
    allow(reads);
    await expect(call(action, input)).resolves.toMatchObject({ ok: true });
    expect(h.requireAdmin).toHaveBeenCalledTimes(1);
  });
});

describe("validation", () => {
  it.each(VALID)(
    "%s rejects malformed input without a write",
    async (_name, action) => {
      allow(reads);
      for (const bad of [undefined, null, "x", {}, { id: "1; drop" }]) {
        const r = await call(action, bad);
        expect(r).toMatchObject({ ok: false });
      }
      expect(writes()).toEqual([]);
      expect(h.updateTag).not.toHaveBeenCalled();
    },
  );

  const BAD: [string, Action, unknown, string][] = [
    [
      "key format",
      quests.createQuest,
      { base: { ...omitSort(forge), key: "Bad Key" } },
      "base.key",
    ],
    [
      "unknown field (strict)",
      skills.createSkill,
      { base: { ...omitSort(skill), admin: true } },
      "base",
    ],
    [
      "room span bounds",
      quests.updateQuest,
      { id: ID, base: { ...omitSort(forge), roomSpan: 13 } },
      "base.roomSpan",
    ],
    [
      "slug format",
      quests.saveQuestTranslation,
      { id: ID, locale: "en", translation: { ...forgeEn, slug: "Ölçü!" } },
      "translation.slug",
    ],
    [
      "unknown locale",
      skills.saveSkillTranslation,
      { id: ID, locale: "de", translation: skillEn },
      "locale",
    ],
    [
      "untrimmed text",
      links.saveLinkTranslation,
      {
        id: ID,
        locale: "en",
        translation: { ...linkEn, label: " Email" },
      },
      "translation.label",
    ],
    [
      "unsafe url",
      links.updateLink,
      { id: ID, base: { ...omitSort(link), url: "javascript:alert(1)" } },
      "base.url",
    ],
    [
      "quest result without its quest",
      loot.createLootItem,
      { base: { ...omitSort(result), questKey: null } },
      "base.questKey",
    ],
    [
      "article without a date",
      posts.createPost,
      { base: { ...omitSort(article), dated: null } },
      "base.dated",
    ],
    [
      "bad tag",
      posts.savePostTranslation,
      { id: ID, locale: "en", translation: { ...articleEn, tags: ["#ai"] } },
      "translation.tags.0",
    ],
    [
      "block data",
      blocks.saveBlock,
      {
        key: "notFound",
        locale: "en",
        data: { ...blocksSeed.notFound.en, title: "" },
      },
      "data.title",
    ],
    [
      "unknown block",
      blocks.saveBlock,
      { key: "evil", locale: "en", data: {} },
      "key",
    ],
    [
      "media type",
      media.createMediaUpload,
      { fileName: "x.svg", contentType: "image/svg+xml", size: 10 },
      "contentType",
    ],
    [
      "media size",
      media.createMediaUpload,
      { fileName: "x.png", contentType: "image/png", size: 6 * 1024 * 1024 },
      "size",
    ],
    ["path traversal", media.deleteMedia, { path: "../cv.pdf" }, "path"],
    [
      "cv type",
      media.createCvUpload,
      { contentType: "text/html", size: 1 },
      "contentType",
    ],
    ["reorder ids", quests.reorderQuests, { ids: ["not-a-uuid"] }, "ids.0"],
  ];

  it.each(BAD)("rejects %s", async (_what, action, input, field) => {
    allow(reads);
    const r = await call(action, input);
    expect(r).toMatchObject({ ok: false });
    const fieldErrors = (r as { fieldErrors?: Record<string, string> })
      .fieldErrors;
    expect(
      Object.keys(fieldErrors ?? {}).some((k) => k.startsWith(field)),
    ).toBe(true);
    expect(writes()).toEqual([]);
    expect(h.updateTag).not.toHaveBeenCalled();
  });

  it("checks quest demo copy against the quest's stored demo key", async () => {
    allow((op) =>
      op.columns === "demo_key"
        ? { data: [{ demo_key: "mcp" }], error: null }
        : undefined,
    );
    // forge copy on an mcp quest
    const r = await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: forgeEn,
    });
    expect(r).toMatchObject({ ok: false });
    expect(
      Object.keys((r.ok ? {} : r.fieldErrors) ?? {}).every((k) =>
        k.startsWith("translation.demoContent"),
      ),
    ).toBe(true);
    expect(writes()).toEqual([]);
  });

  it("checks a loot translation's `how` against the item's kind", async () => {
    allow((op) =>
      op.columns === "kind"
        ? { data: [{ kind: "curio" }], error: null }
        : undefined,
    );
    const r = await loot.saveLootItemTranslation({
      id: ID,
      locale: "en",
      translation: { ...curioEn, how: null },
    });
    expect(r).toMatchObject({
      ok: false,
      fieldErrors: { "translation.how": expect.any(String) },
    });
    expect(writes()).toEqual([]);
  });

  it("checks post translation fields against the post's kind", async () => {
    allow((op) =>
      op.columns === "kind"
        ? { data: [{ kind: "sample" }], error: null }
        : undefined,
    );
    const r = await posts.savePostTranslation({
      id: ID,
      locale: "en",
      translation: articleEn,
    });
    expect(r).toMatchObject({ ok: false });
    expect(writes()).toEqual([]);
  });

  it("refuses a demo change that existing copy does not fit", async () => {
    allow((op) => {
      if (op.columns === "demo_key")
        return { data: [{ demo_key: "forge" }], error: null };
      if (op.columns === "locale, demo_content")
        return {
          data: [{ locale: "en", demo_content: forgeEn.demoContent }],
          error: null,
        };
      return undefined;
    });
    const r = await quests.updateQuest({
      id: ID,
      base: { ...omitSort(forge), demoKey: "dna" },
    });
    expect(r).toMatchObject({
      ok: false,
      fieldErrors: { "base.demoKey": expect.any(String) },
    });
    expect(writes()).toEqual([]);
  });

  it("refuses a kind change that translations do not fit", async () => {
    allow((op) => {
      if (op.columns === "kind")
        return { data: [{ kind: "article" }], error: null };
      if (op.columns?.startsWith("locale, subtitle"))
        return {
          data: [
            {
              locale: "en",
              subtitle: "s",
              body_md: "b",
              reading_minutes: 3,
            },
          ],
          error: null,
        };
      return undefined;
    });
    const r = await posts.updatePost({
      id: ID,
      base: { ...omitSort(article), kind: "sample" },
    });
    expect(r).toMatchObject({ ok: false });
    expect(writes()).toEqual([]);
  });

  it("never deletes the default language", async () => {
    allow();
    for (const r of [
      await quests.deleteQuestTranslation({ id: ID, locale: "en" }),
      await skills.deleteSkillTranslation({ id: ID, locale: "en" }),
      await blocks.deleteBlock({ key: "notFound", locale: "en" }),
    ]) {
      expect(r).toMatchObject({ ok: false });
    }
    expect(writes()).toEqual([]);
    expect(h.updateTag).not.toHaveBeenCalled();
  });

  it("refuses to delete an image a post uses", async () => {
    allow((op) =>
      op.target === "posts"
        ? { data: [{ key: "a-post" }], error: null }
        : undefined,
    );
    const r = await media.deleteMedia({ path: "cover-abc.png" });
    expect(r).toMatchObject({ ok: false });
    expect(ops.some((o) => o.kind === "storage")).toBe(false);
  });
});

describe("writes", () => {
  it("never writes a key on update (keys are permanent)", async () => {
    allow(reads);
    await links.updateLink({ id: ID, base: omitSort(link) });
    const update = ops.find((o) => o.action === "update");
    expect(update?.payload).not.toHaveProperty("key");
    expect(update?.payload).toMatchObject({
      url: link.url,
      status: "published",
    });
    expect(update?.filters).toEqual([["id", "eq", ID]]);
  });

  it("creates at the end of the order, snake-cased", async () => {
    allow((op) =>
      op.action === "select" && op.columns === "sort_order"
        ? { data: [{ sort_order: 7 }], error: null }
        : undefined,
    );
    await quests.createQuest({ base: omitSort(forge) });
    const insert = ops.find((o) => o.action === "insert");
    expect(insert?.payload).toMatchObject({
      key: "forge",
      room_span: forge.roomSpan,
      demo_key: "forge",
      is_secret: false,
      sort_order: 8,
    });
  });

  it("upserts a translation on (entity, locale)", async () => {
    allow(reads);
    await quests.saveQuestTranslation({
      id: ID,
      locale: "tr",
      translation: forgeTr,
    });
    const upsert = ops.find((o) => o.action === "upsert");
    expect(upsert?.target).toBe("quest_translations");
    expect(upsert?.options).toEqual({ onConflict: "quest_id,locale" });
    expect(upsert?.payload).toMatchObject({
      quest_id: ID,
      locale: "tr",
      headline_metric: forgeTr.headlineMetric,
      demo_content: forgeTr.demoContent,
    });
  });

  it("resolves a loot item's quest key to the quest id", async () => {
    allow(reads);
    await loot.createLootItem({ base: omitSort(result) });
    const insert = ops.find((o) => o.action === "insert");
    expect(insert?.payload).toMatchObject({ quest_id: ID, trigger: "quest" });
    expect(insert?.payload).not.toHaveProperty("quest_key");
  });

  it("reorders through the RPC with the table name", async () => {
    allow();
    const ids = [ID, "00000000-0000-4000-8000-000000000002"];
    await loot.reorderLootItems({ ids });
    expect(ops.find((o) => o.kind === "rpc")).toMatchObject({
      target: "reorder",
      payload: { p_table: "loot_items", p_ids: ids },
    });
  });

  it("mints a sanitized media name and a CV upsert", async () => {
    allow(reads);
    const r = await media.createMediaUpload({
      fileName: "Ölçü Kapak (final).PNG",
      contentType: "image/png",
      size: 10,
    });
    expect(r.ok && r.data.path).toMatch(/^olcu-kapak-final-[a-z0-9]{8}\.png$/);
    const cv = await media.createCvUpload({
      contentType: "application/pdf",
      size: 10,
    });
    expect(cv.ok && cv.data.path).toBe("cv.pdf");
    expect(ops.at(-1)).toMatchObject({
      target: "documents",
      options: { upsert: true },
    });
  });

  it("maps a duplicate slug to the slug field and expires nothing", async () => {
    allow((op) =>
      op.action === "upsert"
        ? {
            data: null,
            error: {
              code: "23505",
              message:
                'duplicate key value violates unique constraint "quest_translations_locale_slug_key"',
            },
          }
        : reads(op),
    );
    const r = await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: forgeEn,
    });
    expect(r).toMatchObject({
      ok: false,
      fieldErrors: { "translation.slug": expect.any(String) },
    });
    expect(h.updateTag).not.toHaveBeenCalled();
  });

  it("treats 0 changed rows (missing or refused by RLS) as a failure", async () => {
    allow((op) =>
      op.action === "update" ? { data: [], error: null } : undefined,
    );
    const r = await skills.updateSkill({ id: ID, base: omitSort(skill) });
    expect(r).toMatchObject({ ok: false });
    expect(h.updateTag).not.toHaveBeenCalled();
  });
});

describe("cache tags", () => {
  const routing =
    (slug: string, published: string | null): Responder =>
    (op) =>
      op.columns === "published_at, slug"
        ? { data: [{ slug, published_at: published }], error: null }
        : reads(op);

  it.each([
    ["createLink", () => links.createLink({ base: omitSort(link) }), ["links"]],
    [
      "updateQuest",
      () => quests.updateQuest({ id: ID, base: omitSort(forge) }),
      ["quests"],
    ],
    ["deleteLootItem", () => loot.deleteLootItem({ id: ID }), ["loot"]],
    ["reorderSkills", () => skills.reorderSkills({ ids: [ID] }), ["skills"]],
    [
      "saveSkillTranslation",
      () =>
        skills.saveSkillTranslation({
          id: ID,
          locale: "tr",
          translation: skillTr,
        }),
      ["skills:tr"],
    ],
    [
      "deleteTimelineEntryTranslation",
      () => timeline.deleteTimelineEntryTranslation({ id: ID, locale: "tr" }),
      ["timeline:tr"],
    ],
    [
      "deleteQuestTranslation (routed)",
      () => quests.deleteQuestTranslation({ id: ID, locale: "tr" }),
      ["quests"],
    ],
    [
      "saveProfileBase",
      () => profile.saveProfileBase({ cvPath: "cv.pdf" }),
      ["profile"],
    ],
    [
      "saveProfileTranslation",
      () =>
        profile.saveProfileTranslation({
          locale: "en",
          translation: profileEn,
        }),
      ["profile:en"],
    ],
    [
      "saveBlock (tr)",
      () =>
        blocks.saveBlock({
          key: "love",
          locale: "tr",
          data: blocksSeed.love.tr,
        }),
      ["blocks:tr:love"],
    ],
    [
      "saveBlock (en, the fallback of every language)",
      () =>
        blocks.saveBlock({
          key: "love",
          locale: "en",
          data: blocksSeed.love.en,
        }),
      ["blocks:en:love", "blocks:tr:love"],
    ],
    [
      "deleteBlock (tr)",
      () => blocks.deleteBlock({ key: "love", locale: "tr" }),
      ["blocks:tr:love"],
    ],
    [
      "createMediaUpload (no content cache)",
      () =>
        media.createMediaUpload({
          fileName: "a.png",
          contentType: "image/png",
          size: 1,
        }),
      [],
    ],
  ] as const)("%s → %j", async (_name, run, expected) => {
    allow(reads);
    await expect(run()).resolves.toMatchObject({ ok: true });
    expect(tags()).toEqual(expected);
  });

  it("a routed translation keeps its locale tag while routing is unchanged", async () => {
    allow(routing(forgeEn.slug, forgeEn.publishedAt));
    await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: forgeEn,
    });
    expect(tags()).toEqual(["quests:en"]);
  });

  it("…and expires the entity when the slug, publication or existence changes", async () => {
    allow(routing("old-slug", forgeEn.publishedAt));
    await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: forgeEn,
    });
    expect(tags()).toEqual(["quests"]);

    h.updateTag.mockReset();
    allow(routing(forgeEn.slug, null));
    await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: forgeEn,
    });
    expect(tags()).toEqual(["quests"]);

    h.updateTag.mockReset();
    allow(reads); // no previous row: a new translation
    await posts.savePostTranslation({
      id: ID,
      locale: "tr",
      translation: articleEn,
    });
    expect(tags()).toEqual(["posts"]);
  });

  it("the same instant in another spelling is not a routing change", async () => {
    allow(routing(forgeEn.slug, "2026-12-15T00:00:00+00:00"));
    await quests.saveQuestTranslation({
      id: ID,
      locale: "en",
      translation: { ...forgeEn, publishedAt: "2026-12-15T00:00:00.000Z" },
    });
    expect(tags()).toEqual(["quests:en"]);
  });

  it("a non-routed translation never needs the entity tag", async () => {
    allow(reads); // new translation, publication changes
    await loot.saveLootItemTranslation({
      id: ID,
      locale: "tr",
      translation: curioTr,
    });
    expect(tags()).toEqual(["loot:tr"]);
  });
});

describe("publication time", () => {
  const NOW = Date.parse("2026-12-20T12:00:00Z");
  const iso = (ms: number) => new Date(NOW + ms).toISOString();
  const upserted = () =>
    (ops.find((o) => o.action === "upsert")?.payload ?? {}) as Record<
      string,
      unknown
    >;

  beforeEach(() => {
    vi.setSystemTime(new Date(NOW));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("stamps 'publish now' with the server clock, even from a fast browser", async () => {
    allow(reads);
    await skills.saveSkillTranslation({
      id: ID,
      locale: "tr",
      translation: { ...skillTr, publishedAt: iso(90_000) }, // 90 s ahead
    });
    expect(upserted().published_at).toBe(iso(0));
  });

  it("keeps drafts, past times and real schedules as they are", async () => {
    for (const publishedAt of [null, iso(-3_600_000), iso(3_600_000)]) {
      allow(reads);
      await skills.saveSkillTranslation({
        id: ID,
        locale: "tr",
        translation: { ...skillTr, publishedAt },
      });
      expect(upserted().published_at).toBe(publishedAt);
    }
  });

  it("refuses a draft or scheduled profile", async () => {
    for (const publishedAt of [null, iso(3_600_000)]) {
      allow(reads);
      const r = await profile.saveProfileTranslation({
        locale: "tr",
        translation: { ...profileTr, publishedAt },
      });
      expect(r).toMatchObject({
        ok: false,
        fieldErrors: { "translation.publishedAt": expect.any(String) },
      });
      expect(writes()).toEqual([]);
      expect(tags()).toEqual([]);
    }
  });

  it("saves a published profile, 'now' by the server clock", async () => {
    allow(reads);
    await expect(
      profile.saveProfileTranslation({
        locale: "tr",
        translation: { ...profileTr, publishedAt: iso(30_000) },
      }),
    ).resolves.toMatchObject({ ok: true });
    expect(upserted()).toMatchObject({
      profile_id: 1,
      locale: "tr",
      published_at: iso(0),
    });
    allow(reads);
    await profile.saveProfileTranslation({
      locale: "en",
      translation: profileEn,
    });
    expect(upserted().published_at).toBe(profileEn.publishedAt);
  });
});
