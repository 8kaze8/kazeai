import { z } from "zod";
import { keySchema, safeUrlSchema, template, text } from "@/content/common";

/**
 * One stop of Alba's tour (and one item of /start). `href` opens a window
 * (a locale-less path); `floor` moves the lift; `action` opens a tool
 * window with no route. Lines may use {others} (quests besides the shown
 * one) and {loot} (how many things there are to find).
 */
const stopSchema = z.strictObject({
  id: keySchema,
  title: text(60),
  line: text(200),
  href: safeUrlSchema.nullable(),
  floor: z.enum(["roof", "desk", "dungeon", "lab"]).nullable(),
  action: z.enum(["none", "terminal", "toys", "adforge"]),
});
export type TourStop = z.infer<typeof stopSchema>;

/**
 * `tour`: Alba's guided tour and the /start page, from one stop list.
 * Research (2026-12): opt-in tours finish 2–3× more often than pushed
 * ones; 4–6 short stops; never ask again after a no.
 */
export const tourSchema = z.strictObject({
  offer: z.strictObject({ text: text(120), yes: text(30), no: text(30) }),
  progress: template("n", "total"),
  next: text(20),
  back: text(20),
  skip: text(20),
  finish: text(20),
  label: text(60),
  stops: z.array(stopSchema).min(3).max(8),
  bonus: z.strictObject({
    offer: text(160),
    yes: text(30),
    no: text(30),
    stops: z.array(stopSchema).min(1).max(5),
  }),
  done: text(200),
  restart: text(30),
  /** The terminal's `tour` line in help and the slash palette. */
  command: text(80),
  start: z.strictObject({
    title: text(60),
    lead: text(300),
    stopsHeading: text(80),
    bonusHeading: text(80),
    open: text(30),
  }),
});
