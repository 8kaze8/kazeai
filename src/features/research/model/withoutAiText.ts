/**
 * The words of "take the AI out" in the post's language. The Turkish ones
 * live with the works (./withoutAi); a key added there must be added here.
 */
import type { Locale } from "@/i18n/locales";
import {
  GAME_COPY,
  OUTCOMES,
  WORKS,
  type Work,
  type WorkId,
} from "./withoutAi";

export interface GameText {
  copy: Record<keyof typeof GAME_COPY, string>;
  /** As in the last chapter of the post, word for word. */
  outcomes: Record<keyof typeof OUTCOMES, string>;
  works: Record<WorkId, Pick<Work, "name" | "left">>;
  /** On the phone's board: it has five flaps. */
  board: string;
}

const EN: GameText = {
  copy: {
    cue: "Purple is the AI. Tap it or pull it off.",
    cueShort: "Tap the purple",
    pull: "Take the AI out",
    hide: "Hide the drawings",
    show: "Show the drawings",
  },
  outcomes: {
    nothing: "Nothing is left",
    slower: "The same work is left, only slower",
    dimmer: "The idea stays, but its most interesting part goes",
  },
  works: {
    film: {
      name: "An's film",
      left: "The same film, but it takes longer by hand.",
    },
    phone: {
      name: "Karen's phone",
      left: "The phone is still there. Nobody answers.",
    },
    site: {
      name: "3D website",
      left: "The same site, but it takes longer by hand.",
    },
    robot: {
      name: "thijs's robot",
      left: "The robot is still there. Nobody works out what it does.",
    },
    seek: { name: "Hide and seek", left: "An empty room is left." },
  },
  board: "HELLO",
};

const TEXT: Record<Locale, GameText> = {
  en: EN,
  tr: { copy: GAME_COPY, outcomes: OUTCOMES, works: WORKS, board: "SELAM" },
};

export const gameText = (locale: Locale): GameText => TEXT[locale];
