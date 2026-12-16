import { describe, expect, it } from "vitest";
import { CREW_START, keepLast, reply, type CrewState } from "./model";

const C = {
  heading: "Text it",
  chatTitle: "Content crew",
  opener: "What are we posting today?",
  commands: {
    idea: "/idea",
    draft: "/draft",
    image: "/image",
    schedule: "/schedule",
  },
  typing: "typing…",
  ideas: [
    { idea: "I1", draft: "D1" },
    { idea: "I2", draft: "D2" },
    { idea: "I3", draft: "D3" },
  ],
  ideaReply: "Idea agent: {text}",
  draftReply: "Writing agent: {text}",
  scheduleReply: "Scheduling agent: Booked.",
  imageLabel: "A generated post image",
  caption: "A toy chat.",
};

const text = (s: CrewState, cmd: "idea" | "draft" | "schedule") => {
  const r = reply(C, s, cmd);
  return { t: r.reply.kind === "text" ? r.reply.text : "", s: r.state };
};

describe("Social Media Agent (P-QS-02/03)", () => {
  it("drafts for the first idea before any /idea", () => {
    expect(text(CREW_START, "draft").t).toBe("Writing agent: D1");
  });
  it("/idea cycles and /draft follows the current idea", () => {
    let s = CREW_START;
    const ideas: string[] = [];
    for (let k = 0; k < 4; k++) {
      const r = text(s, "idea");
      ideas.push(r.t);
      s = r.s;
    }
    expect(ideas).toEqual([
      "Idea agent: I1",
      "Idea agent: I2",
      "Idea agent: I3",
      "Idea agent: I1",
    ]);
    expect(text(s, "draft").t).toBe("Writing agent: D1");
    s = text(s, "idea").s;
    expect(text(s, "draft").t).toBe("Writing agent: D2");
  });
  it("/image is a picture, /schedule books it", () => {
    expect(reply(C, CREW_START, "image").reply).toEqual({ kind: "image" });
    expect(text(CREW_START, "schedule").t).toBe("Scheduling agent: Booked.");
  });
  it("keeps the last seven bubbles", () => {
    const l = keepLast([1, 2, 3, 4, 5, 6], 7, 8);
    expect(l).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });
});
