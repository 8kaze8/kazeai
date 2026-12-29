/**
 * "Yapay zekâyı çıkar": the works in the creative-tech trends post, and what
 * is left of each without its AI part. Made for that one post (its English
 * words: ./withoutAiText); the next post's game comes from its own subject.
 *
 * Only works whose source states what the AI did. `left` is our reading, the
 * post says so; the outcomes are the three answers of its last chapter.
 */
export const WORK_IDS = ["film", "phone", "site", "robot", "seek"] as const;
export type WorkId = (typeof WORK_IDS)[number];

export const OUTCOMES = {
  nothing: "Geriye bir şey kalmıyor",
  slower: "Aynı iş kalıyor, yalnızca daha yavaş",
  dimmer: "Fikir kalıyor, ama en ilginç yanı gidiyor",
} as const;

export interface Work {
  name: string;
  outcome: keyof typeof OUTCOMES;
  /** One short sentence, once the AI part is off. */
  left: string;
}

export const WORKS: Record<WorkId, Work> = {
  // "Fable 5.2 built a 3D film to explain Zeno's paradox"
  film: {
    name: "An'ın filmi",
    outcome: "slower",
    left: "Aynı film kalıyor, elle yapması daha uzun sürer.",
  },
  // "a rotary phone from the 1920s [hooked up] to an AI agent, that replies"
  phone: {
    name: "Karen'in telefonu",
    outcome: "dimmer",
    left: "Telefon duruyor, cevap veren yok.",
  },
  // A 3D website made with Claude: a letter of the logo turns into an object
  site: {
    name: "3B web sitesi",
    outcome: "slower",
    left: "Aynı site kalıyor, elle yapması daha uzun sürer.",
  },
  // "it figured out how to control the robot"
  robot: {
    name: "thijs'in robotu",
    outcome: "dimmer",
    left: "Robot duruyor, ne yapacağını bulan yok.",
  },
  // "agents build a series of six distinct strategies"
  seek: {
    name: "Saklambaç",
    outcome: "nothing",
    left: "Geriye boş bir oda kalıyor.",
  },
};

export const GAME_COPY = {
  cue: "Mor parça yapay zekâ. Dokun, çıksın.",
  cueShort: "Mora dokun",
  /** The button's name; it is a toggle, so the state is `aria-pressed`. */
  pull: "Yapay zekâyı çıkar",
  hide: "Çizimleri gizle",
  show: "Çizimleri göster",
} as const;

export const isWorkId = (v: unknown): v is WorkId =>
  WORK_IDS.some((id) => id === v);
