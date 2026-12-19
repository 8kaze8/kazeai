// node cdp-shot.mjs <url> <out.png> <w> <h> <mobile> [waitMs] [evalAfter]
import { spawn } from "node:child_process"; import { writeFileSync } from "node:fs";
const [url, out, w, h, mob, wait = "4000", js = ""] = process.argv.slice(2);
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; const port = 9900 + Math.floor(Math.random() * 90);
const p = spawn(CH, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${process.env.PROF ?? (await import("node:fs")).mkdtempSync((await import("node:path")).join((await import("node:os")).tmpdir(), "kos-cdp-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 40; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page").webSocketDebuggerUrl; break; } catch { await sleep(250); } }
const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: mob === "1" });
await send("Page.navigate", { url }); await sleep(+wait);
if (js) { const r = await send("Runtime.evaluate", { expression: js, returnByValue: true, awaitPromise: true }); console.log("eval:", JSON.stringify(r.result?.value)); await sleep(1500); }
const m = await send("Runtime.evaluate", { expression: "JSON.stringify({vw:innerWidth,sw:document.documentElement.scrollWidth})", returnByValue: true }); console.log("metrics:", m.result.value);
const shot = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(out, Buffer.from(shot.data, "base64"));
logs.forEach((l) => console.log(l)); console.log("exceptions:", logs.length); sock.close(); p.kill();
