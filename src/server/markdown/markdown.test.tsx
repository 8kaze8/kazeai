import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ContentLocale } from "@/content/common";
import {
  allowedImage,
  chartBars,
  parseAmount,
  storageImagePrefix,
  type ProseLabels,
} from "./enhance";
import { processMarkdown } from "./pipeline";
import { toReact, type DirectiveComponents } from "./render";

const labels: ProseLabels = {
  run: "Run it in the terminal",
  coat: "Show Alba",
  chart: {
    label: "Show sizes as",
    table: "Table",
    bars: "Bars",
    caption: "gzip size in KB, linear scale",
  },
};

type P = Record<string, unknown> & { children?: ReactNode };
const attrs = (p: P) =>
  Object.entries(p)
    .filter(([k]) => k !== "children")
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(" ");

/** Directive elements rendered as visible markers for the assertions. */
const probe: DirectiveComponents = {
  "kos-cmd": (p: P) => (
    <button data-probe={`cmd ${attrs(p)}`}>{p.children}</button>
  ),
  "kos-alba": (p: P) => (
    <span data-probe={`alba ${attrs(p)}`}>{p.children}</span>
  ),
  "kos-without-ai": (p: P) => (
    <div data-probe={`without-ai ${String(p.work ?? "all")}`}>{p.children}</div>
  ),
  "kos-play": (p: P) => (
    <figure data-probe={`play ${attrs(p)}`}>{p.children}</figure>
  ),
  "kos-chart": (p: P) => (
    <figure data-probe={`chart ${attrs(p)}`}>{p.children}</figure>
  ),
};

async function html(md: string, locale: ContentLocale = "en") {
  const r = await processMarkdown(md, {
    locale,
    labels,
    origin: { href: "/en/research/x", title: "X" },
  });
  return { ...r, html: renderToStaticMarkup(<>{toReact(r.tree, probe)}</>) };
}

describe("directives", () => {
  it(":cmd becomes a runnable command with its labels", async () => {
    const { html: out } = await html("Type :cmd[neofetch] now.");
    expect(out).toContain(
      '<button data-probe="cmd cmd=neofetch title=Run it in the terminal href=/en/research/x origin=X">neofetch</button>',
    );
  });

  it(":cmd keeps pipes and the palette slash", async () => {
    const { html: out } = await html(":cmd[figlet hi | lolcat] and :cmd[/]");
    expect(out).toContain('data-probe="cmd cmd=figlet hi | lolcat');
    expect(out).toContain('data-probe="cmd cmd=/ ');
  });

  it(":::pick turns each list item into a native disclosure", async () => {
    const { html: out } = await html(
      ":::pick\n- One\n\n  First answer.\n- Two\n\n  Second answer.\n:::",
    );
    expect(out.replace(/\n/g, "")).toContain(
      "<ul><li><details><summary>One</summary><p>First answer.</p></details></li><li><details><summary>Two</summary><p>Second answer.</p></details></li></ul>",
    );
    expect(out).not.toMatch(/kos-pick|:::/);
  });

  it(":::pick without answers stays the text it was written as", async () => {
    const { html: out } = await html(":::pick\n- One\n- Two\n:::");
    expect(out).not.toContain("<details");
    expect(out).toContain("One");
  });

  it(":::without-ai wraps its text, ::without-ai stands alone", async () => {
    const { html: out } = await html(
      ":::without-ai{work=film}\nThe film.\n:::\n\n::without-ai\n\n:::without-ai{work=nope}\nPlain.\n:::",
    );
    expect(out).toContain('data-probe="without-ai film"><p>The film.</p>');
    expect(out).toContain('data-probe="without-ai all"');
    expect(out).toContain(":::without-ai{work=nope}");
  });

  it(":alba carries the coat and the optional last word", async () => {
    const { html: out } = await html(
      'She is :alba["a black cat."]{coat=black say="No."} and **:alba[a tabby]{coat=tabby}**.',
    );
    expect(out).toContain(
      '<span data-probe="alba coat=black say=No. title=Show Alba">&quot;a black cat.&quot;</span>',
    );
    expect(out).toContain(
      '<strong><span data-probe="alba coat=tabby title=Show Alba">a tabby</span></strong>',
    );
  });

  it(":::chart wraps its table and draws the bars", async () => {
    const md = [
      ':::chart{caption="Sizes"}',
      "| Library | gzip | For |",
      "|---|---|---|",
      "| three.js | 181 KB | 3D |",
      "| + r3f | +56 KB | bindings |",
      "| Rapier | 1,253 KB | heavy |",
      ":::",
    ].join("\n");
    const { html: out } = await html(md);
    expect(out).toContain(
      '<figure data-probe="chart label=Show sizes as table=Table bars=Bars">',
    );
    expect(out).toContain('<th scope="row">three.js</th>');
    expect(out).toContain('<th scope="col">Library</th>');
    expect(out).toContain('<div class="bars"><p>Sizes</p>');
    expect(out).toContain('<div title="3D"><span>three.js</span>');
    // +56 stacks on the previous row: a dotted base 181 wide
    expect(out).toContain(`<u style="width:${(181 / 1253) * 100}`.slice(0, 22));
    expect(out).toContain("<em>1,253 KB</em>");
  });

  it("a chart whose table has no numbers stays a plain table", async () => {
    const md = ":::chart\n| a | b |\n|---|---|\n| x | none |\n:::";
    const { html: out } = await html(md);
    expect(out).not.toContain("data-probe");
    expect(out).toContain("<table>");
  });

  it("unknown or malformed directives render as the text they were", async () => {
    const cases: [string, string][] = [
      ["Say :hello[world]{x=1} now", "Say :hello[world]{x=1} now"],
      ["Note:this stays", "Note:this stays"],
      [":cmd[ls]{loud=yes}", ":cmd[ls]{loud=yes}"],
      [":alba[cat]{coat=purple}", ":alba[cat]{coat=purple}"],
      [":alba[cat]", ":alba[cat]"],
      ["::cmd[ls]", "::cmd[ls]"],
    ];
    for (const [md, text] of cases) {
      const { html: out } = await html(md);
      expect(out, md).toBe(`<section><p>${text}</p></section>`);
    }
    const box = await html(":::warning\n**bold** text\n:::");
    expect(box.html).toBe(
      "<section><p>:::warning\n**bold** text\n:::</p></section>",
    );
    expect(box.html).not.toContain("<strong>");
  });

  it("footnotes stay plain text", async () => {
    const { html: out } = await html("A claim[^1].\n\n[^1]: The source.");
    expect(out).toContain("A claim[^1].");
    expect(out).toContain("<p>[^1]: The source.</p>");
    expect(out).not.toContain("<sup");
  });

  it("footnotes stay plain text inside lists and quotes too", async () => {
    const r = await html(
      "- a claim[^n]\n\n> quoted[^q]\n\n[^n]: Note.\n\n[^q]: Quote note.",
    );
    expect(r.html).toContain("<li>a claim[^n]</li>");
    expect(r.html).toContain("quoted[^q]");
    expect(r.html).toContain("<p>[^n]: Note.</p>");
    expect(r.html).not.toMatch(/<sup|footnote|user-content|<h2/i);
    expect(r.toc).toEqual([]);
  });
});

describe("sanitizer", () => {
  it("drops raw HTML, scripts, iframes and event handlers", async () => {
    const { html: out } = await html(
      [
        "<script>alert(1)</script>",
        "",
        '<iframe src="https://evil.test"></iframe>',
        "",
        'Hi <img src=x onerror="alert(1)"> <a href="#" onclick="alert(1)">x</a>',
        "",
        '<div style="color:red" class="x">styled</div>',
      ].join("\n"),
    );
    expect(out).not.toMatch(
      /<script|<iframe|<img|onerror|onclick|<div|style=|class=/,
    );
    expect(out).not.toContain("alert(1)");
  });

  it("removes javascript:, data: and vbscript: URLs", async () => {
    const { html: out } = await html(
      "[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](vbscript:x) ![d](data:image/png;base64,AAAA) ![e](javascript:alert(1))",
    );
    expect(out).not.toMatch(/javascript:|vbscript:|data:/i);
    expect(out).toContain("<a>a</a>");
    // An image without a usable source is its alt text.
    expect(out).not.toContain("<img");
    expect(out).toContain("<a>c</a> d e</p>");
  });

  it("drops links browsers would resolve off-site (//, /\\, \\\\)", async () => {
    const { html: out } = await html(
      "[a](//evil.example) [b](/\\evil.example) [c](\\\\evil.example) [d](/quests)",
    );
    // `//host` loses its href; a backslash is percent-encoded (`/%5C…`),
    // which browsers keep on this site.
    expect(out).not.toMatch(/href="[/\\]{2}/);
    expect(out).toContain("<a>a</a>");
    expect(out).toContain('<a href="/quests">d</a>');
  });

  it("keeps safe links; external ones open in a new tab", async () => {
    const { html: out } = await html(
      "[site](https://kazeai.dev) [mail](mailto:hey@kazeai.dev) [here](/en/cv) [top](#x)",
    );
    expect(out).toContain(
      '<a href="https://kazeai.dev" target="_blank" rel="noopener noreferrer">site</a>',
    );
    expect(out).toContain('<a href="mailto:hey@kazeai.dev">mail</a>');
    expect(out).toContain('<a href="/en/cv">here</a>');
    expect(out).toContain('<a href="#s-x">top</a>');
  });

  it("a directive cannot smuggle attributes or markup", async () => {
    const { html: out } = await html(
      ':alba[<b onclick=x>hi</b>]{coat=black say="<img src=x onerror=y>"}',
    );
    // Raw HTML in the label is dropped; the attribute stays inert text.
    expect(out).toContain('title=Show Alba">hi</span>');
    expect(out).not.toMatch(/<b[ >]|<img /);
    expect(out).toContain("say=&lt;img src=x onerror=y&gt;");
  });

  it("points in-page links at the prefixed ids", async () => {
    const { html: out } = await html(
      "## The brief\n\nSee [the brief](#the-brief) or [İlk](#ilk-adım).\n\n## İlk adım",
    );
    expect(out).toContain('<h2 id="s-the-brief"');
    expect(out).toContain('<a href="#s-the-brief">the brief</a>');
    expect(out).toContain('<h2 id="s-ilk-adım"');
    // The URL is percent-encoded; the browser decodes it to match the id.
    expect(out).toContain(
      `<a href="#s-${encodeURIComponent("ilk-adım")}">İlk</a>`,
    );
    // A bare `#` is not a section link.
    expect((await html("[x](#)")).html).toContain('<a href="#">x</a>');
  });

  it("loads images only from the site and this project's Storage", async () => {
    const storage = "https://proj.supabase.co/storage/v1/object/public/";
    const render = async (src: string) => {
      const r = await processMarkdown(`![alt text](${src})`, {
        locale: "en",
        labels,
        images: [storage],
      });
      return renderToStaticMarkup(<>{toReact(r.tree, probe)}</>);
    };
    for (const ok of [`${storage}media/a.png`, "/images/a.png"]) {
      expect(await render(ok), ok).toContain(
        `<img src="${ok}" alt="alt text" loading="lazy" decoding="async"/>`,
      );
    }
    for (const bad of [
      "http://proj.supabase.co/storage/v1/object/public/media/a.png",
      "https://i.imgur.com/a.png",
      "https://proj.supabase.co/rest/v1/posts",
      `${storage}../../../rest/v1/posts`,
      "https://proj.supabase.co.evil.dev/storage/v1/object/public/a.png",
      "//evil.dev/a.png",
      "a.png",
    ]) {
      const out = await render(bad);
      expect(out, bad).not.toContain("<img");
      expect(out, bad).toContain("alt text");
    }
    // Spellings markdown would percent-encode, judged as a browser would.
    for (const bad of ["/\\evil.dev/a.png", "/\t/evil.dev/a.png"]) {
      expect(allowedImage(bad, [storage]), bad).toBe(false);
    }
    expect(allowedImage("/a.png", [])).toBe(true);
    expect(storageImagePrefix("https://proj.supabase.co/")).toBe(storage);
  });

  it("prefixes ids against DOM clobbering", async () => {
    const { html: out } = await html("## location\n\n### body");
    expect(out).toContain('id="s-location"');
    expect(out).toContain('id="s-body"');
  });
});

describe("contents and sections", () => {
  it("lists every ## chapter with the id its heading gets", async () => {
    const r = await html(
      "Intro.\n\n## The brief: make them laugh\n\nA.\n\n### Detail\n\n## Second *one*\n\nB.",
    );
    expect(r.toc).toEqual([
      {
        id: "s-the-brief-make-them-laugh",
        title: "The brief: make them laugh",
      },
      { id: "s-second-one", title: "Second one" },
    ]);
    expect(r.html).toBe(
      "<section><p>Intro.</p></section>" +
        '<section data-sec="s-the-brief-make-them-laugh"><h2 id="s-the-brief-make-them-laugh" tabindex="-1">The brief: make them laugh</h2><p>A.</p><h3 id="s-detail">Detail</h3></section>' +
        '<section data-sec="s-second-one"><h2 id="s-second-one" tabindex="-1">Second <em>one</em></h2><p>B.</p></section>',
    );
  });

  it("a # heading becomes ## (the page title is the only h1)", async () => {
    const r = await html("# Big");
    expect(r.html).not.toContain("<h1");
    expect(r.toc).toEqual([{ id: "s-big", title: "Big" }]);
  });

  it("keeps Turkish letters in ids", async () => {
    const r = await html('## İlk tartışma: "three.js kullansana"');
    expect(r.toc[0]?.id).toBe("s-ilk-tartışma-threejs-kullansana");
  });

  it("counts words for the reading-time estimate", async () => {
    const r = await html("One two three.\n\n## Four\n\n- five `six`");
    expect(r.words).toBe(6);
  });
});

describe("code", () => {
  it("colours known languages on the server", async () => {
    const { html: out } = await html("```ts\nconst a = 1;\n```");
    expect(out).toMatch(
      /^<section><pre class="shiki" tabindex="0" data-lang="ts"><code>/,
    );
    expect(out).toContain('style="color:#25F4F4"');
  });

  it("leaves other code plain but focusable", async () => {
    const { html: out } = await html("```\nx < y\n```\n\n```brainfuck\n+\n```");
    expect(out).toContain('<pre tabindex="0"><code>x &lt; y\n</code></pre>');
    expect(out).toContain(
      '<pre tabindex="0"><code class="language-brainfuck">',
    );
  });
});

describe("chart numbers", () => {
  it("reads amounts in each language's spelling", () => {
    expect(parseAmount("1,253 KB", "en")).toBe(1253);
    expect(parseAmount("1.253 KB", "tr")).toBe(1253);
    expect(parseAmount("+56 KB", "en")).toBe(56);
    expect(parseAmount("2,5 KB", "tr")).toBe(2.5);
    expect(parseAmount("n/a", "en")).toBeNaN();
  });

  it("stacks additive rows on the previous one", () => {
    const cell = (v: string) => ({
      type: "element" as const,
      tagName: "td",
      properties: {},
      children: [{ type: "text" as const, value: v }],
    });
    const row = (...v: string[]) => ({
      type: "element" as const,
      tagName: "tr",
      properties: {},
      children: v.map(cell),
    });
    const bars = chartBars(
      {
        type: "element",
        tagName: "table",
        properties: {},
        children: [
          {
            type: "element",
            tagName: "tbody",
            properties: {},
            children: [row("a", "10 KB"), row("b", "+5 KB")],
          },
        ],
      },
      "en",
    );
    expect(bars?.map((b) => [b.k, b.at])).toEqual([
      [10, 0],
      [5, 10],
    ]);
  });
});

describe("the seed posts", () => {
  it("every post renders in both languages, with its terminal buttons and chart", async () => {
    const posts = (await import("../../../supabase/seed/posts.json")).default;
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts)
      for (const locale of ["en", "tr"] as const) {
        const at = `${post.key} ${locale}`;
        const md = post.translations[locale]?.bodyMd ?? null;
        expect(md, at).toBeTypeOf("string");
        const r = await html(md ?? "", locale);
        const count = (re: RegExp) => r.html.match(re)?.length ?? 0;
        expect(r.toc.length, at).toBeGreaterThanOrEqual(4);
        expect(count(/data-probe="cmd /g), at).toBeGreaterThanOrEqual(2);
        expect(count(/data-probe="chart /g), at).toBe(1);
        expect(r.html, at).not.toMatch(/:cmd|:alba|:::/);
        expect(r.words, at).toBeGreaterThan(800);
      }
  }, 60_000);
});
