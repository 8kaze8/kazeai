// node scripts/verify/first-load.mjs <url>
// Script bytes on the wire (compressed) before the load event, and in the 5 s
// after it. LIST=1 lists every file with its size and whether it came late.
import { chromium } from "@playwright/test";

const url = process.argv[2];
const browser = await chromium.launch();
const page = await browser.newPage();
const cdp = await page.context().newCDPSession(page);
await cdp.send("Network.enable");
const reqs = new Map();
const list = [];
let loaded = false;
let atLoad = 0;
let total = 0;
cdp.on("Network.responseReceived", (e) =>
  reqs.set(e.requestId, { url: e.response.url, type: e.type }),
);
cdp.on("Network.loadingFinished", (e) => {
  const r = reqs.get(e.requestId);
  if (!r || r.type !== "Script") return;
  total += e.encodedDataLength;
  list.push([r.url.split("/").pop(), e.encodedDataLength, loaded]);
  if (!loaded) atLoad += e.encodedDataLength;
});
page.on("load", () => {
  loaded = true;
});
await page.goto(url, { waitUntil: "load" });
loaded = true;
await page.waitForTimeout(5000);
console.log(
  JSON.stringify({
    atLoadKB: +(atLoad / 1024).toFixed(1),
    totalKB: +(total / 1024).toFixed(1),
    files: list.length,
  }),
);
if (process.env.LIST) list.forEach((l) => console.log(l.join("\t")));
await browser.close();
