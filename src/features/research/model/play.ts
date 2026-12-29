/** The small games a post can hold (`:::play`), as the client gets them. */
export const PLAY_KINDS = ["spot", "sort", "order", "fit", "tally"] as const;
export type PlayKind = (typeof PLAY_KINDS)[number];

export interface PlayCard {
  label: string;
  why: string;
}

export type PlayGame =
  | { kind: "spot"; items: (PlayCard & { right: boolean })[] }
  | { kind: "sort"; bins: string[]; items: (PlayCard & { bin: number })[] }
  | { kind: "order"; items: PlayCard[] }
  | { kind: "fit"; items: { label: string; text: string }[] }
  | {
      kind: "tally";
      units: string[];
      rows: { label: string; add: number[] }[];
    };

export interface PlayLabels {
  tag: string;
  right: string;
  wrong: string;
  notYet: string;
  belongs: string;
  fits: string;
  over: string;
  width: string;
  allFit: string;
  add: string;
  again: string;
  show: string;
  hide: string;
}

/** A fixed mixed order (1, 3, …, 4, 2, 0): same on the server and client. */
export function mixed(n: number): number[] {
  const all = Array.from({ length: n }, (_, i) => i);
  return [
    ...all.filter((i) => i % 2 === 1),
    ...all.filter((i) => i % 2 === 0).reverse(),
  ];
}

/** Length as a reader counts it ("ü" is one). */
export const lengthOf = (s: string) => Array.from(s).length;
