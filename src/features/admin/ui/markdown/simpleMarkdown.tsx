import { Fragment, type ReactNode } from "react";

/*
 * A small, safe markdown → React renderer for the admin's live preview.
 * No HTML is ever interpreted (everything is a React text node), and link
 * targets are limited to https, http, mailto, site paths and #anchors.
 *
 * Covers what posts and quest bodies use: headings, paragraphs, emphasis,
 * inline code, fenced code, lists, block quotes, rules, links, images (as
 * a labelled placeholder). It is NOT the site's renderer; when
 * src/server/markdown (P7) lands, swap it in at `MarkdownPreview`.
 */

const SAFE_HREF = /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i;

export function safeHref(href: string): string | null {
  const trimmed = href.trim();
  return SAFE_HREF.test(trimmed) ? trimmed : null;
}

type Inline = {
  re: RegExp;
  render: (m: RegExpExecArray, key: string) => ReactNode;
};

const INLINE: Inline[] = [
  {
    re: /`([^`]+)`/,
    render: (m, key) => (
      <code key={key} className="rounded bg-bg px-1 font-mono text-[0.9em]">
        {m[1]}
      </code>
    ),
  },
  {
    re: /!\[([^\]]*)\]\(([^)\s]+)\)/,
    render: (m, key) => (
      <span
        key={key}
        className="inline-block rounded border border-dashed border-line px-1 text-muted"
        title={m[2]}
      >
        image: {m[1] || m[2]}
      </span>
    ),
  },
  {
    re: /\[([^\]]+)\]\(([^)\s]+)\)/,
    render: (m, key) => {
      const href = safeHref(m[2] ?? "");
      const label = inline(m[1] ?? "", key);
      return href ? (
        <a
          key={key}
          href={href}
          className="text-accent underline"
          target="_blank"
          rel="noreferrer noopener"
        >
          {label}
        </a>
      ) : (
        <span key={key} className="text-danger" title="Unsafe link removed">
          {label}
        </span>
      );
    },
  },
  {
    re: /\*\*([^*]+)\*\*/,
    render: (m, key) => <strong key={key}>{inline(m[1] ?? "", key)}</strong>,
  },
  {
    re: /(?:\*([^*\s][^*]*)\*|_([^_\s][^_]*)_)/,
    render: (m, key) => <em key={key}>{inline(m[1] ?? m[2] ?? "", key)}</em>,
  },
];

/** Inline markup: the earliest match wins, text between stays text. */
export function inline(text: string, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest.length > 0) {
    let best: { at: number; m: RegExpExecArray; rule: Inline } | null = null;
    for (const rule of INLINE) {
      const m = rule.re.exec(rest);
      if (m && (best === null || m.index < best.at)) {
        best = { at: m.index, m, rule };
      }
    }
    if (!best) {
      out.push(rest);
      break;
    }
    if (best.at > 0) out.push(rest.slice(0, best.at));
    out.push(best.rule.render(best.m, `${keyPrefix}.${n++}`));
    rest = rest.slice(best.at + best.m[0].length);
  }
  return out;
}

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
const HEADING_CLASS = [
  "text-xl font-semibold",
  "text-lg font-semibold",
  "text-base font-semibold",
  "text-sm font-semibold",
  "text-sm font-semibold",
  "text-sm font-semibold",
];

export function renderSimpleMarkdown(source: string): ReactNode {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  const key = () => `b${blocks.length}`;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }

    const fence = /^```(.*)$/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i] ?? "")) {
        code.push(lines[i] ?? "");
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={key()}
          className="overflow-x-auto rounded bg-bg p-2 font-mono text-[12px]"
        >
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = (heading[1] ?? "#").length - 1;
      const Tag = HEADINGS[level] ?? "h6";
      blocks.push(
        <Tag key={key()} className={HEADING_CLASS[level]}>
          {inline(heading[2] ?? "")}
        </Tag>,
      );
      i++;
      continue;
    }

    if (/^\s*(?:---|\*\*\*|___)\s*$/.test(line)) {
      blocks.push(<hr key={key()} className="border-line" />);
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? "")) {
        quote.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={key()}
          className="border-l-2 border-accent/50 pl-3 text-muted"
        >
          {renderSimpleMarkdown(quote.join("\n"))}
        </blockquote>,
      );
      continue;
    }

    const listItem = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
    const first = listItem.exec(line);
    if (first) {
      const ordered = /\d/.test(first[2] ?? "");
      const items: string[] = [];
      while (i < lines.length) {
        const m = listItem.exec(lines[i] ?? "");
        if (m) {
          items.push(m[3] ?? "");
        } else if (/^\s{2,}\S/.test(lines[i] ?? "") && items.length > 0) {
          // Continuation of the previous item.
          items[items.length - 1] += ` ${(lines[i] ?? "").trim()}`;
        } else {
          break;
        }
        i++;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={key()}
          className={ordered ? "list-decimal pl-5" : "list-disc pl-5"}
        >
          {items.map((item, n) => (
            <li key={n}>{inline(item, `${key()}.${n}`)}</li>
          ))}
        </ListTag>,
      );
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i] ?? "") &&
      !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s)/.test(lines[i] ?? "")
    ) {
      para.push((lines[i] ?? "").trim());
      i++;
    }
    if (para.length === 0) {
      // A line no block rule took: keep it as text (and always advance).
      para.push(line.trim());
      i++;
    }
    blocks.push(
      <p key={key()}>
        {para.map((l, n) => (
          <Fragment key={n}>
            {n > 0 ? " " : null}
            {inline(l, `${key()}.${n}`)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return blocks;
}
