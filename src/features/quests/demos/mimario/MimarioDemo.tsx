"use client";
/**
 * Mimario: "Ask the shelf" (quests2.js `V.mimario`, P-QMI-02/03). A question
 * scans forty drawn pages, the matches light up and the one that applies is
 * picked. Asking another question cancels the running search.
 */
import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import type { DemoProps } from "../registry";
import { ctxOf, useDemoScope, wait } from "../shared";
import {
  BOOK_W,
  bookHeight,
  INK,
  lineWidth,
  PAGE_FILL,
  PAGE_H,
  PAGE_W,
  pageAt,
  pageLook,
} from "./model";

type Content = DemoContent<"mimario">;

/** quests2.js `pt(scan, H, pick)`. */
function paintBook(
  c: HTMLCanvasElement | null,
  pages: number,
  scan: number,
  hits: readonly number[],
  pick: number,
) {
  const x = ctxOf(c);
  if (!x) return;
  x.clearRect(0, 0, BOOK_W, bookHeight(pages));
  for (let i = 0; i < pages; i++) {
    const { x: X, y } = pageAt(i);
    const look = pageLook(i, scan, hits, pick);
    x.fillStyle = PAGE_FILL[look];
    x.fillRect(X, y, PAGE_W, PAGE_H);
    x.fillStyle = INK[look];
    for (let l = 0; l < 6; l++)
      x.fillRect(X + 4, y + 5 + l * 5, lineWidth(i, l), 2);
  }
}

export function MimarioDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "mimario") return null;
  return <Mimario content={demo.content} />;
}

function Mimario({ content }: { content: Content }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tok = useRef(0);
  const [con, setCon] = useState(content.console.idle);
  const scope = useDemoScope();
  const pages = content.pageCount;
  const H = bookHeight(pages);

  const paint = (scan: number, hits: readonly number[] = [], pick = -1) =>
    paintBook(canvas.current, pages, scan, hits, pick);

  useEffect(() => {
    paintBook(canvas.current, pages, -1, [], -1);
  }, [pages]);

  const ask = async (qi: number) => {
    const s = scope.current;
    const q = content.questions[qi];
    if (!s || !q) return;
    const me = ++tok.current;
    const live = () => me === tok.current && !s.destroyed;
    const hits = q.pages.map((p) => p - 1);
    const found: number[] = [];
    let text = content.console.retrieve;
    setCon(text);
    for (let i = 0; i < pages; i++) {
      if (!live()) return;
      if (hits.includes(i)) found.push(i);
      paint(i, found);
      if (!(await wait(s, 34))) return;
    }
    if (!live()) return;
    paint(-1, hits);
    text += `\n${fill(content.console.found, { pages: q.pages.join(", ") })}`;
    setCon(text);
    if (!(await wait(s, 650)) || !live()) return;
    paint(-1, hits, q.answer - 1);
    text += `\n${fill(content.console.read, { page: q.answer })}`;
    setCon(text);
    if (!(await wait(s, 650)) || !live()) return;
    setCon(`${text}\n${content.console.answer}`);
  };

  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <div className="opt" style={{ marginBottom: 12 }}>
        {content.questions.map((q, i) => (
          <button
            key={q.question}
            type="button"
            data-q={i}
            onClick={() => void ask(i)}
          >
            {q.question}
          </button>
        ))}
      </div>
      <div className="lab">
        <canvas
          ref={canvas}
          className="book"
          width={BOOK_W}
          height={H}
          role="img"
          aria-label={content.canvasLabel}
        />
        <p className="console" role="status">
          {con}
        </p>
        <p className="note">{content.note}</p>
      </div>
    </>
  );
}
