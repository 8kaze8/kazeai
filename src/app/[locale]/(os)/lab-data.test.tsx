import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Post } from "@/content/post";

vi.mock("server-only", () => ({}));
vi.mock("@/i18n/link", () => ({
  Link: ({ href, ...rest }: { href: string; className?: string }) => (
    <a href={`/tr${href}`} {...rest} />
  ),
}));
vi.mock("@/features/os/ui/Floors", () => ({
  RouteHeading: ({ children }: { children: unknown }) => (
    <h1>{String(children)}</h1>
  ),
}));
vi.mock("@/features/research/ui/LabLive", () => ({
  LabLive: ({ all }: { all: string }) => <p className="found">{all}</p>,
}));

const post = (p: Partial<Post>): Post =>
  ({
    locale: "en",
    key: "k",
    kind: "article",
    sortOrder: 0,
    dated: "2026-12-15",
    coverPath: null,
    slug: "k",
    title: "T",
    subtitle: "S",
    category: "Creative Technology",
    tags: ["#AI"],
    bodyMd: "x",
    readingMinutes: 7,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-12-15T00:00:00.000Z",
    ...p,
  }) as Post;

const english = post({ key: "a", slug: "english-only", title: "In English" });
const sample = post({
  locale: "tr",
  key: "s",
  kind: "sample",
  dated: null,
  slug: "taslak",
  title: "Taslak",
  category: "Ev Laboratuvarı",
  subtitle: null,
  bodyMd: null,
  readingMinutes: null,
});

vi.mock("@/server/data", () => ({
  getPosts: async () => [sample],
  getPostsMissingIn: async () => [
    { key: "a", alternates: [{ locale: "en", slug: "english-only" }] },
  ],
  getPost: async (locale: string, slug: string) =>
    locale === "en" && slug === "english-only" ? english : null,
  getBlock: async () =>
    (await import("../../../../supabase/seed/blocks.json")).default["lab.copy"]
      .tr,
}));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  const messages = (await import("@messages/tr.json")).default;
  return {
    getTranslations: async ({ namespace }: { namespace: "research" }) =>
      createTranslator({ locale: "tr", messages, namespace }),
  };
});

describe("the Lab in a language a post is missing in", () => {
  it("lists the post in its own language with a badge, finished first", async () => {
    const { loadLab } = await import("./lab-data");
    const lab = await loadLab("tr");
    expect(lab.pile.map((e) => [e.post.key, e.only])).toEqual([
      ["a", "en"],
      ["s", null],
    ]);
    expect(lab.found).toBe("Tezgâhta 2 tane var, biri bitmiş.");

    const { LabFloor } = await import("@/features/research/ui/LabFloor");
    const html = renderToStaticMarkup(<LabFloor {...lab} locale="tr" />);
    // a full page load into the other language, labelled as such
    expect(html).toContain(
      '<a class="bound" href="/en/research/english-only" hrefLang="en" lang="en">',
    );
    expect(html).toContain(
      '<i class="only" title="Yalnızca İngilizce"><span aria-hidden="true">EN</span><span class="sr">Yalnızca İngilizce</span></i>',
    );
    expect(html).toContain('<a href="/tr/research/taslak" class="loose">');
    expect(html).toContain('data-cat="Creative Technology"');
    expect(html).toContain("<b>2</b>");
  });
});
