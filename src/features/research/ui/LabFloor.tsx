/**
 * The Research Lab floor (lab.js `KOS.lab`): the index card and the pile of
 * posts on the bench, server-rendered with real links.
 *
 * TODO(P7): the category and tag filters (P-LAB-02/03/07/08), the dusty
 * shelf-wall canvas (P-LAB-09) and the "found" line's live counts. This
 * component only lays out what P4 needs: every post reachable by a link.
 */
import type { CSSProperties } from "react";
import { fill } from "@/content/fill";
import type { Block } from "@/content/blocks";
import type { Post } from "@/content/post";
import { Link } from "@/i18n/link";
import type { Locale } from "@/i18n/locales";
import { RouteHeading } from "@/features/os/ui/Floors";

const IN = [0, 5, 1.5, 7];
const OUT = [0, 1.5, 6, 0];

/** "15 December 2026" in the page's language (lab.js `date`). */
export function postDate(d: string, locale: Locale): string {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString(
    locale === "tr" ? "tr-TR" : "en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
  );
}

export function LabFloor({
  posts,
  copy,
  locale,
}: {
  posts: readonly Post[];
  copy: Block<"lab.copy">;
  locale: Locale;
}) {
  const articles = posts.filter((p) => p.kind === "article").length;
  return (
    <div className="rl-lab">
      <div className="index">
        <RouteHeading route="/research">{copy.heading}</RouteHeading>
        <p>{copy.lead}</p>
        <p className="found">
          {articles === 1
            ? fill(copy.found.all, { n: posts.length })
            : fill(copy.found.some, { n: posts.length, total: posts.length })}
        </p>
      </div>
      <div className="rl-bench">
        <ol className="pile">
          {posts.map((p, i) => {
            const sample = p.kind === "sample";
            return (
              <li
                key={p.key}
                style={
                  {
                    "--h": `${sample ? 104 : 148}px`,
                    "--in": `${IN[i % 4]}%`,
                    "--out": `${OUT[i % 4]}%`,
                  } as CSSProperties
                }
              >
                <Link
                  className={sample ? "loose" : "bound"}
                  href={`/research/${p.slug}`}
                >
                  <span className="tt">{p.title}</span>
                  <span className="mt">
                    {sample || !p.dated ? (
                      <i>{copy.draftSample}</i>
                    ) : (
                      <>
                        <time dateTime={p.dated}>
                          {postDate(p.dated, locale)}
                        </time>
                        <i>
                          {fill(copy.readTime, { n: p.readingMinutes ?? 1 })}
                        </i>
                      </>
                    )}
                    <i>{p.category}</i>
                  </span>
                  <span className="tg">{p.tags.join(" ")}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
