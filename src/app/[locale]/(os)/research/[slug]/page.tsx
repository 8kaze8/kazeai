import type { Metadata } from "next";
import { fill } from "@/content/common";
import { Link } from "@/i18n/link";
import { pathsFromAlternates } from "@/lib/seo/pageMeta";
import { getAlternates, getBlock, getPost, getPosts } from "@/server/data";
import { PostJsonLd } from "@/server/seo/PageJsonLd";
import { NotFoundWindow } from "@/features/windows/ui/NotFoundWindow";
import { Pane } from "@/features/windows/ui/Pane";
import { postDate } from "@/features/research/ui/LabFloor";
import { pageLocale } from "../../locale";
import { routeMeta } from "../../meta";
import { postViewId } from "../../shell-data";

/**
 * An unknown slug must render completely before the response starts (that
 * is what makes its 404 real), so navigating to one is allowed to block.
 * Known slugs are prerendered and stay instant.
 */
export const instant = false;

/** All published posts in this language; see quests/[slug] for 404s. */
export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const posts = await getPosts(params.locale === "tr" ? "tr" : "en");
  return posts.map((p) => ({ slug: p.slug }));
}

async function load(params: PageProps<"/[locale]/research/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  return { locale, post: await getPost(locale, slug) };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/research/[slug]">): Promise<Metadata> {
  const { locale, post } = await load(params);
  if (!post) return { title: "404", robots: { index: false } };
  const [alternates, lab] = await Promise.all([
    getAlternates("post", post.key),
    getBlock(locale, "lab.copy"),
  ]);
  return routeMeta(locale, {
    paths: pathsFromAlternates("/research", alternates),
    title: post.seoTitle ?? post.title,
    description:
      post.seoDescription ??
      post.subtitle ??
      (post.kind === "sample" ? lab.sample.lead : null),
    type: "article",
  });
}

/** The drawing of loose pages tied with string (lab.js sample view). */
function LoosePages() {
  return (
    <svg viewBox="0 0 96 64" shapeRendering="crispEdges" aria-hidden="true">
      <path className="p3" d="M10 18h76v42H10z" />
      <path className="p2" d="M6 12h78v42H6z" />
      <path className="p1" d="M12 6h74v42H12z" />
      <path
        className="st"
        d="M46 2h4v62h-4zM2 26h92v4H2zM40 20h6v4h-6zM50 20h6v4h-6zM38 22h4v6h-4zM54 22h4v6h-4z"
      />
      <path
        className="pw"
        d="M66 38h8v5h-8zM64 35h3v3h-3zM68 33h4v3h-4zM73 35h3v3h-3z"
      />
    </svg>
  );
}

/**
 * A post window. P4 renders the sample-draft view in full (P-POST-19) and
 * a minimal header for articles.
 *
 * TODO(P7): the reading view for articles (markdown body, TOC, Mordor
 * reading road, Scholar block, share, prev/next, runnable commands) and
 * clickable tags that filter the Lab.
 */
export default async function PostPage({
  params,
}: PageProps<"/[locale]/research/[slug]">) {
  const { locale, post } = await load(params);
  if (!post) return <NotFoundWindow locale={locale} />;
  const [lab, posts] = await Promise.all([
    getBlock(locale, "lab.copy"),
    getPosts(locale),
  ]);
  const tags = (
    <div className="rl-tags">
      {post.tags.map((t) => (
        <span key={t}>{t}</span>
      ))}
    </div>
  );
  if (post.kind === "sample") {
    const finished = posts.find((p) => p.kind === "article");
    return (
      <Pane id={postViewId(post)}>
        <PostJsonLd locale={locale} post={post} />
        <div className="unbound">
          <LoosePages />
          <p className="r-meta">
            <span>{lab.draft}</span>
            <span>{post.category}</span>
          </p>
          <h1 tabIndex={-1}>{post.title}</h1>
          <p className="lead">{lab.sample.lead}</p>
          <p>{lab.sample.body}</p>
          {tags}
          <div className="row">
            {finished ? (
              <Link className="btn main" href={`/research/${finished.slug}`}>
                {lab.sample.readFinished}
              </Link>
            ) : null}
            <Link className="btn" href="/research">
              {lab.sample.back}
            </Link>
          </div>
        </div>
      </Pane>
    );
  }
  return (
    <Pane id={postViewId(post)}>
      <PostJsonLd locale={locale} post={post} />
      <article className="read">
        <header>
          <h1 tabIndex={-1} className="r-title">
            {post.title}
          </h1>
          {post.subtitle ? <p className="r-sub">{post.subtitle}</p> : null}
          <p className="r-meta">
            {post.dated ? (
              <time dateTime={post.dated}>{postDate(post.dated, locale)}</time>
            ) : null}
            {post.readingMinutes ? (
              <span>{fill(lab.readTime, { n: post.readingMinutes })}</span>
            ) : null}
            <span>{post.category}</span>
          </p>
          {tags}
        </header>
      </article>
    </Pane>
  );
}
