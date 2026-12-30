import type { Metadata } from "next";
import { getMessages, getTranslations } from "next-intl/server";
import { fill } from "@/content/common";
import type { Post } from "@/content/post";
import { Link } from "@/i18n/link";
import { pathsFromAlternates } from "@/lib/seo/pageMeta";
import { personName } from "@/lib/seo/jsonld";
import { getAlternates, getBlock, getPost, getProfile } from "@/server/data";
import { proseLabels, renderPostBody } from "@/server/markdown";
import { PostJsonLd } from "@/server/seo/PageJsonLd";
import { NotFoundWindow } from "@/features/windows/ui/NotFoundWindow";
import { Pane } from "@/features/windows/ui/Pane";
import { around } from "@/features/research/model/pile";
import { LabTagLink } from "@/features/research/ui/LabTagLink";
import { postDate } from "@/features/research/ui/LabFloor";
import { toyOf } from "@/features/research/toys/registry";
import { Reader, type ToyCopy } from "@/features/research/ui/Reader";
import { loadPile } from "../../lab-data";
import { pageLocale } from "../../locale";
import { routeMeta } from "../../meta";
import { postHref, postViewId } from "../../shell-data";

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
  const pile = await loadPile(params.locale === "tr" ? "tr" : "en");
  return pile.flatMap((e) => (e.only ? [] : [{ slug: e.post.slug }]));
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
  const meta = await routeMeta(locale, {
    paths: pathsFromAlternates("/research", alternates),
    title: post.seoTitle ?? post.title,
    description:
      post.seoDescription ??
      post.subtitle ??
      (post.kind === "sample" ? lab.sample.lead : null),
    type: "article",
    markdownTwin: post.kind === "article",
  });
  // A sample ("Coming soon") is a joke on the site, not a search result.
  return post.kind === "sample"
    ? { ...meta, robots: { index: false, follow: true } }
    : meta;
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

function Tags({ post }: { post: Post }) {
  return (
    <div className="rl-tags">
      {post.tags.map((t) => (
        <LabTagLink key={t} tag={t} />
      ))}
    </div>
  );
}

/**
 * A post window: the reading view for articles (P-POST-01…20), the
 * sample-draft view for samples (P-POST-19).
 */
export default async function PostPage({
  params,
}: PageProps<"/[locale]/research/[slug]">) {
  const { locale, post } = await load(params);
  if (!post) return <NotFoundWindow locale={locale} />;
  const [lab, pile, t, profile, messages] = await Promise.all([
    getBlock(locale, "lab.copy"),
    loadPile(locale),
    getTranslations({ locale, namespace: "research" }),
    getProfile(locale),
    getMessages({ locale }),
  ]);

  if (post.kind === "sample") {
    const finished = pile.find((e) => e.post.kind === "article" && !e.only);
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
          <Tags post={post} />
          <div className="row">
            {finished ? (
              <Link className="btn main" href={postHref(finished.post)}>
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

  const minutes = post.readingMinutes ?? 1;
  const toy = toyOf(post.key);
  const { body, toc } = await renderPostBody(
    locale,
    post.slug,
    post.bodyMd ?? "",
    proseLabels(lab),
    { href: postHref(post), title: post.title },
  );
  const near = around(pile, (e) => e.post.key === post.key && !e.only);
  const card = (e: (typeof pile)[number] | null, next: boolean) => {
    if (!e) return <span />;
    const label = `${next ? lab.around.next : lab.around.previous}${
      e.post.kind === "sample" ? lab.around.draftSuffix : ""
    }`;
    const inner = (
      <>
        <small>{label}</small>
        <b>{e.post.title}</b>
      </>
    );
    const cls = next ? "nx" : undefined;
    return e.only ? (
      <a
        className={cls}
        href={`/${e.only}/research/${e.post.slug}`}
        hrefLang={e.only}
      >
        {inner}
      </a>
    ) : (
      <Link className={cls} href={postHref(e.post)}>
        {inner}
      </Link>
    );
  };

  return (
    <Pane id={postViewId(post)}>
      <PostJsonLd locale={locale} post={post} />
      <Reader
        slug={post.slug}
        chapters={toc}
        minutes={minutes}
        copy={{
          contents: lab.contents,
          road: lab.road,
          scholar: lab.scholar,
          share: lab.share,
          toc: { left: String(t.raw("toc.left")), end: t("toc.end") },
          toy: toy
            ? ({
                id: toy,
                text: {
                  ...messages.research.toys.shared,
                  ...messages.research.toys[toy],
                },
              } as ToyCopy)
            : undefined,
        }}
        header={
          <header>
            <h1 tabIndex={-1} className="r-title">
              {post.title}
            </h1>
            {post.subtitle ? <p className="r-sub">{post.subtitle}</p> : null}
            <p className="r-meta">
              {profile ? (
                <span className="r-by">
                  {t.rich("byline", {
                    name: personName(profile),
                    author: (name) => (
                      <Link href="/about" rel="author">
                        {name}
                      </Link>
                    ),
                  })}
                </span>
              ) : null}
              {post.dated ? (
                <time dateTime={post.dated}>
                  {postDate(post.dated, locale)}
                </time>
              ) : null}
              <span className="r-min">
                {fill(lab.readTime, { n: minutes })}
              </span>
              <span>{post.category}</span>
            </p>
          </header>
        }
        tags={<Tags post={post} />}
        around={
          <nav className="around" aria-label={lab.around.label}>
            {card(near.previous, false)}
            {card(near.next, true)}
          </nav>
        }
      >
        {body}
      </Reader>
    </Pane>
  );
}
