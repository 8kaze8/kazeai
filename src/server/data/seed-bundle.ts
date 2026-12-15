import { seedBundleSchema, type SeedBundle } from "@/content/seed";

let bundle: Promise<SeedBundle> | undefined;

/**
 * The seed JSON, validated once per process. Imported lazily so a
 * `CONTENT_SOURCE=supabase` deployment never loads it.
 */
export function loadSeedBundle(): Promise<SeedBundle> {
  bundle ??= (async () => {
    const [profile, links, quests, loot, timeline, skills, posts, blocks] =
      await Promise.all([
        import("../../../supabase/seed/profile.json"),
        import("../../../supabase/seed/links.json"),
        import("../../../supabase/seed/quests.json"),
        import("../../../supabase/seed/loot.json"),
        import("../../../supabase/seed/timeline.json"),
        import("../../../supabase/seed/skills.json"),
        import("../../../supabase/seed/posts.json"),
        import("../../../supabase/seed/blocks.json"),
      ]);
    return seedBundleSchema.parse({
      profile: profile.default,
      links: links.default,
      quests: quests.default,
      loot: loot.default,
      timeline: timeline.default,
      skills: skills.default,
      posts: posts.default,
      blocks: blocks.default,
    });
  })();
  return bundle;
}
