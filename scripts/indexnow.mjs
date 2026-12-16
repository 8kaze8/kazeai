#!/usr/bin/env node
// IndexNow: tells Bing (and through it ChatGPT search, Copilot), Yandex,
// Seznam, Naver and Yep that pages changed. Run by hand after a deploy.
//
//   INDEXNOW_KEY=<key> node scripts/indexnow.mjs              every sitemap URL
//   INDEXNOW_KEY=<key> node scripts/indexnow.mjs /en/research/x /tr/…
//   … --dry-run                                               print, do not send
//
// Google does not take part in IndexNow (use Search Console); Claude's
// search runs on Brave (search.brave.com/submit-url).
//
// The key proves ownership by being served from the site itself:
// `public/<key>.txt` contains exactly the key. It is public by design
// (anyone who knows it can only ping OUR URLs). The key is passed in
// INDEXNOW_KEY so a rotated key is a new file plus a new env value; the
// script refuses to run unless the file exists locally AND is live.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazeai.dev").replace(
  /\/+$/,
  "",
);
const ENDPOINT = "https://api.indexnow.org/IndexNow";
const UA = "Mozilla/5.0 (compatible; kazeos-indexnow/1.0)";
const dryRun = process.argv.includes("--dry-run");
const paths = process.argv.slice(2).filter((a) => !a.startsWith("--"));

const key = process.env.INDEXNOW_KEY?.trim() ?? "";
if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  console.error(
    "INDEXNOW_KEY is missing or malformed (8–128 of a-z, A-Z, 0-9, -).\n" +
      "It must match the name of public/<key>.txt.",
  );
  process.exit(1);
}

const file = path.join(import.meta.dirname, "..", "public", `${key}.txt`);
if (!existsSync(file) || readFileSync(file, "utf8").trim() !== key) {
  console.error(`public/${key}.txt is missing or does not contain the key.`);
  process.exit(1);
}

const get = (url) =>
  fetch(url, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(20_000),
  });

// The engine checks the key file before accepting anything, and does not
// say why when it fails: check it first.
const keyLocation = `${SITE}/${key}.txt`;
const live = await get(keyLocation);
const body = live.ok ? (await live.text()).trim() : "";
if (body !== key) {
  console.error(
    `${keyLocation} → ${live.status} "${body.slice(0, 40)}": the key file is ` +
      "not live yet (deploy first).",
  );
  process.exit(1);
}

async function sitemapUrls() {
  const res = await get(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap.xml → ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    m[1].replace(/&amp;/g, "&"),
  );
}

const urlList = paths.length
  ? paths.map((p) => new URL(p, SITE).toString())
  : await sitemapUrls();
const host = new URL(SITE).host;
const foreign = urlList.filter((u) => new URL(u).host !== host);
if (foreign.length) {
  console.error(`URLs outside ${host}:\n  ${foreign.join("\n  ")}`);
  process.exit(1);
}
if (urlList.length === 0) {
  console.error("Nothing to submit.");
  process.exit(1);
}

console.log(`${host}: ${urlList.length} URL(s)`);
for (const u of urlList) console.log(`  ${u}`);
if (dryRun) {
  console.log("dry run: nothing sent");
  process.exit(0);
}

// IndexNow takes up to 10,000 URLs per request.
const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
  signal: AbortSignal.timeout(30_000),
});
// 200 = accepted, 202 = received, key validation pending. Both are fine.
if (res.status === 200 || res.status === 202) {
  console.log(`✓ accepted (${res.status})`);
} else {
  console.error(`✗ rejected (${res.status}): ${await res.text()}`);
  process.exit(1);
}
