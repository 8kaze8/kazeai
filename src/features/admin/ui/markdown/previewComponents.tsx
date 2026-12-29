/**
 * How the post directives look in the admin preview: the same pipeline and
 * the same markup as the site, with the interactive parts shown as what
 * they are (no terminal or cat in the admin). Server components.
 */
import type { ReactNode } from "react";

type Props = Record<string, unknown> & { children?: ReactNode };
const str = (v: unknown) => (typeof v === "string" ? v : "");

function Cmd({ cmd, title, children }: Props) {
  return (
    <code className="kos-cmd" title={`${str(title)}: ${str(cmd)}`}>
      ▸ {children}
    </code>
  );
}

function Alba({ coat, say, children }: Props) {
  const note = `Alba turns ${str(coat)}${say ? `, then says “${str(say)}”` : ""}`;
  return (
    <span className="kos-alba" title={note}>
      {children}
    </span>
  );
}

function Chart({ label, children }: Props) {
  return (
    <figure className="kos-chart" aria-label={str(label)}>
      {children}
    </figure>
  );
}

function WithoutAi({ work, children }: Props) {
  return (
    <div>
      <p>[{str(work) || "all"}: drawing]</p>
      {children}
    </div>
  );
}

function Play({ ask, children }: Props) {
  return (
    <figure className="kos-play" aria-label={str(ask)}>
      <figcaption>{str(ask)}</figcaption>
      {children}
    </figure>
  );
}

export const previewComponents = {
  "kos-cmd": Cmd,
  "kos-alba": Alba,
  "kos-chart": Chart,
  "kos-without-ai": WithoutAi,
  "kos-play": Play,
};
