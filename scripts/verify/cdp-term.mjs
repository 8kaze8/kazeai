// node cdp-term.mjs <url> <outprefix> <w> <h> <mobile> cmd1 cmd2 ...
import { spawn } from "node:child_process"; import { writeFileSync } from "node:fs";
const [url, out, w, h, mob, ...cmds] = process.argv.slice(2);
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; const port = 9400 + Math.floor(Math.random() * 500);
const p = spawn(CH, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${process.env.PROF ?? (await import("node:fs")).mkdtempSync((await import("node:path")).join((await import("node:os")).tmpdir(), "kos-cdp-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 40; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page").webSocketDebuggerUrl; break; } catch { await sleep(250); } }
const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push("ERR " + JSON.stringify(m.params.args.map((a) => a.value ?? a.description)).slice(0, 300)); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: mob === "1" });
await send("Page.navigate", { url }); await sleep(3500);
console.log("open terminal:", await ev(`(()=>{try{KOS.open('terminal');return 'opened'}catch(e){return 'ERR '+e.message}})()`));
await sleep(1200);
for (const c of cmds) {
  const f = await ev(`(()=>{const i=[...document.querySelectorAll('input,textarea,[contenteditable=true]')].find(e=>e.id==='cmd');if(!i)return 'no input';i.focus();return i.tagName})()`);
  await send("Input.insertText", { text: c });
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await sleep(+(process.env.WAIT||3000));
  const shot = await send("Page.captureScreenshot", { format: "png" }); const fn = `${out}-${c.replace(/\W+/g, "_")}.png`;
  writeFileSync(fn, Buffer.from(shot.data, "base64")); console.log(`cmd "${c}" (input ${f}) -> ${fn.split("/").pop()}`);
  
}
logs.forEach((l) => console.log(l)); sock.close(); p.kill();
