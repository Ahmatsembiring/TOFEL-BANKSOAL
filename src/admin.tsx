import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FilePenLine,
  GraduationCap,
  ListFilter,
  LogIn,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  TriangleAlert,
  UserPlus,
  Users,
  UserRoundX,
} from "lucide-react";
import { client } from "./online";
import { Page, Empty } from "./ui";
import { names, type Sec } from "./model";
import "./admin.css";

const events = {
  signup: ["Mendaftar", UserPlus, "blue"],
  login: ["Masuk", LogIn, "green"],
  logout: ["Keluar", LogOut, "neutral"],
  opened: ["Membuka ruang belajar", BookOpenCheck, "blue"],
  approved: ["Menyetujui akses", ShieldCheck, "green"],
  rejected: ["Menolak pendaftaran", UserRoundX, "red"],
  revoked: ["Mencabut akses", UserRoundX, "red"],
  practice_start: ["Memulai latihan", GraduationCap, "purple"],
  practice_end: ["Menyelesaikan latihan", GraduationCap, "green"],
  exam_start: ["Memulai ujian", GraduationCap, "purple"],
  exam_end: ["Menyelesaikan ujian", GraduationCap, "green"],
  material: ["Memperbarui bank soal", FilePenLine, "blue"],
  load_error: ["Gagal memuat materi", TriangleAlert, "red"],
  save_error: ["Gagal menyimpan data", TriangleAlert, "red"],
  audio_error: ["Gagal memutar audio", TriangleAlert, "red"],
} as const;
type Entry = {
  ref: string;
  happened: string;
  kind: keyof typeof events;
  actor: string | null;
  target: string | null;
  device: string | null;
  section: Sec | null;
};
type Report = {
  total: number;
  approved: number;
  pending: number;
  questions: number;
  week: { day: string; count: number }[];
  rows: Entry[];
  totalEvents: number;
};
const dates = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const times = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jakarta",
});
const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" });
const initialFilter = { email: "", kind: "", from: "", to: "" };
const pageSize = 20;

function Summary({ data }: { data: Report }) {
  const { total, pending, approved, questions, week } = data;
  const peak = Math.max(1, ...week.map((x) => x.count));
  const metrics = [
    ["Total pelajar", total, Users, "blue"],
    ["Aktif hari ini", week.at(-1)?.count || 0, Activity, "green"],
    ["Menunggu", pending, Clock3, "amber"],
    ["Bank soal", questions, BookOpenCheck, "purple"],
  ] as const;
  const segments = [
    ["Disetujui", approved, "green"],
    ["Menunggu", pending, "amber"],
    ["Ditolak atau dicabut", total - approved - pending, "neutral"],
  ] as const;
  return (
    <>
      <div className="adminMetrics">
        {metrics.map(([title, value, Icon, color]) => (
          <div key={title} className="card">
            <i className="eventIcon" data-color={color}>
              <Icon />
            </i>
            <div>
              <small>{title}</small>
              <strong>{value.toLocaleString("id-ID")}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="adminCharts">
        <section className="card">
          <div className="spread wrap">
            <h2>Pelajar aktif</h2>
            <small>7 hari terakhir · WIB</small>
          </div>
          <ul className="weekChart" aria-label="Jumlah pelajar aktif per hari">
            {week.map(({ day, count }) => {
              const date = new Date(day + "T00:00:00+07:00");
              return (
                <li key={day}>
                  <a
                    href={"#aktivitas/" + day}
                    title={"Buka log " + dates.format(date)}
                    aria-label={dates.format(date) + " · " + count + " pelajar aktif. Buka log tanggal ini."}
                  >
                    <b>{count}</b>
                    <div style={{ height: Math.max(3, (count * 92) / peak) + "px" }} />
                    <small>{weekday.format(date)}</small>
                  </a>
                </li>
              );
            })}
          </ul>
          <small>
            Setiap pelajar dihitung sekali per hari saat masuk, membuka ruang belajar, atau berlatih.
          </small>
        </section>
        <section className="card adminStatus">
          <h2>Status akses</h2>
          <div className="accessMeter">
            {segments.map(([label, n, color]) => (
              <span key={label} data-color={color} style={{ width: (total ? (100 * n) / total : 0) + "%" }} />
            ))}
          </div>
          {segments.map(([label, n, color]) => (
            <div key={label} className="row">
              <i data-color={color} />
              {label}
              <b>{n}</b>
            </div>
          ))}
          <a className="btn primary" href="#admin">
            {pending ? "Tinjau " + pending + " pendaftar" : "Kelola persetujuan"}
            <ArrowRight />
          </a>
        </section>
      </div>
    </>
  );
}

function Entries({ rows }: { rows: Entry[] }) {
  if (!rows.length) return <Empty>Tidak ada aktivitas yang sesuai.</Empty>;
  return (
    <ul className="adminRows">
      {rows.map((entry) => {
        const [label, Icon, color] = events[entry.kind] || ["Aktivitas", Activity, "neutral"];
        const when = new Date(entry.happened);
        const Device =
          entry.device === "HP"
            ? Smartphone
            : entry.device === "Tablet"
              ? Tablet
              : entry.device === "Desktop"
                ? Monitor
                : null;
        return (
          <li key={entry.ref}>
            <i className="eventIcon" data-color={color}>
              <Icon />
            </i>
            <div className="eventText">
              <b>
                {label}
                {entry.section && " · " + names[entry.section]}
              </b>
              <small>
                {entry.actor || "Akun tidak tersedia"}
                {entry.target && <> → {entry.target}</>}
              </small>
            </div>
            <small className="eventDevice">
              {Device && <Device />}
              {entry.device || "—"}
            </small>
            <time dateTime={entry.happened}>
              {times.format(when)} WIB<small>{dates.format(when)}</small>
            </time>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminPage({ overview, selectedDay }: { overview: boolean; selectedDay: string }) {
  const date = !overview && /^\d{4}-\d{2}-\d{2}$/.test(selectedDay) ? selectedDay : "";
  const starting = { ...initialFilter, from: date, to: date };
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [{ filter, page }, setQuery] = useState({ filter: starting, page: 0 });
  const [draft, setDraft] = useState(starting);
  function changePage(nextPage: number, values = filter) {
    setBusy(true);
    setQuery({ page: nextPage, filter: { ...values } });
  }

  useEffect(() => {
    let stale = false;
    const controller = new AbortController();
    const request = {
      overview,
      search_email: filter.email.trim(),
      category: filter.kind,
      start_day: filter.from || null,
      end_day: filter.to || null,
      page_no: page,
    };
    setError("");
    client!
      .rpc("toefl_admin", request)
      .abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (stale) return;
        if (error || !data) {
          setError(
            error?.code === "PGRST202"
              ? "Jalankan supabase/admin.sql di SQL Editor Supabase untuk mengaktifkan laporan."
              : "Laporan belum bisa dibuka. Periksa koneksi dan akses admin.",
          );
          setReport(undefined);
        } else setReport(data);
        setBusy(false);
      });
    return () => {
      stale = true;
      controller.abort();
    };
  }, [overview, filter, page]);
  const pages = Math.max(1, Math.ceil((report?.totalEvents || 0) / pageSize));
  return (
    <>
      <Page
        title={overview ? "Dashboard admin" : "Log aktivitas"}
        sub={
          overview
            ? "Ringkasan pelajar dan aktivitas di TOEFL 600+."
            : "Telusuri aktivitas akun, latihan, dan perubahan akses dalam waktu WIB."
        }
        action={
          <button type="button" className="btn" disabled={busy} onClick={() => changePage(page)}>
            <RefreshCw />
            Perbarui
          </button>
        }
      />
      <div className="stack adminPanel" aria-busy={busy}>
        {!overview && (
          <form
            className="card eventFilters"
            onSubmit={(e) => {
              e.preventDefault();
              changePage(0, draft);
            }}
          >
            <label>
              Cari email
              <input
                type="search"
                placeholder="Pengguna atau penerima"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              />
            </label>
            <label>
              Jenis aktivitas
              <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
                <option value="">Semua aktivitas</option>
                <option value="errors">Semua kendala</option>
                {Object.entries(events).map(([k, [text]]) => (
                  <option key={k} value={k}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dari
              <input
                type="date"
                max={draft.to}
                value={draft.from}
                onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              />
            </label>
            <label>
              Sampai
              <input
                type="date"
                min={draft.from}
                value={draft.to}
                onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              />
            </label>
            <div className="row">
              <button className="btn primary" type="submit">
                <ListFilter />
                Terapkan
              </button>
              <button
                className="link"
                type="button"
                onClick={() => {
                  if (date) location.hash = "aktivitas";
                  setDraft(initialFilter);
                  changePage(0, initialFilter);
                }}
              >
                Reset
              </button>
            </div>
          </form>
        )}
        {busy ? (
          <p role="status">Memuat laporan…</p>
        ) : error ? (
          <div role="alert" className="card stack">
            {error}
            <a className="link" href="#admin">
              Buka persetujuan akun
            </a>
          </div>
        ) : (
          report && (
            <>
              {overview && <Summary data={report} />}
              <section className="card activityCard">
                <div className="spread wrap">
                  <h2>
                    {overview
                      ? "Aktivitas terbaru"
                      : report.totalEvents.toLocaleString("id-ID") + " aktivitas"}
                  </h2>
                  {overview ? (
                    <a className="link" href="#aktivitas">
                      Lihat semua
                      <ArrowRight />
                    </a>
                  ) : (
                    <a href="#admin-dashboard" className="link">
                      Dashboard admin
                      <ArrowRight />
                    </a>
                  )}
                </div>
                <Entries rows={report.rows} />
                {!overview && pages > 1 && (
                  <div className="spread wrap adminPager">
                    <small>
                      Halaman {page + 1} dari {pages}
                    </small>
                    <div className="row">
                      <button
                        type="button"
                        className="btn"
                        disabled={!page}
                        onClick={() => changePage(page - 1)}
                      >
                        <ChevronLeft />
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={page + 1 >= pages}
                        onClick={() => changePage(page + 1)}
                      >
                        Berikutnya
                        <ChevronRight />
                      </button>
                    </div>
                  </div>
                )}
              </section>
              {!overview && (
                <small>
                  Riwayat masuk dan keluar mengikuti data audit yang tersedia di Supabase. Tanda — berarti
                  perangkat tidak tercatat.
                </small>
              )}
            </>
          )
        )}
      </div>
    </>
  );
}
