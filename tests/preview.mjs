import { chromium } from "playwright";
process.env.PORT = "6019";
process.env.STUDY_DB = ":memory:";
await import("../server.mjs");
const browser = await chromium.launch({ headless: true });
const p = await browser.newPage({ reducedMotion: "reduce" });
p.on("pageerror", (e) => console.error(e.message));
await p.goto("http://127.0.0.1:6019");
for (const [width, height, name] of [
  [1440, 1000, "desktop"],
  [390, 844, "mobile"],
  [1280, 850, "laptop"],
]) {
  await p.setViewportSize({ width, height });
  await p.waitForSelector(".hero", { timeout: 4500 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(450);
  await p.screenshot({ animations: "disabled", path: "reports/" + name + ".png" });
}
await browser.close();
process.exit();
