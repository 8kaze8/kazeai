"use client";
/**
 * The reading window around a post (lab.js post view, P-POST-06…11, 16, 17,
 * P-DEC-07): the Mordor reading road, the contents (sticky column, or a
 * dropdown ≤ 1000px) with the minutes left, the Scholar block and sharing.
 * The header, the text and the neighbours are server-rendered and passed
 * in; this component only watches the reading (engine/reader.ts).
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fill } from "@/content/fill";
import { reducedMotion } from "@/engine/signals";
import { getAlba } from "@/features/alba/model/registry";
import { grantTrigger } from "@/features/loot/model/loot";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";
import { bus } from "@/features/os/model/bus";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { useShell } from "@/features/os/ui/shell-context";
import { Link } from "@/i18n/link";
import type { RoadLabel } from "../model/reading";
import { track } from "@/features/analytics/model/client";
import { createReader, type Reader as ReaderEngine } from "../engine/reader";
import type { KitToyId } from "../toys/registry";
import type { EdgeText } from "./EdgeToy";
import type { PaperCopy } from "./PaperToss";

const PaperToss = dynamic(
  () => import("./PaperToss").then((m) => m.PaperToss),
  { ssr: false },
);
const EdgeToy = dynamic(() => import("./EdgeToy").then((m) => m.EdgeToy), {
  ssr: false,
});

/** The toy beside a post, with its words (`messages` `research.toys`). */
export type ToyCopy =
  { id: "paper"; text: PaperCopy } | { id: KitToyId; text: EdgeText };

export interface ReaderCopy {
  contents: string;
  road: {
    name: string;
    left: string;
    nearly: string;
    eagle: string;
    done: string;
  };
  scholar: {
    title: string;
    done: string;
    progress: string;
    skipped: string;
    goBack: string;
  };
  share: { copy: string; copied: string; back: string };
  /** P-DEC-07: "{n} min left", and the line once the end is in view. */
  toc: { left: string; end: string };
  /** Only for the posts that have a toy beside them. */
  toy?: ToyCopy;
}

export interface Chapter {
  id: string;
  title: string;
}

export function Reader({
  slug,
  chapters,
  minutes,
  copy,
  header,
  tags,
  around,
  children,
}: {
  slug: string;
  chapters: readonly Chapter[];
  minutes: number;
  copy: ReaderCopy;
  header: ReactNode;
  tags: ReactNode;
  around: ReactNode;
  children: ReactNode;
}) {
  const shell = useShell();
  const articleRef = useRef<HTMLElement>(null);
  const proseRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<MordorHandle | null>(null);
  const engineRef = useRef<ReaderEngine | null>(null);
  /** `article_read` went out (once per opened page). */
  const readRef = useRef(false);
  const tocRef = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState("");
  const [seen, setSeen] = useState<readonly string[]>([]);
  const [left, setLeft] = useState({ n: minutes, end: false });
  const [open, setOpen] = useState(false);
  const [shared, setShared] = useState("");

  const roadText = (l: RoadLabel) =>
    l.kind === "left"
      ? fill(copy.road.left, { n: l.minutes })
      : l.kind === "eagle"
        ? copy.road.eagle
        : copy.road.nearly;

  useEffect(() => {
    const article = articleRef.current;
    const prose = proseRef.current;
    const pane = article?.closest<HTMLElement>(".pane");
    if (!article || !prose || !pane) return;
    const engine = createReader(pane, {
      prose,
      minutes,
      road: () => roadRef.current,
      roadText,
      onCurrent: setCurrent,
      onSeen: setSeen,
      onLeft: (n, end) => {
        setLeft({ n, end });
        if (end && !readRef.current)
          readRef.current = track("article_read", { slug });
      },
      onProgress: (d) =>
        tocRef.current?.style.setProperty("--done", d.toFixed(3)),
      onDone: () => {
        roadRef.current?.set(1, copy.road.done);
        const stage = getAlba();
        if (stage && !reducedMotion.get()) {
          const c = stage.cat;
          stage.fx(shell.copy.alba.scholar, c.x - 60, c.y - 96 * c.U);
        }
      },
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // The text and its chapters are fixed for the life of this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* the dropdown closes on a click anywhere else in the window */
  useEffect(() => {
    if (!open) return;
    const pane = articleRef.current?.closest<HTMLElement>(".pane");
    const close = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(".toc")) {
        setOpen(false);
      }
    };
    pane?.addEventListener("click", close);
    return () => pane?.removeEventListener("click", close);
  }, [open]);

  const goTo = (id: string) => {
    setOpen(false);
    engineRef.current?.goTo(id);
  };

  const copyLink = async () => {
    const url = location.origin + location.pathname;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      const t = document.createElement("textarea");
      t.value = url;
      t.style.cssText = "position:fixed;opacity:0";
      articleRef.current?.append(t);
      t.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      t.remove();
    }
    setShared(ok ? copy.share.copied : url);
  };

  const seenSet = new Set(seen);
  const all = seen.length === chapters.length;
  const unread = chapters.find((c) => !seenSet.has(c.id));
  const now = chapters.find((c) => c.id === current)?.title ?? copy.contents;
  const leftText = left.end ? copy.toc.end : fill(copy.toc.left, { n: left.n });

  return (
    <>
      <div className="rl-road">
        <MordorBar
          ref={roadRef}
          size="thin"
          pct={false}
          name={copy.road.name}
          label={fill(copy.road.left, { n: minutes })}
          onArrive={() => grantTrigger(bus, "scholar", shell.catalog)}
        />
      </div>
      <article className="read" ref={articleRef}>
        {header}
        <nav
          ref={tocRef}
          className={open ? "toc open" : "toc"}
          aria-label={copy.contents}
        >
          <button
            type="button"
            className="toc-b"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <span className="now">{now}</span>
            <span className="left">{leftText}</span>
          </button>
          <ol>
            {chapters.map((c) => (
              <li key={c.id}>
                {/* A real in-page link (works without JS and for readers
                    that list links); the pane scrolls, not the page. */}
                <a
                  href={`#${c.id}`}
                  data-to={c.id}
                  className={seenSet.has(c.id) ? "seen" : undefined}
                  aria-current={current === c.id}
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(c.id);
                  }}
                >
                  <PixelIcon name="paw" />
                  <span>{c.title}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="left">{leftText}</p>
        </nav>
        <div className="prose" ref={proseRef}>
          {children}
        </div>
        <footer className="fin">
          <div className={all ? "sch got" : "sch"}>
            <span className="pix">
              <PixelIcon name="flask" />
            </span>
            <p role="status">
              {all ? (
                <>
                  <b>{copy.scholar.title}</b>
                  {copy.scholar.done}
                </>
              ) : (
                <>
                  <b>
                    {fill(copy.scholar.progress, {
                      n: seen.length,
                      total: chapters.length,
                    })}
                  </b>
                  {copy.scholar.skipped}{" "}
                  {unread ? (
                    <button
                      type="button"
                      data-to={unread.id}
                      onClick={() => goTo(unread.id)}
                    >
                      {fill(copy.scholar.goBack, { chapter: unread.title })}
                    </button>
                  ) : null}
                </>
              )}
            </p>
          </div>
          <div className="share">
            <button type="button" className="btn main" onClick={copyLink}>
              {copy.share.copy}
            </button>
            <Link className="btn" href="/research">
              {copy.share.back}
            </Link>
            <p role="status">{shared}</p>
          </div>
          {tags}
          {around}
          {!copy.toy ? null : copy.toy.id === "paper" ? (
            <PaperToss copy={copy.toy.text} />
          ) : (
            <EdgeToy id={copy.toy.id} text={copy.toy.text} />
          )}
        </footer>
      </article>
    </>
  );
}
