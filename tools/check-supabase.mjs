const url = process.env.VITE_SUPABASE_URL?.trim();
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

async function check() {
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(url ?? "")) {
    throw Error("Periksa VITE_SUPABASE_URL di .env.local. Gunakan Project URL dari Supabase.");
  }
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? "")) {
    throw Error("Isi VITE_SUPABASE_PUBLISHABLE_KEY di .env.local dengan Publishable key (sb_publishable_…).");
  }
  const response = await fetch(new URL("/auth/v1/settings", url), {
    headers: { apikey: key },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  }).catch(() => {
    throw Error("Supabase tidak dapat dijangkau. Periksa koneksi internet dan Project URL.");
  });
  if (!response.ok) {
    throw Error(`Supabase Auth merespons HTTP ${response.status}. Periksa proyek dan Publishable key.`);
  }
  const settings = await response.json().catch(() => null);
  if (typeof settings?.disable_signup !== "boolean") {
    throw Error("Format respons Supabase Auth tidak dikenali.");
  }
  console.log("Supabase Auth menerima Publishable key. Akses tabel belum diuji.");
  if (settings.disable_signup) {
    console.warn("Aktifkan pendaftaran umum agar pendaftar dapat meminta persetujuan admin.");
  } else {
    console.log("Pendaftaran umum aktif. Hak belajar ditentukan oleh persetujuan admin di database.");
  }
  if (settings.mailer_autoconfirm) console.warn("Aktifkan Confirm email sebelum membuka pendaftaran umum.");
}

check().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
