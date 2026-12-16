import { describe, expect, it } from "vitest";
import { acceptsPassword } from "@/features/windows/model/door";
import { mealFor } from "../ui/Clock";
import { equivalentPath } from "./routes";

describe("equivalentPath (locale switch)", () => {
  const links = {
    "/research/talking-to-basil": {
      en: "/research/talking-to-basil",
      tr: "/research/basil-ile-konusmak",
    },
    "/research/only-english": { en: "/research/only-english" },
    "/quests/only-english": { en: "/quests/only-english" },
  };
  it("follows per-language slugs", () => {
    expect(equivalentPath("/research/talking-to-basil", "tr", links)).toBe(
      "/research/basil-ile-konusmak",
    );
  });
  it("falls back to the section index without a translation", () => {
    expect(equivalentPath("/research/only-english", "tr", links)).toBe(
      "/research",
    );
    expect(equivalentPath("/quests/only-english/", "tr", links)).toBe(
      "/quests",
    );
  });
  it("keeps static paths", () => {
    expect(equivalentPath("/about", "tr", links)).toBe("/about");
    expect(equivalentPath("/", "tr", links)).toBe("/");
  });
});

describe("the sealed door (P-DOOR-02)", () => {
  const pw = ["mellon", "friend", "dost"];
  it("accepts the words, any case, spaces and a trailing . or !", () => {
    for (const v of ["mellon", " MELLON. ", "Friend!", "  friend  ", "DOST"])
      expect(acceptsPassword(v, pw)).toBe(true);
  });
  it("accepts Turkish dotted/dotless capitals", () => {
    expect(acceptsPassword("FRİEND", pw)).toBe(true);
  });
  it("refuses anything else", () => {
    for (const v of ["", "mellon!!", "melon", "friends", "speak friend"])
      expect(acceptsPassword(v, pw)).toBe(false);
  });
});

describe("hobbit time (P-NAV-06)", () => {
  const meals = [
    { before: 6, name: "asleep, obviously" },
    { before: 9, name: "breakfast" },
    { before: 11, name: "second breakfast" },
    { before: 12, name: "elevenses" },
    { before: 15, name: "luncheon" },
    { before: 17, name: "afternoon tea" },
    { before: 20, name: "dinner" },
    { before: 22, name: "supper" },
    { before: 24, name: "one last snack" },
  ];
  it("names the meal for each hour like os.js `meal`", () => {
    const os = (h: number) =>
      h < 6
        ? "asleep, obviously"
        : h < 9
          ? "breakfast"
          : h < 11
            ? "second breakfast"
            : h < 12
              ? "elevenses"
              : h < 15
                ? "luncheon"
                : h < 17
                  ? "afternoon tea"
                  : h < 20
                    ? "dinner"
                    : h < 22
                      ? "supper"
                      : "one last snack";
    for (let h = 0; h < 24; h++) expect(mealFor(h, meals)).toBe(os(h));
  });
});
