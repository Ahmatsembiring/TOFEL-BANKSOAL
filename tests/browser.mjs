import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.PORT = "6021";
process.env.STUDY_DB = join(mkdtempSync(join(tmpdir(), "toefl-test-")), "test.sqlite");
await import("../server.mjs");
const base = "http://127.0.0.1:6021";
const data = async () => await (await fetch(base + "/api/data")).json();
const post = (rev, patch) =>
  fetch(base + "/api/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rev, patch }),
  });
assert.equal((await post(0, { questions: [{}] })).status, 400);
assert.equal((await post(189, { marks: [] })).status, 409);
const browser = await chromium.launch({
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const p = await browser.newPage({ viewport: { width: 1360, height: 880 }, reducedMotion: "reduce" });
const errors = [];
p.setDefaultTimeout(6500);
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("dialog", (d) => {
  console.log(d.message());
  d.accept();
});
const el = (x) => p.locator(x).first();
const click = async (v) => p.getByRole("button", { name: v, exact: true }).first().click();
const go = async (hash) => {
  await p.evaluate((h) => {
    location.hash = h;
  }, hash);
  await p.waitForTimeout(160);
};
const wait = async (selector) => el(selector).waitFor({ state: "visible" });
const stable = async () => {
  await p.waitForTimeout(130);
  await p.waitForLoadState("networkidle");
};
try {
  await p.goto(base);
  await wait(".hero");
  for (const [width, height] of [
    [1360, 880],
    [390, 840],
  ]) {
    await p.setViewportSize({ width, height });
    for (const h of [
      "dashboard",
      "belajar",
      "L",
      "S",
      "R",
      "bank",
      "simulasi",
      "ulasan",
      "kosakata",
      "progres",
      "riwayat",
      "jadwal",
      "pengaturan",
    ]) {
      await go(h);
      await wait("main");
      assert.ok(await el("main").innerText(), h);
      const over = await p.evaluate(() => document.body.scrollWidth - innerWidth);
      if (over > 1) console.log("overflow", h, width, over);
      assert.ok(over <= 1, h + " overflow");
    }
  }
  console.log("13 routes at both widths");
  await p.setViewportSize({ width: 1360, height: 880 });
  await go("dashboard");
  await click("Ganti tema");
  await stable();
  await p.reload();
  await wait(".hero");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.screenshot({ path: "work/dark.png", animations: "disabled" });
  await click("Ganti tema");
  await go("simulasi");
  assert.ok(await p.getByText("Simulasi penuh", { exact: true }).isDisabled());
  await click("Uji Structure");
  await click("Mulai ujian");
  await wait(".option");
  await el(".option").click();
  await el(".numbers button:nth-child(16)").click();
  await wait(".sentence button");
  assert.equal(await p.locator(".sentence button").count(), 4);
  await el(".sentence button:nth-of-type(3)").click();
  await stable();
  await p.reload();
  await wait(".sentence button");
  assert.equal(await p.locator(".numbers .filled").count(), 2);
  assert.equal(await p.locator(".explanation").count(), 0);
  await p.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 1600000;
  });
  await wait("main details");
  await stable();
  assert.equal((await data()).history[0].items.filter((i) => i.answer).length, 2);
  console.log("exam, reload, time-out, answers saved");
  await p.reload();
  await wait("main details");
  await go("bank/TwoR1");
  await el('button[title="Latih soal"]').click();
  await wait(".passage");
  await el('button[title="Simpan soal"]').click();
  await el(".option:nth-child(4)").click();
  await wait(".explanation");
  await p.screenshot({ path: "work/reading.png", animations: "disabled" });
  await click("Akhiri latihan");
  await click("Konfirmasi");
  await wait("main details");
  await stable();
  assert.equal((await data()).marks[0], "TwoR1");
  await go("jadwal");
  await click("7 hari");
  await click("Susun program");
  await el(".task").click();
  await go("kosakata");
  await click("Balik kartu");
  await click("Sudah ingat");
  await go("dashboard");
  await click("Mulai latihan");
  await wait(".paper");
  await click("Akhiri latihan");
  await click("Konfirmasi");
  await wait("main details");
  await go("bank/AL1");
  await el('button[title="Latih soal"]').click();
  await wait(".audio");
  await el('button[title="Putar"]').click();
  await p.waitForFunction(() => document.querySelector("progress")?.value > 0, null, { timeout: 20000 });
  await el('button[title="Jeda"]').click();
  await el('button[title="Putar"]').click();
  await el('button[title="Putar ulang"]').click();
  await click("Tampilkan transkrip");
  await el(".option:nth-child(4)").click();
  await click("Akhiri latihan");
  await click("Konfirmasi");
  await wait("main details");
  await stable();
  const d = await data();
  assert.equal(d.plan.length, 7);
  assert.equal(d.plan[0].done, true);
  assert.equal(d.words.length, 1);
  assert.equal(d.history.at(-1).items[0].answer, "D");
  console.log("reading, bookmark, planner, vocabulary, playback, results");
  await go("bank/TwoS1");
  await el('button[title="Edit soal"]').click();
  await p.locator("dialog #note").fill("Tes penyimpanan koreksi");
  await click("Simpan perubahan");
  await stable();
  assert.equal((await data()).questions.find((x) => x.id === "TwoS1").note, "Tes penyimpanan koreksi");
  await go("pengaturan");
  const dl = p.waitForEvent("download");
  await click("Unduh cadangan");
  const path = await (await dl).path();
  await p.locator('input[accept=".json"]').setInputFiles(path);
  await stable();
  assert.equal((await data()).questions.length, 570);
  await go("simulasi");
  await click("Uji Listening");
  await el('dialog button:has-text("Tes audio")').click();
  await el("dialog input[type=checkbox]").check({ timeout: 18000 });
  await click("Mulai ujian");
  await wait(".audio");
  await p.waitForFunction(() => document.querySelector("progress")?.value > 0, null, { timeout: 16000 });
  assert.equal(await p.locator('button[title="Putar ulang"], .pre, .explanation').count(), 0);
  await stable();
  assert.deepEqual((await data()).run.played, ["AL1"]);
  await p.reload();
  await wait(".audio");
  await p.waitForTimeout(450);
  assert.equal(await p.locator("progress").evaluate((el) => el.value), 0);
  await click("Akhiri bagian");
  await click("Konfirmasi");
  await wait("main details");
  console.log("Listening exam, audio check and replay lock OK");
  assert.deepEqual(errors, []);
  console.log("question editing and restore OK");
} catch (e) {
  console.error(e);
  await p.screenshot({ path: "work/error.png" });
  process.exitCode = 1;
} finally {
  await browser.close();
  process.exit(process.exitCode || 0);
}
