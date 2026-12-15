/** Alba's coats, eye and rim colours (alba.js `KOS.coats`, `EYE`, `RIM`). */
import type { CoatName } from "@/features/os/model/bus";

export interface Coat {
  base: string;
  warm: string;
  stripe: string;
  white: string;
  shade: string;
  far: string;
  farLow: string;
  inner: string;
  nose: string;
  line: string;
  collar: string;
  bell: string;
  lilac: string;
}

export const COATS: Readonly<Record<CoatName, Coat>> = {
  tabby: {
    base: "#7b5c34",
    warm: "#a5682f",
    stripe: "#1c130c",
    white: "#f4fbf6",
    shade: "#1fbfae",
    far: "#14867a",
    farLow: "#35d6c4",
    inner: "#c98f7c",
    nose: "#e79aa6",
    line: "#05090a",
    collar: "#118c86",
    bell: "#8ff6ec",
    lilac: "#b18cf0",
  },
  black: {
    base: "#1c2329",
    warm: "#262f37",
    stripe: "#12171b",
    white: "#2b353d",
    shade: "#17514f",
    far: "#10171b",
    farLow: "#1a252a",
    inner: "#6b4a52",
    nose: "#8a5a66",
    line: "#030506",
    collar: "#25a9a3",
    bell: "#8ff6ec",
    lilac: "#5a4a86",
  },
};

/** Key order matters: it is the palette order (`Object.values(coat)`). */
export const COAT_KEYS: ReadonlyArray<keyof Coat> = [
  "base",
  "warm",
  "stripe",
  "white",
  "shade",
  "far",
  "farLow",
  "inner",
  "nose",
  "line",
  "collar",
  "bell",
  "lilac",
];

export const EYE = { calm: "#b9a5ff", hunt: "#5ff0d8", angry: "#ff8a4d" };
export const RIM = { calm: "#25f4f4", angry: "#ff7566" };
