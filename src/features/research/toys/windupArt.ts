/** The wind-up robot's parts, facing right. One character is one pixel. */
import { sprite, type Inks } from "./pen";

const BODY = [
  "...nnnnnnnn.",
  "..niiiiiiian",
  "..naannnnnnn",
  "..naneenneen",
  "..naneenneen",
  "..ncannnnnnn",
  ".nnnnnnnnnnn",
  ".niiiiiiiian",
  ".naaaaannnan",
  ".naaaaanmnan",
  ".ncaaaannnan",
  ".nccccccccan",
  "..nnnnnnnnn.",
] as const;

const FOOT = [".ndn..", ".ndnn.", "nskkkn", "nnnnnn"] as const;
const ARM = ["nnn", "nin", "nan", "nan", "nsn", "nnn"] as const;
/** Seen from the side it turns like a coin, so only its height changes. */
const KEY = [
  ".nnn.",
  "nlwln",
  "nl.ln",
  "nlwln",
  ".nln.",
  ".nln.",
  "nlwln",
  "nl.ln",
  "nlwln",
  ".nnn.",
] as const;

export function drawParts(ink: Inks, u: number) {
  const base = {
    n: ink.night,
    i: ink.ink,
    a: ink.amber,
    c: ink.coral,
    m: ink.mint,
    d: ink.dim,
    k: ink.sky,
    s: ink.ink,
    l: ink.lime,
    w: ink.ink,
  };
  return {
    awake: sprite(BODY, { ...base, e: ink.cyan }, u),
    asleep: sprite(BODY, { ...base, e: ink.line }, u),
    foot: sprite(FOOT, base, u),
    arm: sprite(ARM, base, u),
    key: sprite(KEY, base, u),
  };
}
