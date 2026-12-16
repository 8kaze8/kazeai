import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import questsSeed from "../../../../supabase/seed/quests.json";
import { CONTENT_LOCALES } from "@/content/common";
import { questSeedSchema } from "@/content/seed";
import type { ProseLabels } from "@/server/markdown/enhance";
import { processMarkdown } from "@/server/markdown/pipeline";
import { toReact } from "@/server/markdown/render";
import { questComponents } from "./body";

const labels: ProseLabels = {
  run: "Run",
  coat: "Coat",
  chart: { label: "As", table: "Table", bars: "Bars", caption: "Sizes" },
};

const quests = questsSeed.map((q) => questSeedSchema.parse(q));

async function render(bodyMd: string) {
  const r = await processMarkdown(bodyMd, { locale: "en", labels });
  return renderToStaticMarkup(<>{toReact(r.tree, questComponents)}</>);
}

describe("quest body", () => {
  it("renders every seed body as the paragraphs it showed before", async () => {
    let n = 0;
    for (const q of quests) {
      for (const locale of CONTENT_LOCALES) {
        const t = q.translations[locale];
        if (!t) continue;
        // What the page printed before markdown: one lead per paragraph.
        const before = renderToStaticMarkup(
          <section>
            {t.bodyMd.split(/\n{2,}/).map((p) => (
              <p key={p} className="lead">
                {p}
              </p>
            ))}
          </section>,
        );
        expect(await render(t.bodyMd), `${q.key} ${locale}`).toBe(before);
        n++;
      }
    }
    expect(n).toBe(30);
  });

  it("renders markdown instead of printing it", async () => {
    const out = await render(
      "**37M users**, [kitUP](https://kitup.app) and\n\n- a list",
    );
    expect(out).toContain('<p class="lead"><strong>37M users</strong>');
    expect(out).toContain('<a href="https://kitup.app" target="_blank"');
    expect(out).toContain("<ul>\n<li>a list</li>\n</ul>");
    expect(out).not.toMatch(/\*\*|\]\(/);
  });
});
