/**
 * The Word Wall on the Roof and the hidden `fusrodah` (P-DEC-11, added
 * after the prototype froze): its content block and the curio of Alba's
 * first shout, in both languages. English here is final: there is no
 * prototype text to verify it against. The words are a Skyrim nod (words
 * only); they stay as carved in Turkish too, only their meanings change.
 */
import type { Block } from "@/content/blocks";
import type { AddedCurio } from "./types";

export const ADDED_BLOCKS: {
  "roof.wall": { en: Block<"roof.wall">; tr: Block<"roof.wall"> };
} = {
  "roof.wall": {
    en: {
      hint: "Something is carved here. Alba seems interested.",
      read: "Read the wall",
      next: "Read the next word",
      again: "Shout again",
      words: [
        { word: "FUS", meaning: "Force" },
        { word: "RO", meaning: "Balance" },
        { word: "DAH", meaning: "Push" },
      ],
      learned: "{word}: {meaning}",
      shout: "FUS RO DAH!",
      cooldown: "Alba needs a moment. Shouting is hard work.",
      terminal: {
        description: "Shout the screen clean",
        done: "FUS RO DAH! The terminal is clean.",
      },
    },
    tr: {
      hint: "Buraya bir şey kazınmış. Alba'nın ilgisini çekiyor.",
      read: "Duvarı oku",
      next: "Sıradaki kelimeyi oku",
      again: "Yine bağır",
      words: [
        { word: "FUS", meaning: "Güç" },
        { word: "RO", meaning: "Denge" },
        { word: "DAH", meaning: "İtiş" },
      ],
      learned: "{word}: {meaning}",
      shout: "FUS RO DAH!",
      cooldown: "Alba'nın biraz soluklanması lazım. Bağırmak zor iş.",
      terminal: {
        description: "Ekranı bağırarak temizle",
        done: "FUS RO DAH! Terminal tertemiz.",
      },
    },
  },
};

/** Curios that are not in the prototype (after c1…c8). */
export const ADDED_CURIOS: AddedCurio<"shout">[] = [
  {
    key: "c9",
    tier: "legendary",
    trigger: "shout",
    icon: "shout",
    en: {
      name: "Thu'um of the Tabby",
      value: "Alba's shout. Unrelenting.",
      how: "Learn the three words on the roof",
    },
    tr: {
      name: "Tekirin Thu'um'u",
      value: "Alba'nın bağırışı. Durdurulamaz.",
      how: "Çatıdaki üç kelimeyi öğren",
    },
  },
];
