import { z } from "zod";
import { template, text } from "@/content/common";

/**
 * The Scrying Pool: touch the water, a toy rival ad surfaces, its visual
 * DNA is read layer by layer, three variation strategies are drafted and
 * the picture is outpainted from 4:5 to 9:16. The brands, ads and tags are
 * invented; the three totals are the quest's real numbers.
 */

const count = z.number().int().nonnegative();

/** Four DNA layers per ad, in the order of `dna.layers`. */
const LAYERS = 4;

const toyAd = z.strictObject({
  /** Invented, obviously fictional ("Brand A"). Never a real company. */
  brand: text(20),
  /** Drawn on the ad in the pool; keep it short (three lines at most). */
  headline: text(32),
  cta: text(14),
  /** Index into `platforms`. */
  platform: z.number().int().min(0).max(2),
  /** One value per layer. */
  dna: z.array(text(32)).length(LAYERS),
  strategies: z
    .array(z.strictObject({ name: text(30), line: text(80) }))
    .length(3),
});

export const scryingDemoSchema = z.strictObject({
  heading: text(80),
  text: text(400),
  /** Canvas label while the water is empty. */
  poolLabel: text(),
  /** Canvas label once an ad is up. */
  adLabel: template("brand", "platform", "headline", "cta"),
  scry: text(30),
  again: text(30),
  status: z.strictObject({
    idle: text(),
    rising: template("brand", "platform"),
    reading: text(),
    drafting: text(),
    outpainting: text(),
    done: template("brand"),
  }),
  /** The three platforms the scans cover. */
  platforms: z.array(text(20)).length(3),
  dna: z.strictObject({
    heading: text(60),
    layers: z.array(text(20)).length(LAYERS),
  }),
  strategiesHeading: text(60),
  outpaint: z.strictObject({
    heading: text(60),
    /** "4:5 → 9:16". */
    ratio: text(20),
    label: template("brand"),
  }),
  ads: z.array(toyAd).min(1).max(6),
  /** The real totals, formatted per locale. */
  counter: template("rivals", "ads", "scans"),
  seen: template("n"),
  note: text(),
  rivals: count.min(1),
  adsCollected: count.min(1),
  scans: count.min(1),
});
