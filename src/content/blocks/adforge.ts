import { z } from "zod";
import { template, text } from "@/content/common";

const hookCopy = z.strictObject({
  question: text(60),
  secret: text(60),
  proof: text(60),
  offer: text(60),
});

/** A product the Ad Forge can advertise: its name, CTA and headlines. */
const product = z.strictObject({
  name: text(30),
  cta: text(20),
  /** The headline for each hook (drawn on the canvas, auto-sized). */
  copy: hookCopy,
});

/**
 * `adforge.copy`: the Ad Forge window, and the vocabulary its tags (and the
 * Creative Factory / Creative DNA toys) read back from a generated ad.
 * Keys (laser, rays, sit, …) belong to the drawing code.
 */
export const adforgeCopySchema = z.strictObject({
  title: text(30),
  lead: text(400),
  legends: z.strictObject({
    product: text(30),
    hook: text(30),
    format: text(30),
  }),
  products: z.strictObject({
    laser: product,
    yarn: product,
    bowl: product,
    box: product,
  }),
  hooks: z.strictObject({
    question: text(20),
    secret: text(20),
    proof: text(20),
    offer: text(20),
  }),
  /** Palette names, in the drawing code's palette order. */
  palettes: z.array(text(20)).length(6),
  layouts: z.strictObject({
    loud: text(30),
    still: text(30),
    star: text(30),
  }),
  backdrops: z.strictObject({
    rays: text(20),
    checks: text(20),
    moon: text(20),
    stripes: text(20),
    dots: text(20),
  }),
  poses: z.strictObject({
    sit: text(20),
    stand: text(20),
    loaf: text(20),
    stalk: text(20),
    angry: text(20),
    air: text(20),
  }),
  tags: z.strictObject({
    hook: text(20),
    words: text(20),
    layout: text(20),
    product: text(20),
    talent: text(20),
    pose: text(20),
    palette: text(20),
    backdrop: text(20),
    contrast: text(20),
    button: text(20),
  }),
  wordsValue: template("n"),
  talentValue: text(20),
  contrastValue: template("ratio"),
  forge: text(30),
  again: text(30),
  benchEmpty: text(60),
  canvasEmpty: text(60),
  canvasDone: template("product", "headline"),
  steps: z.strictObject({
    backdrop: template("backdrop", "palette"),
    product: template("product"),
    talent: template("pose"),
    copy: text(40),
    button: text(40),
    check: template("ratio", "contrast", "safe"),
    pass: text(10),
    fail: text(10),
  }),
  dna: z.strictObject({ heading: text(40), lead: text(200) }),
  homes: text(60),
  moon: text(40),
  take: text(40),
  save: text(40),
  /** Accessible name of the pipeline's Mordor bar. */
  barName: text(40),
});
