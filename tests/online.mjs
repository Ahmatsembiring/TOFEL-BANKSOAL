import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, sep } from "node:path";

const seed = JSON.parse(readFileSync("data/seed.json", "utf8"));
const browser = await chromium.launch();
const errors = [];
const applicant = {
  id: "b1797956-24a1-4403-8e88-f684a94585d1",
  email: "student@example.test",
  status: "pending",
  verified: true,
  created: new Date().toISOString(),
};
let reads = 0,
  saved;
async function pageFor(owner) {
  const p = await browser.newPage({
    viewport: owner ? { width: 1280, height: 840 } : { width: 390, height: 844 },
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => {
    if (d.type() !== "confirm") errors.push(d.message());
    d.accept();
  });
  const user = owner
    ? { id: "6b80616d-6128-4dd6-bbb0-287620a73e1e", email: "admin@example.test" }
    : { id: applicant.id, email: applicant.email };
  await p.route("**/*", (route) => {
    const req = route.request();
    const { origin, pathname } = new URL(req.url());
    if (origin === "https://app.example.test") {
      const path = resolve("dist-online", pathname === "/" ? "index.html" : pathname.slice(1));
      assert.ok(path.startsWith(resolve("dist-online") + sep));
      return route.fulfill({ path });
    }
    const json = (data) => route.fulfill({ json: data, headers: { "access-control-allow-origin": "*" } });
    if (pathname === "/auth/v1/signup") return json({ ...user, identities: [] });
    if (pathname === "/auth/v1/token")
      return json({
        user,
        token_type: "bearer",
        access_token: "mock",
        refresh_token: "refresh",
        expires_in: 3600,
      });
    if (pathname === "/auth/v1/logout") return json({});
    if (pathname.endsWith("/rpc/toefl_access")) return json(owner ? "admin" : applicant.status);
    if (pathname.endsWith("/rpc/toefl_members")) {
      assert.ok(owner);
      const { member_id, decision } = req.postDataJSON();
      if (member_id === applicant.id) applicant.status = decision;
      return json([applicant]);
    }
    if (pathname.endsWith("/toefl_material")) {
      reads++;
      return json({ body: seed, rev: 0 });
    }
    if (pathname.endsWith("/toefl_progress")) {
      if (req.method() === "GET") return json([]);
      saved = req.postDataJSON();
      return json({ rev: saved.rev });
    }
    errors.push(pathname);
    return route.abort();
  });
  await p.goto("https://app.example.test/");
  const press = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = async () => {
    await p.locator("[name=email]").fill(user.email);
    await p.locator("[name=password]").fill("example-only");
  };
  if (!owner) {
    await press("Belum punya akun? Daftar");
    await fill();
    await press("Daftar");
    await p.getByText("Periksa email kamu").waitFor();
    await press("Sudah punya akun? Masuk");
  }
  await fill();
  await press("Masuk");
  return p;
}

try {
  mkdirSync("work", { recursive: true });
  const student = await pageFor(false);
  const status = (text) => student.getByRole("heading", { name: text }).waitFor();
  await status("Menunggu persetujuan admin");
  await student.screenshot({ path: "work/pending.png" });
  assert.equal(reads, 0);
  const admin = await pageFor(true);
  await admin.getByTitle("Persetujuan akun").click();
  const click = (name) => admin.getByRole("button", { name, exact: true }).click();
  await admin.getByText(applicant.email).waitFor();
  await admin.screenshot({ path: "work/approval.png", animations: "disabled" });
  await click("Tolak");
  await admin.getByText(/Ditolak . 1/).click();
  await student.getByText("Cek status").click();
  await status("Pendaftaran ditolak");
  assert.equal(reads, 1);
  await click("Setujui");
  await admin.getByText(/Disetujui . 1/).click();
  await student.getByText("Cek status").click();
  await student.locator(".hero").waitFor();
  assert.equal(await student.getByTitle("Persetujuan akun").count(), 0);
  await student.getByTitle("Ganti tema").click();
  await student.waitForTimeout(180);
  assert.equal(saved.user_id, applicant.id);
  assert.equal(saved.body.questions, undefined);
  await click("Cabut akses");
  await admin.getByText(/Dicabut . 1/).waitFor();
  await student.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await status("Akses dicabut");
  await student.getByText("Keluar").click();
  await status("Masuk ke ruang belajar");
  assert.deepEqual(errors, []);
  console.log("Online UI OK: signup, pending, rejection, approval, progress, revocation, logout.");
} finally {
  await browser.close();
}
