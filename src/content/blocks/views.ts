import { z } from "zod";
import { factListSchema, text, viewIdSchema } from "@/content/common";

/** `view.about`. The skills chips come from `skills`. */
export const viewAboutSchema = z.strictObject({
  title: text(40),
  heading: text(80),
  lead: text(400),
  quote: text(400),
  classes: factListSchema,
  inventoryHeading: text(40),
  contact: text(40),
  timeline: text(40),
});

/** `view.archives`: the timeline window. Rows come from `timeline_entries`. */
export const viewArchivesSchema = z.strictObject({
  title: text(40),
  heading: text(60),
});

/**
 * `view.cv`. Name, role and tagline come from the profile, the contact line
 * from `links`, the experience list from `timeline_entries`.
 */
export const viewCvSchema = z.strictObject({
  title: text(40),
  download: text(40),
  print: text(40),
  contact: text(40),
  experience: text(40),
  results: factListSchema,
  projects: factListSchema,
});

/** `view.contact`. The cards come from `links`. */
export const viewContactSchema = z.strictObject({
  title: text(40),
  heading: text(60),
  lead: text(300),
  readCv: text(60),
});

/** `friendDoor`: the Sealed Door room and the sealed folder behind it. */
export const friendDoorSchema = z.strictObject({
  room: z.strictObject({
    name: text(60),
    summary: text(120),
    metric: text(40),
  }),
  title: text(40),
  heading: text(80),
  lead: text(300),
  passwordLabel: text(30),
  error: text(300),
  speak: text(30),
  push: text(40),
  /**
   * Accepted answers, lower case (case-insensitive, surrounding spaces and a
   * trailing `.` or `!` allowed).
   */
  passwords: z
    .array(
      z
        .string()
        .min(1)
        .max(30)
        .regex(/^[\p{Ll}\p{N}]+$/u),
    )
    .min(1)
    .max(6),
  inside: z.strictObject({
    heading: text(60),
    lead: text(300),
    files: z
      .array(
        z.strictObject({
          target: viewIdSchema,
          name: text(60),
          note: text(120),
        }),
      )
      .min(1)
      .max(6),
  }),
});
