#!/usr/bin/env node
// SEO check: crawls the sitemap of a deployment and checks every page.
//
//   node scripts/seo-check.mjs http://localhost:3231        local prod build
//   node scripts/seo-check.mjs https://kazeai.dev           production
//   node scripts/seo-check.mjs https://<preview>.vercel.app --vercel
//
// `--vercel` fetches through `vercel curl` (Deployment Protection bypass via
// the linked project; run `vercel link` once). Without it, a bypass secret
// in VERCEL_PROTECTION_BYPASS is sent as `x-vercel-protection-bypass`.
//
// Per page: 200; <title> present and ≤ 60 chars; meta description present
// and ≤ 160; canonical = the page itself; exactly one <h1>; hreflang
// includes the page's own language and x-default, and every alternate links
// back with the same set (reciprocal); og:image answers 200 image/png at
// 1200×630; every JSON-LD block parses and its WebPage name is the title.
// Site: robots.txt names the sitemap, junk URLs answer 404, each language's
// RSS feed is RSS 2.0. Duplicate titles/descriptions are warnings.
//
// Sitemap URLs are absolute production URLs; each one is fetched from the
// given base instead (same path), so a local or preview build is checked,
// not the live site. Exit code 1 on any failure.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const args = process.argv.slice(2);
const viaVercel = args.includes("--vercel");
const BASE = (
  args.find((a) => !a.startsWith("--")) ?? "http://localhost:3231"
).replace(/\/+$/, "");
const UA = "Mozilla/5.0 (compatible; kazeos-seo-check/1.0)";
const LIMITS = { title: 60, description: 160 };

/** { status, type, body: Buffer } for a path on BASE (no redirects). */
async function get(path) {
  if (viaVercel) {
    const { stdout } = await run(
      "vercel",
      ["curl", path, "--deployment", BASE, "--", "--silent", "--include"],
      { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 },
    );
    const split = stdout.indexOf("\r\n\r\n");
    const head = stdout.subarray(0, split).toString("latin1");
    const status = Number(/^HTTP\/[\d.]+ (\d{3})/.exec(head)?.[1] ?? 0);
    const type = /^content-type:\s*(.+)$/im.exec(head)?.[1]?.trim() ?? "";
    return { status, type, body: stdout.subarray(split + 4) };
  }
  const headers = { "User-Agent": UA };
  if (process.env.VERCEL_PROTECTION_BYPASS) {
    headers["x-vercel-protection-bypass"] =
      process.env.VERCEL_PROTECTION_BYPASS;
  }
  const res = await fetch(`${BASE}${path}`, {
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });
  return {
    status: res.status,
    type: res.headers.get("content-type") ?? "",
    body: Buffer.from(await res.arrayBuffer()),
  };
}

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Path (+ query) of an absolute or relative URL; "/" for the root. */
const pathOf = (u) => {
  const url = new URL(u, "https://x.invalid");
  return (url.pathname.replace(/\/+$/, "") || "/") + url.search;
};

/** All attributes of each matching tag, lower-cased names. */
function tags(html, name) {
  const out = [];
  for (const m of html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "gi"))) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)="([^"]*)"/g)) {
      attrs[a[1].toLowerCase()] = decode(a[2]);
    }
    out.push(attrs);
  }
  return out;
}

function parsePage(html) {
  // Scripts hold the RSC payload; nothing in them is markup.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const head = html.slice(0, html.indexOf("</head>") + 1 || undefined);
  const meta = tags(head, "meta");
  const links = tags(head, "link");
  const title = /<title>([\s\S]*?)<\/title>/.exec(head)?.[1];
  return {
    title: title === undefined ? undefined : decode(title),
    description: meta.find((m) => m.name === "description")?.content,
    canonical: links.find((l) => l.rel === "canonical")?.href,
    hreflang: Object.fromEntries(
      links
        .filter((l) => l.rel === "alternate" && l.hreflang)
        .map((l) => [l.hreflang, pathOf(l.href)]),
    ),
    ogImage: meta.find((m) => m.property === "og:image")?.content,
    h1: (markup.match(/<h1[\s>]/gi) ?? []).length,
    jsonLd: [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
    ].map((m) => m[1]),
    robots: meta.find((m) => m.name === "robots")?.content,
  };
}

/** Width/height from a PNG's IHDR chunk. */
function pngSize(buf) {
  const sig = "89504e470d0a1a0a";
  if (buf.subarray(0, 8).toString("hex") !== sig) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const failures = [];
const warnings = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

// ── sitemap ────────────────────────────────────────────────────────────
const sm = await get("/sitemap.xml");
if (sm.status !== 200) {
  console.error(`sitemap.xml → ${sm.status}`);
  process.exit(1);
}
const smXml = sm.body.toString("utf8");
const pages = [...smXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  pathOf(decode(m[1])),
);
if (pages.length === 0) {
  console.error("sitemap.xml lists no URLs");
  process.exit(1);
}
for (const m of smXml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
  if (Number.isNaN(Date.parse(m[1]))) fail("sitemap", `bad lastmod ${m[1]}`);
}

// ── pages ──────────────────────────────────────────────────────────────
const parsed = new Map();
async function page(path) {
  if (!parsed.has(path)) {
    parsed.set(
      path,
      get(path).then((r) => ({
        status: r.status,
        ...parsePage(r.body.toString("utf8")),
      })),
    );
  }
  return parsed.get(path);
}

const ogChecked = new Map();
async function checkOg(where, url) {
  const path = pathOf(url);
  if (!ogChecked.has(path)) {
    ogChecked.set(
      path,
      get(path).then((r) => {
        const problems = [];
        if (r.status !== 200) problems.push(`og:image ${path} → ${r.status}`);
        if (!r.type.startsWith("image/png")) {
          problems.push(`og:image ${path} is "${r.type}", not image/png`);
        }
        const size = pngSize(r.body);
        if (!size || size.w !== 1200 || size.h !== 630) {
          problems.push(`og:image ${path} is ${size?.w}×${size?.h}`);
        }
        if (r.body.length > 300 * 1024) {
          problems.push(`og:image ${path} is ${r.body.length} bytes`);
        }
        return { problems, bytes: r.body.length };
      }),
    );
  }
  const { problems } = await ogChecked.get(path);
  for (const p of problems) fail(where, p);
}

const rows = [];
for (const path of pages) {
  const p = await page(path);
  rows.push({ path, ...p });
  if (p.status !== 200) {
    fail(path, `status ${p.status} (listed in the sitemap)`);
    continue;
  }
  if (!p.title) fail(path, "no <title>");
  else if (p.title.length > LIMITS.title) {
    fail(path, `title is ${p.title.length} chars: "${p.title}"`);
  }
  if (!p.description) fail(path, "no meta description");
  else if (p.description.length > LIMITS.description) {
    fail(path, `description is ${p.description.length} chars`);
  }
  if (!p.canonical) fail(path, "no canonical");
  else if (pathOf(p.canonical) !== path) {
    fail(path, `canonical points at ${p.canonical}`);
  }
  if (p.robots && /noindex/i.test(p.robots)) fail(path, "robots noindex");
  if (p.h1 !== 1) fail(path, `${p.h1} <h1> elements`);

  const own = Object.entries(p.hreflang).find(([, v]) => v === path);
  if (!own) fail(path, "hreflang does not list the page itself");
  if (!p.hreflang["x-default"]) fail(path, "hreflang has no x-default");
  for (const [lang, alt] of Object.entries(p.hreflang)) {
    if (lang === "x-default" || alt === path) continue;
    const other = await page(alt);
    if (other.status !== 200) {
      fail(path, `hreflang ${lang} → ${alt} answers ${other.status}`);
      continue;
    }
    const a = JSON.stringify(Object.entries(other.hreflang).sort());
    const b = JSON.stringify(Object.entries(p.hreflang).sort());
    if (a !== b) fail(path, `hreflang not reciprocal with ${alt}`);
  }

  if (!p.ogImage) fail(path, "no og:image");
  else await checkOg(path, p.ogImage);

  if (p.jsonLd.length === 0) fail(path, "no JSON-LD");
  for (const block of p.jsonLd) {
    let data;
    try {
      data = JSON.parse(block);
    } catch (e) {
      fail(path, `JSON-LD does not parse: ${e.message}`);
      continue;
    }
    const nodes = Array.isArray(data["@graph"]) ? data["@graph"] : [data];
    const webPage = nodes.find((n) => n["@id"]?.endsWith("#page"));
    if (!webPage) fail(path, "JSON-LD has no page node");
    else if (webPage.name !== p.title) {
      fail(path, `JSON-LD page name "${webPage.name}" ≠ title`);
    }
    for (const n of nodes) {
      if (["FAQPage", "HowTo"].includes(n["@type"])) {
        fail(path, `JSON-LD has ${n["@type"]}`);
      }
    }
  }
}

// ── duplicates within one language (warnings) ──────────────────────────
// (A quest called "LeanBot" is "LeanBot" in every language.)
for (const field of ["title", "description"]) {
  const seen = new Map();
  for (const r of rows) {
    if (!r[field]) continue;
    const key = `${r.path.split("/")[1]}\n${r[field]}`;
    seen.set(key, [...(seen.get(key) ?? []), r.path]);
  }
  for (const [key, where] of seen) {
    if (where.length > 1) {
      const value = key.split("\n")[1];
      warnings.push(
        `duplicate ${field} on ${where.length} pages (${where.join(", ")}): "${value.slice(0, 60)}"`,
      );
    }
  }
}

// ── site-wide ──────────────────────────────────────────────────────────
const robots = await get("/robots.txt");
const robotsTxt = robots.body.toString("utf8");
if (robots.status !== 200) fail("/robots.txt", `status ${robots.status}`);
if (!/^Sitemap: \S+\/sitemap\.xml$/m.test(robotsTxt)) {
  fail("/robots.txt", "no Sitemap line");
}
if (!/^Disallow: \/admin$/m.test(robotsTxt)) {
  fail("/robots.txt", "/admin is not disallowed");
}

const junk = `zz-${Date.now().toString(36)}`;
for (const path of [
  `/en/${junk}`,
  `/tr/${junk}/deeper`,
  `/en/quests/${junk}`,
  `/tr/research/${junk}`,
  `/en/og/quests/${junk}`,
  `/${junk}.php`,
]) {
  const r = await get(path);
  if (r.status !== 404) fail(path, `junk URL answers ${r.status}, not 404`);
}
// A language-less path is sent to a language first (307), then 404s.
{
  const path = `/${junk}`;
  const r = await get(path);
  const to = r.status === 307 ? `/en/${junk}` : null;
  const final = to ? await get(to) : r;
  if (r.status !== 307 || final.status !== 404) {
    fail(path, `junk URL answers ${r.status} → ${final.status}, not 307 → 404`);
  }
}

const locales = [...new Set(pages.map((p) => p.split("/")[1]))];
for (const l of locales) {
  const path = `/${l}/research/feed.xml`;
  const r = await get(path);
  const xml = r.body.toString("utf8");
  if (r.status !== 200) fail(path, `status ${r.status}`);
  else if (!/^application\/rss\+xml/.test(r.type)) {
    fail(path, `content-type ${r.type}`);
  } else if (
    !/<rss version="2\.0"[\s\S]*<channel>[\s\S]*<\/channel>\s*<\/rss>\s*$/.test(
      xml,
    )
  ) {
    fail(path, "not an RSS 2.0 document");
  }
}

// ── report ─────────────────────────────────────────────────────────────
const col = (s, n) =>
  String(s ?? "")
    .padEnd(n)
    .slice(0, n);
console.log(
  `${col("path", 46)}${col("st", 4)}${col("h1", 3)}${col("tl", 4)}${col("dl", 4)}title`,
);
for (const r of rows) {
  console.log(
    `${col(r.path, 46)}${col(r.status, 4)}${col(r.h1, 3)}${col(r.title?.length, 4)}${col(r.description?.length, 4)}${col(r.title, 60)}`,
  );
}
const og = await Promise.all([...ogChecked.values()]);
const ogBytes = og.map((o) => o.bytes);
console.log(
  `\n${rows.length} pages, ${og.length} OG images (${Math.round(Math.min(...ogBytes) / 1024)}–${Math.round(Math.max(...ogBytes) / 1024)} KB)`,
);
for (const w of warnings) console.log(`  warning: ${w}`);
if (failures.length) {
  console.log(`\n${failures.length} problem(s):`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exitCode = 1;
} else {
  console.log("✓ all checks passed");
}
