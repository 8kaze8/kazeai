/**
 * Casper (P-DEC-14, added after the prototype froze): Kaze's cat, a white
 * Turkish Van with one blue eye and one amber eye, remembered quietly. His
 * constellation on the Roof, the `casper` command and the curio of finding
 * him, in both languages. English here is final: there is no prototype
 * text to verify it against.
 *
 * Facts on this page come from Kaze: his name, his coat, his eyes, that he
 * listened and talked back. No dates, no years.
 */
import type { Block } from "@/content/blocks";
import type { AddedCurio } from "./types";

export const CASPER_BLOCKS: {
  "roof.casper": { en: Block<"roof.casper">; tr: Block<"roof.casper"> };
} = {
  "roof.casper": {
    en: {
      label: "A cat among the stars",
      line: "Casper, my dear friend.",
      terminal: {
        description: "A dear friend",
        listening:
          "Casper is listening. (Press Enter on an empty line to let him rest.)",
        say: "Casper: {reply}",
        replies: [
          "Mrrp.",
          "Mm-hm.",
          "Mrrr?",
          "Mrrrow.",
          "…mrr.",
          "Mrrp? Mrr.",
          "Prrrrrr.",
        ],
        rest: "Casper curls up.",
        drawing: "A white cat with one blue eye and one amber eye, in letters",
      },
    },
    tr: {
      label: "Yıldızların arasında bir kedi",
      line: "Casper, canım arkadaşım.",
      terminal: {
        description: "Canım arkadaşım",
        listening:
          "Casper seni dinliyor. (Dinlensin istersen boş satırda Enter'a bas.)",
        say: "Casper: {reply}",
        replies: [
          "Mırr.",
          "Hı-hı.",
          "Mırrr?",
          "Miyav.",
          "…mırr.",
          "Mırr? Mırr.",
          "Mırrrrrr.",
        ],
        rest: "Casper kıvrılıp yatıyor.",
        drawing: "Bir gözü mavi, bir gözü kehribar beyaz bir kedi, harflerle",
      },
    },
  },
};

/** Casper's curio (after c9). */
export const CASPER_CURIOS: AddedCurio<"casper">[] = [
  {
    key: "c10",
    tier: "priceless",
    trigger: "casper",
    icon: "casper",
    en: {
      name: "Casper's Star",
      value: "Casper, my dear friend.",
      how: "Look up on the roof",
    },
    tr: {
      name: "Casper'ın Yıldızı",
      value: "Casper, canım arkadaşım.",
      how: "Çatıda yukarı bak",
    },
  },
];
