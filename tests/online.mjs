import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, sep } from "node:path";

const seed = JSON.parse(readFileSync("data/seed.json", "utf8"));
import { supplement } from "../tools/supplement.mjs";
seed.questions = seed.questions.map(supplement);
const browser = await chromium.launch();
const errors = [];
const applicant = {
  id: "b1797956-24a1-4403-8e88-f684a94585d1",
  email: "student@example.test",
  status: "pending",
  verified: true,
  created: new Date().toISOString(),
};
let issues = [];
let failNextSave = false;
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
  let unconfirmed = !owner;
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
    if (pathname === "/auth/v1/user") {
      if (req.method() === "PUT") assert.equal(req.postDataJSON().password, "example-only-new");
      return json(user);
    }
    if (pathname === "/auth/v1/recover") {
      assert.equal(req.postDataJSON().email, user.email);
      return json({});
    }
    if (pathname === "/auth/v1/signup") return json({ ...user, identities: [] });
    if (pathname === "/auth/v1/resend") {
      const { type, email } = req.postDataJSON();
      assert.equal(type, "signup");
      assert.equal(email, applicant.email);
      return json({});
    }
    if (pathname === "/auth/v1/token" && unconfirmed) {
      unconfirmed = false;
      return route.fulfill({
        status: 400,
        headers: { "access-control-allow-origin": "*", "x-supabase-api-version": "2024-01-01" },
        json: {
          code: "email_not_confirmed",
          error_code: "email_not_confirmed",
          message: "Email not confirmed",
        },
      });
    }
    if (pathname === "/auth/v1/token")
      return json({
        user,
        token_type: "bearer",
        access_token: "mock",
        refresh_token: "refresh",
        expires_in: 3600,
      });
    if (pathname === "/auth/v1/logout") return json({});
    if (pathname.endsWith("/rpc/toefl_admin")) {
      assert.ok(owner);
      const { overview, category, search_email, page_no } = req.postDataJSON();
      const day = "2026-12-18";
      const items = Array.from({ length: 24 }, (_, j) => ({
        ref: "log-" + j,
        happened: day + "T08:" + (59 - j) + ":00.000Z",
        kind: ["approved", "practice_end", "opened", "login", "signup", "material"][j % 6],
        actor: j % 6 ? "student@example.test" : "admin@example.test",
        target: j % 6 ? null : "student@example.test",
        device: j % 6 === 3 ? null : j % 2 ? "Desktop" : "HP",
        section: j % 6 === 1 ? "L" : null,
      })).filter(
        (r) =>
          (!category || r.kind === category) &&
          (!search_email || r.actor.includes(search_email) || r.target?.includes(search_email)),
      );
      return json({
        total: 32,
        approved: 24,
        pending: 5,
        questions: 570,
        week: [5, 8, 4, 9, 11, 7, 12].map((count, i) => ({ count, day: "2026-12-" + (12 + i) })),
        rows: items.slice(20 * page_no, 20 * page_no + (overview ? 5 : 20)),
        totalEvents: items.length,
      });
    }
    if (pathname.endsWith("/rpc/toefl_report")) return json(null);
    if (pathname.endsWith("/rpc/toefl_access")) return json(owner ? "admin" : applicant.status);
    if (pathname.endsWith("/rpc/toefl_members")) {
      assert.ok(owner);
      const { member_id, decision } = req.postDataJSON();
      if (member_id === applicant.id) applicant.status = decision;
      return json([applicant]);
    }
    if (pathname.endsWith("/toefl_issues")) {
      if (req.method() === "POST") {
        issues.push({ ...req.postDataJSON(), id: "r1", created_at: new Date().toISOString() });
        return json(null);
      }
      assert.ok(owner);
      if (req.method() === "PATCH") {
        assert.equal(req.postDataJSON().resolved, true);
        issues = [];
        return json({ id: "r1" });
      }
      return json(issues);
    }
    if (pathname.endsWith("/toefl_material")) {
      reads++;
      return json({ body: seed, rev: 0 });
    }
    if (pathname.endsWith("/toefl_progress")) {
      if (req.method() === "GET") return json(saved?.user_id === user.id ? [saved] : []);
      if (failNextSave) {
        failNextSave = false;
        return route.fulfill({
          status: 409,
          headers: { "access-control-allow-origin": "*" },
          json: { message: "Not saved" },
        });
      }
      saved = req.postDataJSON();
      return json({ rev: saved.rev });
    }
    errors.push(pathname);
    return route.abort();
  });
  await p.goto("https://app.example.test/");
  const press = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator(".graduateScene img").evaluate((img) => img.decode());
  await p.evaluate(() => document.fonts.ready);
  assert.equal(
    (await p.locator("figcaption[lang=en]").innerText()).replace(/\s+/g, " "),
    "Better English. Bigger dreams.",
  );
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const hero = p.locator(".graduateScene");
  const caption = hero.locator('figcaption > [aria-hidden="false"]');
  await caption.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  await p.screenshot({ path: owner ? "work/login-desktop.png" : "work/login-mobile.png", fullPage: true });
  await p.locator("[name=email]").fill(user.email);
  const progress = hero.locator(".captionSteps i");
  await press("Jeda animasi");
  assert.equal(await progress.evaluate((el) => getComputedStyle(el).animationPlayState), "paused");
  await press("Putar animasi");
  await progress.evaluate((el) => el.getAnimations()[0].finish());
  await caption.getByText("Real progress.").waitFor();
  const { x, y, width, height } = await hero.boundingBox();
  await p.mouse.move(x + width * 0.8, y + height / 2);
  await p.mouse.down();
  await p.mouse.move(x + width * 0.2, y + height / 2);
  await p.mouse.up();
  await caption.getByText("Shine tomorrow.").waitFor();
  assert.equal(await p.locator("[name=email]").inputValue(), user.email);
  await press("Kutipan 1 dari 3");
  await p.keyboard.press("ArrowLeft");
  assert.equal(
    await p.getByRole("button", { name: "Kutipan 3 dari 3" }).getAttribute("aria-current"),
    "true",
  );
  await p.keyboard.press("ArrowRight");
  await caption.getByText("Bigger dreams.").waitFor();
  await press("Putar animasi");
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.ok(await hero.locator(".captionToggle").isHidden());
  assert.equal(await hero.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const password = p.getByLabel("Kata sandi", { exact: true });
  await press("Tampilkan kata sandi");
  assert.equal(await password.getAttribute("type"), "text");
  await press("Sembunyikan kata sandi");
  assert.equal(await password.getAttribute("type"), "password");
  const fill = async () => {
    await p.locator("[name=email]").fill(user.email);
    await p.locator("[name=password]").fill("example-only");
  };
  if (!owner) {
    await press("Lupa kata sandi?");
    await p.getByLabel("Email akun").fill(user.email);
    await press("Kirim tautan");
    await p.getByText(/Jika akun terdaftar/).waitFor();
    await press("Kembali ke halaman masuk");
    await password.fill("example-only");
    await press("Tampilkan kata sandi");
    await press("Belum punya akun? Daftar");
    assert.equal(await password.getAttribute("type"), "password");
    assert.equal(await password.inputValue(), "");
    await p.screenshot({ path: "work/login-signup.png", fullPage: true });
    await fill();
    await press("Daftar");
    await p.getByText("Periksa email kamu").waitFor();
    await press("Kembali ke halaman masuk");
    await fill();
    await press("Masuk");
    await p.getByText("Periksa email kamu").waitFor();
    await press("Kirim ulang email verifikasi");
    await p.getByText(/Permintaan terkirim/).waitFor();
    assert.ok(await p.getByRole("button", { name: /Kirim ulang dalam/ }).isDisabled());
    await press("Kembali ke halaman masuk");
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
  await admin.getByTitle("Dashboard admin").click();
  await admin.getByText("Tinjau 5 pendaftar").waitFor();
  await admin.screenshot({ path: "work/admin-desktop.png", animations: "disabled", fullPage: true });
  await admin.locator(".weekChart a").last().click();
  await admin.getByText("24 aktivitas").waitFor();
  assert.equal(await admin.getByLabel("Dari", { exact: true }).inputValue(), "2026-12-18");
  assert.equal(await admin.getByLabel("Sampai", { exact: true }).inputValue(), "2026-12-18");
  await admin.getByText("Reset", { exact: true }).click();
  await admin.waitForURL("**/#aktivitas");
  await admin.getByText("24 aktivitas").waitFor();
  await admin.getByText("Berikutnya").click();
  await admin.getByText("Halaman 2 dari 2").waitFor();
  await admin.locator(".adminRows li").nth(3).waitFor();
  assert.equal(await admin.locator(".adminRows li").count(), 4);
  await admin.getByLabel("Jenis aktivitas").selectOption("approved");
  await admin.getByLabel("Cari email").fill("student");
  await admin.getByText("Terapkan").click();
  await admin.getByText("4 aktivitas", { exact: true }).waitFor();
  await admin.screenshot({ path: "work/admin-log.png", animations: "disabled", fullPage: true });
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.screenshot({ path: "work/admin-mobile.png", animations: "disabled", fullPage: true });
  assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await admin.locator('main a[href="#admin-dashboard"]').click();
  await admin.getByText("Tinjau 5 pendaftar").waitFor();
  await admin.screenshot({ path: "work/admin-small.png", animations: "disabled", fullPage: true });
  assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await admin.setViewportSize({ width: 1280, height: 840 });
  await admin.getByTitle("Ganti tema").click();
  await admin.getByText("Lihat semua").click();
  await admin.getByText("24 aktivitas").waitFor();
  await admin.getByLabel("Cari email").fill("nobody");
  await admin.getByText("Terapkan").click();
  await admin.getByText("Tidak ada aktivitas yang sesuai.").waitFor();
  await admin.getByTitle("Ganti tema").click();
  await admin.getByTitle("Persetujuan akun").click();
  const click = (name) => admin.getByRole("button", { name, exact: true }).click();
  await admin.getByText(applicant.email).waitFor();
  await admin.screenshot({ path: "work/approval.png", animations: "disabled" });
  await click("Tolak");
  await admin.getByText(/Ditolak . 1/).click();
  await student.getByText("Cek status").click();
  await status("Pendaftaran ditolak");
  assert.equal(reads, 1);
  applicant.verified = false;
  await click("Perbarui");
  await admin.getByText(/Email belum terverifikasi/).waitFor();
  await click("Setujui");
  await admin.getByText(/Akses otomatis terbuka/).waitFor();
  await admin.getByText(/Disetujui . 1/).click();
  await admin.getByText(/Akses terkunci sampai email terverifikasi/).waitFor();
  assert.equal(reads, 1);
  applicant.verified = true;
  await click("Perbarui");
  await admin.getByText(/Email terverifikasi/).waitFor();
  await student.getByText("Cek status").click();
  await student.locator(".hero").waitFor();
  assert.equal(await student.getByTitle("Persetujuan akun").count(), 0);
  assert.equal(await student.getByTitle("Log aktivitas").count(), 0);
  await student.evaluate(() => {
    location.hash = "aktivitas";
  });
  await student.locator(".hero").waitFor();
  await student.getByTitle("Ganti tema").click();
  await student.waitForTimeout(180);
  assert.equal(saved.user_id, applicant.id);
  assert.equal(saved.body.questions, undefined);
  await student.evaluate(() => (location.hash = "pengaturan"));
  await student.getByLabel("Nama lengkap").waitFor();
  assert.ok(await student.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await student.screenshot({ path: "work/profile-mobile.png", animations: "disabled" });
  await student.getByLabel("Nama lengkap").fill("Belajar Mandiri");
  await student.getByLabel("Kampus").fill("Kampus Merdeka");
  await student.getByLabel("Kampus").blur();
  await student
    .locator('input[accept="image/png,image/jpeg,image/webp"]')
    .setInputFiles("work/login-mobile.png");
  await student.getByText("Hapus foto").waitFor();
  await student.waitForTimeout(200);
  assert.equal(saved.body.prefs.fullName, "Belajar Mandiri");
  assert.equal(saved.body.prefs.campus, "Kampus Merdeka");
  assert.match(saved.body.prefs.photo, /^data:image\/jpeg/);
  await student.evaluate(() => {
    speechSynthesis.speak = (u) => setTimeout(() => u.onend(), 10);
    location.hash = "dashboard";
  });
  const pressStudent = (name) => student.getByRole("button", { name, exact: true }).click();
  await student.getByText("Tes kemampuan awal").waitFor();
  await student.screenshot({ path: "work/diagnostic-mobile.png", animations: "disabled" });
  await pressStudent("Mulai tes awal");
  assert.ok(await student.getByRole("button", { name: "Mulai sekarang" }).isDisabled());
  await student.getByRole("button", { name: /Tes audio/ }).click();
  await student.getByRole("checkbox").check();
  await student.evaluate(() => {
    let failed = false;
    speechSynthesis.speak = (u) =>
      setTimeout(() => {
        if (!failed) {
          failed = true;
          u.onerror();
        } else u.onend();
      }, 10);
  });
  await pressStudent("Mulai sekarang");
  await pressStudent("Coba audio lagi");
  await student.waitForFunction(() => document.querySelector("progress")?.value > 0);
  assert.equal(await student.getByText("Coba audio lagi").count(), 0);
  async function endParts() {
    for (const label of ["Listening", "Structure", "Reading"]) {
      await student.getByText("Ujian · " + label, { exact: true }).waitFor();
      await student.locator(".option").first().click();
      await pressStudent("Akhiri bagian");
      await pressStudent("Konfirmasi");
    }
  }
  await endParts();
  await status("Gambaran kemampuan awal");
  await student.screenshot({ path: "work/diagnostic-result.png", animations: "disabled" });
  await student.locator("details").first().locator(":scope > summary").click();
  await student.getByText("Bedah pilihan jawaban").first().waitFor();
  await student.getByText("Laporkan soal").first().click();
  await student.getByLabel("Keterangan").fill("Cek pilihan jawaban");
  await pressStudent("Kirim laporan");
  await student.getByText("Laporan terkirim ke admin.").waitFor();
  await admin.getByTitle("Laporan soal").click();
  await admin.getByText("Cek pilihan jawaban").waitFor();
  await admin.screenshot({ path: "work/admin-reports.png", animations: "disabled" });
  await click("Tandai selesai");
  await admin.getByText("Belum ada laporan di sini.").waitFor();
  await student.evaluate(() => (location.hash = "simulasi"));
  await pressStudent("Buka Paket B");
  await pressStudent("Simulasi penuh · Latihan");
  await student.getByRole("button", { name: /Tes audio/ }).click();
  await student.getByRole("checkbox").check();
  await pressStudent("Mulai ujian");
  await endParts();
  await status("Evaluasi ujian");
  await student
    .getByText(/dari 140/)
    .first()
    .waitFor();
  // The last position is independent of how many questions have been answered.
  await student.evaluate(() => (location.hash = "R"));
  await pressStudent("Latihan terarah");
  await student.locator(".numbers button").nth(4).click();
  await student.locator(".option").nth(1).click();
  await student.locator(".personalNote summary").click();
  const note = student.getByLabel("Catatan pribadi", { exact: true });
  await note.fill("Cari ide pokok paragraf");
  await note.blur();
  await student.locator(".personalNote").getByText("Hapus catatan").waitFor();
  await student.getByTitle("Simpan dan keluar").click();
  await student.getByRole("dialog").getByText("Keluar", { exact: true }).click();
  await student.locator(".hero").waitFor();
  await student.evaluate(() => (location.hash = "pengaturan"));
  await pressStudent("Keluar");
  await status("Masuk ke ruang belajar");
  await student.locator("[name=email]").fill(applicant.email);
  await student.locator("[name=password]").fill("example-only");
  await pressStudent("Masuk");
  const reminder = student.getByRole("region", { name: "Posisi terakhir" });
  await reminder.getByText("Reading · Soal 5 dari 10").waitFor();
  await reminder.getByText("1 soal dijawab").waitFor();
  await student.screenshot({ path: "work/resume-mobile.png", animations: "disabled" });
  await student.setViewportSize({ width: 1366, height: 768 });
  await student.getByTitle("Ganti tema").click();
  await student.screenshot({ path: "work/resume-desktop.png", animations: "disabled" });
  await student.setViewportSize({ width: 390, height: 844 });
  await student.getByTitle("Notifikasi").click();
  const notices = student.getByRole("dialog", { name: "Notifikasi" });
  await notices.getByText("Reading · Soal 5 dari 10").waitFor();
  await student.screenshot({ path: "work/resume-bell.png", animations: "disabled" });
  await notices.getByText("Lanjutkan sesi").click();
  await student.locator(".paper").getByText("Soal 5", { exact: true }).waitFor();
  assert.ok(
    await student
      .locator(".option")
      .nth(1)
      .evaluate((el) => el.matches(".wrong, .correct")),
  );
  await student.locator(".personalNote summary").click();
  assert.equal(await note.inputValue(), "Cari ide pokok paragraf");
  async function leaveSession() {
    await student.getByTitle("Simpan dan keluar").click();
    await student.getByRole("dialog").getByText("Keluar", { exact: true }).click();
    await student.locator(".hero").waitFor();
  }
  await leaveSession();
  await student.evaluate(() => (location.hash = "S"));
  await pressStudent("Latihan terarah");
  await student.locator(".session .syncStatus.saved").waitFor();
  failNextSave = true;
  await student.locator(".option").first().click();
  await student.getByText("Gagal menyimpan").waitFor();
  await pressStudent("Coba lagi");
  await student.locator(".session .syncStatus.saved").waitFor();
  assert.equal(saved.body.paused.length, 1);
  assert.equal(saved.body.run.answers[saved.body.run.ids[0]], "A");
  assert.equal(await student.locator(".optionReason").count(), 4);
  await student.evaluate(() =>
    Object.defineProperty(window, "Translator", {
      configurable: true,
      value: { create: async () => ({ translate: async () => "Terjemahan contoh" }) },
    }),
  );
  await pressStudent("Terjemahkan pilihan A");
  await student.getByText("Terjemahan contoh").waitFor();
  await leaveSession();
  await student.getByTitle("Atur target").click();
  await student.getByLabel("Soal per hari").fill("8");
  await pressStudent("Simpan target");
  await student.locator(".daily").getByText("Target tercapai!").waitFor();
  await student.getByText("Lihat semua sesi yang belum selesai (2)").click();
  await student.waitForURL("**/#riwayat");
  await student.reload();
  await student.getByText("Reading · Soal 5 dari 10").waitFor();
  await student.screenshot({ path: "work/learning-mobile.png", animations: "disabled", fullPage: true });
  assert.ok(await student.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await pressStudent("Filter");
  await student.getByLabel("Tanggal", { exact: true }).fill("2000-01-01");
  await student.getByText("Belum ada sesi yang cocok.").waitFor();
  await pressStudent("Reset filter");
  await student.setViewportSize({ width: 1366, height: 885 });
  await student.screenshot({ path: "work/learning-desktop.png", animations: "disabled" });
  await student.getByLabel("Paket soal", { exact: true }).selectOption("Paket B");
  await student.getByText("Paket B · Simulasi penuh (latihan)", { exact: true }).waitFor();
  await pressStudent("Reset filter");
  await student.getByLabel("Bagian", { exact: true }).selectOption("R");
  await student.getByRole("button", { name: "Lanjutkan", exact: true }).click();
  await student.locator(".paper").getByText("Soal 5", { exact: true }).waitFor();
  await pressStudent("Akhiri latihan");
  await pressStudent("Konfirmasi");
  await student.waitForURL("**/#hasil/*");
  await student.evaluate(() => (location.hash = "dashboard"));
  await student.locator(".hero").getByText("Structure · Soal 1 dari 10").waitFor();
  await pressStudent("Lanjutkan sesi");
  await pressStudent("Akhiri latihan");
  await pressStudent("Konfirmasi");
  await student.waitForURL("**/#hasil/*");
  await student.evaluate(() => (location.hash = "bank"));
  await student.getByLabel("Aktivitas", { exact: true }).selectOption({ label: "Ada catatan" });
  assert.equal(await student.locator(".bankRow").count(), 1);
  await student.getByLabel("Aktivitas", { exact: true }).selectOption({ label: "Sudah dijawab" });
  const total = await student.locator(".bankRow").count();
  await student.getByLabel("Aktivitas", { exact: true }).selectOption({ label: "Terakhir benar" });
  const correct = await student.locator(".bankRow").count();
  await student.getByLabel("Aktivitas", { exact: true }).selectOption({ label: "Terakhir salah" });
  assert.equal(correct + (await student.locator(".bankRow").count()), total);
  await student.setViewportSize({ width: 390, height: 844 });
  await student.evaluate(() => (location.hash = "dashboard"));
  await student.locator(".hero").waitFor();
  assert.equal(await reminder.count(), 0);
  await admin.getByTitle("Persetujuan akun").click();
  await admin.getByText(/Disetujui . 1/).click();
  await click("Cabut akses");
  await admin.getByText(/Dicabut . 1/).waitFor();
  await student.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await status("Akses dicabut");
  await student.getByText("Keluar").click();
  await status("Masuk ke ruang belajar");
  await student.goto(
    "https://app.example.test/?test=reset#access_token=mock&refresh_token=refresh&expires_in=3600&token_type=bearer&type=recovery",
  );
  await student.getByLabel("Kata sandi baru").fill("example-only-new");
  await student.getByLabel("Ulangi kata sandi").fill("example-only-new");
  await student.getByRole("button", { name: "Simpan kata sandi" }).click();
  await status("Kata sandi diperbarui");
  assert.deepEqual(errors, []);
  console.log(
    "Online UI OK: recovery, profiles, assessment, audio retry, full practice exam, reports, admin logs, permissions, session switching, notes, filters, autosave retry and daily goals.",
  );
} finally {
  await browser.close();
}
