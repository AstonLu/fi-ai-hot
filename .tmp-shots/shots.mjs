// Temporary: pictures of this branch's pages over the live site's public data. Removed before merge.
import http from "node:http";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { chromium, webkit } from "@playwright/test";
import { POLICY } from "../site/site.ts";
const LIVE = "https://fin-ai.astonlu.com";
const guess = (i) => i.category !== "fin-ai" ? null : /概念驗證|試點|試行|沙盒/.test(i.summary) ? "試辦中" : /採購|徵選|招標|磋商/.test(i.title) ? "規劃中" : /已上線|正式上線|上線/.test(i.title + i.summary) ? "已上線" : null;
const fix = (o) => {
  if (Array.isArray(o)) return o.forEach(fix);
  if (!o || typeof o !== "object") return;
  if (o.cover?.url) { const u = new URL(o.cover.url, LIVE).searchParams.get("u") ?? ""; if (POLICY.notCovers.some((p) => p.test(u))) delete o.cover; }
  if (Array.isArray(o.tags) && "summary" in o) { const s = guess(o); if (s) o.tags.push(s); }
  Object.values(o).forEach(fix);
};
http.createServer(async (req, res) => {
  const r = await fetch(LIVE + req.url, { headers: { accept: req.headers.accept ?? "*/*" } }).catch(() => null);
  if (!r) { res.writeHead(502); return res.end(); }
  let body = Buffer.from(await r.arrayBuffer());
  const type = r.headers.get("content-type") ?? "";
  if (type.includes("json")) { const j = JSON.parse(body); fix(j); body = Buffer.from(JSON.stringify(j)); }
  res.writeHead(r.status, { "content-type": type }); res.end(body);
}).listen(3001);
const web = spawn("node", ["server.ts"], { cwd: "apps/web", env: { ...process.env, NODE_ENV: "production", API_BASE_URL: "http://127.0.0.1:3001", SITE_URL: "http://127.0.0.1:3000" }, stdio: "inherit" });
for (let i = 0; i < 60; i++) { if (await fetch("http://127.0.0.1:3000/").then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
fs.mkdirSync("out", { recursive: true });
const PHONE = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const MAC = { viewport: { width: 1470, height: 832 }, deviceScaleFactor: 2 };
const report = [];
for (const [engine, launcher] of [["webkit", webkit], ["chromium", chromium]]) {
  const b = await launcher.launch();
  for (const [name, d] of [["phone", PHONE], ["mac", MAC]]) {
    if (engine === "chromium" && name === "mac") continue;
    const p = await (await b.newContext({ ...d, locale: "zh-TW", timezoneId: "Asia/Taipei" })).newPage();
    p.on("pageerror", (e) => report.push(`${engine} ${name} ${e.message}`));
    const shot = (n, o = {}) => p.screenshot({ path: `out/${engine}-${name}-${n}.png`, ...o });
    const full = async (n, max) => { const h = Math.min(max, await p.evaluate(() => document.documentElement.scrollHeight)); for (let y = 0; y < h; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(250); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400); await shot(n, { fullPage: true, clip: { x: 0, y: 0, width: d.viewport.width, height: h } }); };
    for (const theme of ["light", "dark"]) {
      await p.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await p.emulateMedia({ colorScheme: theme });
      await p.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await shot(`home-${theme}`);
      if (theme === "light") {
        await full("home-long", 3600);
        if (name === "phone") {
          const n = await p.locator(".hero-slide").count(); report.push(`${engine} slides ${n}`);
          for (let i = 1; i < n; i++) { await p.locator(".hero-track").evaluate((e, i) => e.scrollTo({ left: i * e.clientWidth, behavior: "instant" }), i); await p.waitForTimeout(900); if (i < 4) await shot(`slide-${i}`); }
          await p.locator(".hero-track").evaluate((e) => e.scrollTo({ left: 0, behavior: "instant" })); await p.waitForTimeout(500);
          await p.waitForTimeout(8000); report.push(`${engine} after 8s at ${await p.locator(".hero-track").evaluate((e) => Math.round(e.scrollLeft / e.clientWidth))}`);
          await p.getByRole("button", { name: "暫停輪播" }).filter({ visible: true }).click(); const was = await p.locator(".hero-track").evaluate((e) => e.scrollLeft); await p.waitForTimeout(8000);
          report.push(`${engine} paused stays ${was === await p.locator(".hero-track").evaluate((e) => e.scrollLeft)}`);
          const small = await p.evaluate(() => [...document.querySelectorAll(".hero-phone button, header[data-phone-bar] a, header[data-phone-bar] button")].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent || e.ariaLabel, Math.round(r.width), Math.round(r.height)]; }).filter((x) => x[1] < 40 || x[2] < 44)); report.push(`${engine} small targets ${JSON.stringify(small)}`);
          report.push(`${engine} hero ${JSON.stringify(await p.locator(".hero-phone").boundingBox())} width ${await p.evaluate(() => document.documentElement.scrollWidth)}`);
          report.push(`${engine} times ${JSON.stringify(await p.locator(".board-foot time").allTextContents())}`);
        }
      }
    }
    await p.addInitScript(() => localStorage.setItem("theme", "light")); await p.emulateMedia({ colorScheme: "light" });
    await p.goto("http://127.0.0.1:3000/about", { waitUntil: "networkidle" }); await full("about", 4000);
  }
  await b.close();
}
fs.writeFileSync("out/report.txt", report.join("\n"));
web.kill(); process.exit(0);
