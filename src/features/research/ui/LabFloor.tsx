/**
 * The Research Lab floor (lab.js `KOS.lab`, P-LAB-01…13, P-LAY-16): the
 * shelf wall, the index card with its filters and the pile of posts on the
 * bench, server-rendered with real links. `LabLive` brings the filters and
 * the wall to life once the Lab is reached (engine/lab.ts).
 */
import type { CSSProperties } from "react";
import { fill } from "@/content/fill";
import type { Block } from "@/content/blocks";
import { Link } from "@/i18n/link";
import type { Locale } from "@/i18n/locales";
import { PrefsLink } from "@/features/analytics/ui/ConsentProvider";
import { RouteHeading } from "@/features/os/ui/Floors";
import { categories, tagsOf, type PileEntry } from "../model/pile";
import { LabFilter } from "./LabFilter";
import { LabLive } from "./LabLive";

const IN = [0, 5, 1.5, 7];
const OUT = [0, 1.5, 6, 0];

/** "15 December 2026" in the page's language (lab.js `date`). */
export function postDate(d: string, locale: Locale): string {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString(
    locale === "tr" ? "tr-TR" : "en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
  );
}

function Item({
  entry,
  copy,
  locale,
  onlyIn,
}: {
  entry: PileEntry;
  copy: Block<"lab.copy">;
  locale: Locale;
  onlyIn: Record<Locale, string>;
}) {
  const { post: p, only } = entry;
  const sample = p.kind === "sample";
  const body = (
    <>
      <span className="tt">{p.title}</span>
      <span className="mt">
        {sample || !p.dated ? (
          <i>{copy.draftSample}</i>
        ) : (
          <>
            <time dateTime={p.dated}>{postDate(p.dated, locale)}</time>
            <i>{fill(copy.readTimeShort, { n: p.readingMinutes ?? 1 })}</i>
          </>
        )}
        <i>{p.category}</i>
        {only ? (
          <i className="only" title={onlyIn[only]}>
            <span aria-hidden="true">{only.toUpperCase()}</span>
            <span className="sr">{onlyIn[only]}</span>
          </i>
        ) : null}
      </span>
      <span className="tg">{p.tags.join(" ")}</span>
    </>
  );
  const cls = sample ? "loose" : "bound";
  // Another language is a full page load (a client navigation would keep
  // this language's shell alive, hidden).
  return only ? (
    <a
      className={cls}
      href={`/${only}/research/${p.slug}`}
      hrefLang={only}
      lang={only}
    >
      {body}
    </a>
  ) : (
    <Link className={cls} href={`/research/${p.slug}`}>
      {body}
    </Link>
  );
}

export function LabFloor({
  pile,
  copy,
  found,
  onlyIn,
  filter,
  locale,
}: {
  pile: readonly PileEntry[];
  copy: Block<"lab.copy">;
  /** The unfiltered "found" line, counted from the data. */
  found: string;
  onlyIn: Record<Locale, string>;
  /** Phones: the button that shows the tags. */
  filter: string;
  locale: Locale;
}) {
  return (
    <>
      <canvas className="rl-wall" aria-hidden="true" />
      <div className="rl-lab">
        <div className="index" data-scroll>
          <RouteHeading route="/research">{copy.heading}</RouteHeading>
          <LabFilter label={filter} />
          <p className="lead">{copy.lead}</p>
          <div className="by" role="group" aria-label={copy.byCategory}>
            {[["", pile.length] as const, ...categories(pile)].map(([c, n]) => (
              <button
                key={c}
                type="button"
                data-cat={c}
                aria-pressed={c === ""}
              >
                <span>{c || copy.everything}</span>
                <b>{n}</b>
              </button>
            ))}
          </div>
          <div
            id="lab-tags"
            className="rl-tags"
            role="group"
            aria-label={copy.byTag}
          >
            {tagsOf(pile).map((t) => (
              <button key={t} type="button" data-tag={t} aria-pressed={false}>
                {t}
              </button>
            ))}
          </div>
          <LabLive all={found} some={copy.found.some} />
        </div>
        <div className="rl-bench" data-scroll>
          <ol className="pile">
            {pile.map((e, i) => (
              <li
                key={`${e.post.locale}:${e.post.key}`}
                data-cat={e.post.category}
                data-tags={e.post.tags.join(" ")}
                style={
                  {
                    "--h": `${e.post.kind === "sample" ? 104 : 148}px`,
                    "--in": `${IN[i % 4]}%`,
                    "--out": `${OUT[i % 4]}%`,
                  } as CSSProperties
                }
              >
                <Item entry={e} copy={copy} locale={locale} onlyIn={onlyIn} />
              </li>
            ))}
          </ol>
          <p className="none" hidden>
            {copy.empty}{" "}
            <button type="button" className="btn" data-cat="">
              {copy.reset}
            </button>
          </p>
          <PrefsLink />
        </div>
      </div>
    </>
  );
}
