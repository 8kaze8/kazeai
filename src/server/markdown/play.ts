/**
 * `:::play{kind=… ask="…"}` around one list or table: a small game made of
 * the post's own text. The markdown is also the version without JavaScript,
 * so it always holds the answers:
 *
 *   spot   `- [ ] choice` / `- [x] right one`, each with a second paragraph
 *   sort   a list of bins, each with a nested list of cards (two paragraphs)
 *   order  a numbered list in the right order, each with a second paragraph
 *   fit    `- Label: text`, the texts one box has to hold
 *   tally  a table: a step, then what it adds to each counter
 *
 * `play` checks the shape in the markdown; `playElement` runs after the
 * sanitizer and reads the game from the clean tree.
 */
import type { Element } from "hast";
import { toString } from "hast-util-to-string";
import type { ListItem } from "mdast";
import type {
  ContainerDirective,
  LeafDirective,
  TextDirective,
} from "mdast-util-directive";
import { visit } from "unist-util-visit";
import type { ContentLocale } from "@/content/common";
import {
  PLAY_KINDS,
  type PlayCard,
  type PlayGame,
  type PlayLabels,
} from "@/features/research/model/play";
import en from "@messages/en.json";
import tr from "@messages/tr.json";

export const KOS_PLAY = "kos-play";
export const ASK_MAX = 140;

const LABELS: Record<ContentLocale, PlayLabels> = { en: en.play, tr: tr.play };

const twoParagraphs = (i: ListItem) =>
  i.children.length === 2 && i.children.every((c) => c.type === "paragraph");

export function play(
  d: TextDirective | LeafDirective | ContainerDirective,
): boolean {
  const { kind, ask, ...rest } = d.attributes ?? {};
  if (!PLAY_KINDS.some((k) => k === kind)) return false;
  if (d.type !== "containerDirective" || Object.keys(rest).length) return false;
  if (!ask || ask.length > ASK_MAX) return false;
  const body = d.children[0];
  if (d.children.length !== 1 || !body) return false;
  const items = body.type === "list" ? body.children : [];
  const ok =
    kind === "tally"
      ? body.type === "table"
      : items.length > 1 &&
        (kind === "spot"
          ? items.every(twoParagraphs) && items.some((i) => i.checked)
          : kind === "order"
            ? items.every(twoParagraphs)
            : kind === "sort"
              ? items.every((i) => {
                  const cards = i.children[1];
                  return (
                    i.children.length === 2 &&
                    cards?.type === "list" &&
                    cards.children.every(twoParagraphs)
                  );
                })
              : kind === "fit");
  if (!ok) return false;
  d.data = { hName: KOS_PLAY, hProperties: { kind: kind ?? "", ask } };
  return true;
}

const kids = (n: Element | undefined, ...tags: string[]) =>
  (n?.children ?? []).filter(
    (c): c is Element => c.type === "element" && tags.includes(c.tagName),
  );
const textOf = (n: Element | undefined) => (n ? toString(n).trim() : "");

function card(li: Element): PlayCard {
  const [label, why] = kids(li, "p");
  return { label: textOf(label), why: textOf(why) };
}

function gameOf(kind: unknown, body: Element): PlayGame | null {
  const items = kids(body, "li");
  switch (PLAY_KINDS.find((k) => k === kind)) {
    case "spot":
      return {
        kind: "spot",
        items: items.map((li) => ({
          ...card(li),
          right: kids(kids(li, "p")[0], "input").some(
            (i) => i.properties.checked === true,
          ),
        })),
      };
    case "order":
      return { kind: "order", items: items.map(card) };
    case "sort":
      return {
        kind: "sort",
        bins: items.map((li) => textOf(kids(li, "p")[0]) || ownText(li)),
        items: items.flatMap((li, bin) =>
          kids(kids(li, "ul")[0], "li").map((c) => ({ ...card(c), bin })),
        ),
      };
    case "fit":
      return {
        kind: "fit",
        items: items.map((li) => {
          const s = textOf(li);
          const at = s.indexOf(": ");
          return { label: s.slice(0, at), text: s.slice(at + 2) };
        }),
      };
    case "tally": {
      const [head, tbody] = kids(body, "thead", "tbody");
      const cells = (r: Element | undefined) => kids(r, "th", "td").map(textOf);
      return {
        kind: "tally",
        units: cells(kids(head, "tr")[0]).slice(1),
        rows: kids(tbody, "tr").map((r) => {
          const [label = "", ...add] = cells(r);
          return { label, add: add.map(Number) };
        }),
      };
    }
    default:
      return null;
  }
}

/** A tight list item's own text, without its nested list. */
const ownText = (li: Element) =>
  li.children
    .filter((c) => c.type === "text")
    .map((c) => c.value)
    .join("")
    .trim();

/** The game's props from its sanitized body, which stays as its text. */
export function playElement(node: Element, locale: ContentLocale): void {
  const body = kids(node, "ul", "ol", "table")[0];
  const game = body ? gameOf(node.properties.kind, body) : null;
  if (!game) return;
  node.properties = {
    ask: node.properties.ask,
    game: JSON.stringify(game),
    labels: JSON.stringify(LABELS[locale]),
  };
  // In the text the right choice is a tick, not a disabled checkbox.
  visit(node, "element", (n) => {
    n.children = n.children.map((c) =>
      c.type === "element" && c.tagName === "input"
        ? { type: "text", value: c.properties.checked ? "✓" : "" }
        : c,
    );
  });
}
