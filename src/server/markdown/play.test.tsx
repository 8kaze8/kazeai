import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import posts from "../../../supabase/seed/posts.json";
import {
  mixed,
  PLAY_KINDS,
  type PlayGame,
} from "@/features/research/model/play";
import { processMarkdown } from "./pipeline";
import { plainMarkdown } from "./plain";
import { toReact, type DirectiveComponents } from "./render";

const labels = {
  run: "",
  coat: "",
  chart: { label: "", table: "", bars: "", caption: "" },
};
const none = ({ children }: { children?: ReactNode }) => <>{children}</>;

async function games(md: string, locale: "en" | "tr" = "en") {
  const found: PlayGame[] = [];
  const components: DirectiveComponents = {
    "kos-cmd": none,
    "kos-alba": none,
    "kos-chart": none,
    "kos-without-ai": ({ children }: { children?: ReactNode }) => (
      <div>{children}</div>
    ),
    "kos-play": ({ game, children }: { game: string; children: ReactNode }) => {
      found.push(JSON.parse(game) as PlayGame);
      return <figure>{children}</figure>;
    },
  };
  const { tree } = await processMarkdown(md, { locale, labels });
  return { html: renderToStaticMarkup(toReact(tree, components)), found };
}

describe(":::play", () => {
  it("spot: reads the right one and keeps the answers as text", async () => {
    const { found, html } = await games(
      ':::play{kind=spot ask="Which?"}\n- [ ] A\n\n  No.\n- [x] B\n\n  Because.\n:::',
    );
    expect(found).toEqual([
      {
        kind: "spot",
        items: [
          { label: "A", why: "No.", right: false },
          { label: "B", why: "Because.", right: true },
        ],
      },
    ]);
    expect(html).toContain("✓");
    expect(html).toContain("Because.");
    expect(html).not.toContain("<input");
  });

  it("sort: bins with their cards", async () => {
    const { found } = await games(
      ':::play{kind=sort ask="Where?"}\n- Stop\n  - A\n\n    Why A.\n- Go\n  - B\n\n    Why B.\n:::',
    );
    expect(found).toEqual([
      {
        kind: "sort",
        bins: ["Stop", "Go"],
        items: [
          { label: "A", why: "Why A.", bin: 0 },
          { label: "B", why: "Why B.", bin: 1 },
        ],
      },
    ]);
  });

  it("fit and tally read their labels and numbers", async () => {
    const fit = await games(
      ':::play{kind=fit ask="Fit"}\n- EN: Buy now\n- DE: Jetzt kaufen\n:::',
    );
    expect(fit.found[0]).toEqual({
      kind: "fit",
      items: [
        { label: "EN", text: "Buy now" },
        { label: "DE", text: "Jetzt kaufen" },
      ],
    });
    const tally = await games(
      ':::play{kind=tally ask="Add"}\n| Step | X | Y |\n|---|---|---|\n| One | 1 | 0 |\n:::',
    );
    expect(tally.found[0]).toEqual({
      kind: "tally",
      units: ["X", "Y"],
      rows: [{ label: "One", add: [1, 0] }],
    });
  });

  it("stays text when the kind or the shape is wrong", async () => {
    const bad = [
      ':::play{kind=race ask="?"}\n- [x] A\n\n  B\n:::',
      ':::play{kind=spot ask="?"}\n- [ ] A\n\n  B\n- [ ] C\n\n  D\n:::',
      ":::play{kind=order}\n1. A\n\n   B\n2. C\n\n   D\n:::",
    ];
    for (const md of bad) expect((await games(md)).found).toEqual([]);
  });

  it("the markdown twin keeps the question and the answers", () => {
    expect(
      plainMarkdown(
        ':::play{kind=spot ask="Which?"}\n- [x] A\n\n  Yes.\n- [ ] B\n\n  No.\n:::',
        { site: "https://kazeai.dev" },
      ),
    ).toBe("Which?\n\n- [x] A\n\n  Yes.\n- [ ] B\n\n  No.");
  });

  it("mixes without losing or repeating a card", () => {
    for (let n = 3; n < 9; n++) {
      const m = mixed(n);
      expect(m).not.toEqual(m.toSorted((a, b) => a - b));
      expect(m.toSorted((a, b) => a - b)).toEqual([...Array(n).keys()]);
    }
  });

  const played = posts.filter((p) =>
    p.translations.en.bodyMd.includes(":::play{"),
  );
  it.each(played.map((p) => [p.key, p] as const))(
    "%s: one game, the same in both languages",
    async (_, p) => {
      const en = (await games(p.translations.en.bodyMd, "en")).found;
      const tr = (await games(p.translations.tr.bodyMd, "tr")).found;
      expect(en).toHaveLength(1);
      expect(tr).toHaveLength(1);
      const shape = (g: PlayGame | undefined) =>
        g?.kind === "tally"
          ? g.rows.map((r) => r.add)
          : g?.items.map((i) =>
              "right" in i ? i.right : "bin" in i ? i.bin : null,
            );
      expect(PLAY_KINDS).toContain(en[0]?.kind);
      expect(tr[0]?.kind).toBe(en[0]?.kind);
      expect(shape(tr[0])).toEqual(shape(en[0]));
    },
  );
});
