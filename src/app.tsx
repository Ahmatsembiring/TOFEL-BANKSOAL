import { useEffect, useState } from "react";
import {
  ListChecks,
  LayoutDashboard,
  ShieldCheck,
  PanelsTopLeft,
  ScrollText,
  GraduationCap,
  LibraryBig,
  ClipboardList,
  History,
  Layers3,
  ChartNoAxesCombined,
  CalendarDays,
  Settings,
  PanelLeft,
  Search,
  Sun,
  Moon,
  Flame,
  Bell,
  ChevronRight,
  Menu,
} from "lucide-react";

import { resume, go, setPrefs, useData, useNotice } from "./store";
import { names, secs, dateKey, day, dailyCounts, unfinished } from "./model";
import { icons, Modal, SaveStatus } from "./ui";
import { Dashboard, Analytics, ResultView, SessionReminder, SessionLibrary } from "./dashboard";
import { Bank, Review, SettingsPage, Planner, Words, Learn } from "./pages";
import { Exam, Session } from "./session";
import { admin } from "./online";
import { Applicants } from "./access";
import { AdminPage } from "./admin";
import { Issues } from "./issues";
import { MessageSquareWarning } from "lucide-react";
import "./learning.css";
const adminNav = [
  ["admin-dashboard", "Dashboard admin", PanelsTopLeft],
  ["admin", "Persetujuan akun", ShieldCheck],
  ["aktivitas", "Log aktivitas", ScrollText],
  ["laporan", "Laporan soal", MessageSquareWarning],
] as const;
const nav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["belajar", "Belajar TOEFL", GraduationCap],
  ["L", "Listening", icons.L],
  ["S", "Structure", icons.S],
  ["R", "Reading", icons.R],
  ["bank", "Bank Soal", LibraryBig],
  ["simulasi", "Simulasi TOEFL", ClipboardList],
  ["riwayat", "Sesi & riwayat", ListChecks],
  ["ulasan", "Tinjau Kesalahan", History],
  ["kosakata", "Kosakata", Layers3],
  ["progres", "Progres & Analitik", ChartNoAxesCombined],
  ["jadwal", "Jadwal Belajar", CalendarDays],
  ["pengaturan", "Pengaturan", Settings],
] as const;
export default function App() {
  const data = useData();
  const { prefs: p, plan, questions } = data;
  const sessions = unfinished(data);
  const [latest] = sessions;
  const { run } = data;
  const notice = useNotice();
  const [route, setRoute] = useState(location.hash.slice(1) || "dashboard");
  const [mobile, setMobile] = useState(false),
    [dialog, setDialog] = useState(""),
    [search, setSearch] = useState("");
  const [path, arg = ""] = route.split("/");
  useEffect(() => {
    const navigate = () => {
      setRoute(location.hash.slice(1) || "dashboard");
      setMobile(false);
      setDialog("");
      window.scrollTo(0, 0);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobile(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (path !== "sesi") setDialog("Cari");
      }
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("keydown", keys);
    };
  }, [path]);
  useEffect(() => {
    document.documentElement.dataset.theme = p.dark ? "dark" : "light";
  }, [p.dark]);
  const days = dailyCounts(data);
  let streak = 0;
  const offset = days.has(dateKey()) ? 0 : 1;
  while (days.has(dateKey(day(-offset - streak)))) streak++;
  const panel = admin && adminNav.find(([k]) => k === path);
  const active = nav.find(([k]) => k === path);
  const today = plan.filter((t) => t.date === dateKey() && !t.done);
  const toast = notice && (
    <div role="status" className="toast">
      {notice}
    </div>
  );
  if (path === "sesi" && run)
    return (
      <>
        <Session key={run.id} />
        {toast}
      </>
    );
  return (
    <div className={"shell " + (p.small ? "mini " : "") + (mobile ? "open" : "")}>
      {mobile && (
        <button
          type="button"
          className="overlay"
          aria-label="Tutup sidebar"
          onClick={() => setMobile(false)}
        />
      )}
      <aside>
        <a href="#dashboard" className="logo">
          <img src="/logo.svg" width="37" alt="" />
          <span>
            TOEFL <b>600+</b>
          </span>
        </a>
        <nav>
          {admin &&
            adminNav.map(([k, label, Icon], i) => (
              <div key={k}>
                {i === 0 && <small>ADMIN</small>}
                <a
                  href={"#" + k}
                  title={label}
                  className={path === k ? "active" : ""}
                  aria-current={path === k ? "page" : undefined}
                  onClick={() => setMobile(false)}
                >
                  <Icon />
                  <span>{label}</span>
                </a>
              </div>
            ))}
          {nav.map(([k, label, Icon], i) => (
            <div key={k} className={k === "pengaturan" ? "settingsLink" : ""}>
              {[0, 2, 7].includes(i) && <small>{i === 0 ? "UTAMA" : i === 2 ? "LATIHAN" : "PERSONAL"}</small>}
              <a
                className={path === k ? "active" : ""}
                aria-current={path === k ? "page" : undefined}
                title={label}
                href={"#" + k}
                onClick={() => setMobile(false)}
              >
                <Icon />
                <span>{label}</span>
              </a>
            </div>
          ))}
        </nav>
        <button type="button" className="profile" onClick={() => go("pengaturan")}>
          {p.photo ? (
            <img className="portrait" src={p.photo} alt="" width={38} height={38} />
          ) : (
            <i>{p.name.slice(0, 1).toUpperCase()}</i>
          )}
          <span>
            <b>{p.name}</b>
            <small>{admin ? "Administrator" : "Pelajar mandiri"}</small>
          </span>
          <ChevronRight size={16} />
        </button>
      </aside>
      <div className="body">
        <header>
          <button
            type="button"
            title="Ciutkan sidebar"
            className="desktop"
            onClick={() => setPrefs({ small: !p.small })}
          >
            <PanelLeft />
          </button>
          <button type="button" className="mobile" aria-label="Menu" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <span className="divider" />
          <b>{panel ? "Administrasi" : active?.[1] || "Hasil belajar"}</b>
          <SaveStatus />
          {panel ? (
            <a href="#dashboard" className="link adminReturn">
              <GraduationCap /> Ruang belajar
            </a>
          ) : (
            <>
              <button type="button" className="search" onClick={() => setDialog("Cari")}>
                <Search size={17} />
                <span>Cari soal atau materi</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                type="button"
                title="Hari belajar beruntun"
                className="flame"
                onClick={() => go("progres")}
              >
                <Flame fill="#ff9332" color="#ff7e22" />
                {streak} hari
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Ganti tema"
            title="Ganti tema"
            onClick={() => setPrefs({ dark: !p.dark })}
          >
            {p.dark ? <Sun /> : <Moon />}
          </button>
          {!panel && (
            <button type="button" className="bell" title="Notifikasi" onClick={() => setDialog("Notifikasi")}>
              <Bell />
              {(today.length > 0 || latest) && <i />}
            </button>
          )}
        </header>
        <main key={route}>
          {admin && path === "laporan" ? (
            <Issues />
          ) : panel && path !== "admin" ? (
            <AdminPage overview={path === "admin-dashboard"} selectedDay={arg} />
          ) : admin && path === "admin" ? (
            <Applicants />
          ) : path === "belajar" ? (
            <Learn />
          ) : path === "bank" ? (
            <Bank query={arg} />
          ) : path === "simulasi" ? (
            <Exam />
          ) : path === "riwayat" ? (
            <SessionLibrary />
          ) : path === "ulasan" ? (
            <Review />
          ) : path === "kosakata" ? (
            <Words />
          ) : path === "jadwal" ? (
            <Planner />
          ) : path === "pengaturan" ? (
            <SettingsPage />
          ) : path === "progres" ? (
            <Analytics />
          ) : path === "hasil" ? (
            <ResultView id={arg} />
          ) : (
            secs.map((s) => (s === path ? <Learn key={s} sec={s} /> : null)).find(Boolean) || <Dashboard />
          )}
        </main>
      </div>
      {dialog && (
        <Modal title={dialog} close={() => setDialog("")}>
          {dialog === "Cari" ? (
            <>
              <input
                aria-label="Cari"
                placeholder="Nama materi, topik, atau isi soal…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {nav
                .filter((a) => a[1].toLowerCase().includes(search.toLowerCase()))
                .map(([k, l, I]) => (
                  <a className="list" key={k} href={"#" + k} onClick={() => setDialog("")}>
                    <I />
                    {l}
                  </a>
                ))}
              {search &&
                questions
                  .filter((q) =>
                    [q.id, q.stem, q.topic, ...q.options]
                      .join(" ")
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .slice(0, 6)
                  .map((q) => (
                    <a className="list" key={q.id} href={"#bank/" + q.id} onClick={() => setDialog("")}>
                      {names[q.sec]} · {q.topic} #{q.n} {q.stem.slice(0, 44)}
                    </a>
                  ))}
              <a href={"#bank/" + encodeURIComponent(search)} className="link">
                Telusuri bank soal <ChevronRight />
              </a>
            </>
          ) : (
            <>
              {latest && (
                <div className="resumeNotice">
                  <SessionReminder run={latest} />
                  <button type="button" className="btn primary" onClick={() => resume(latest)}>
                    Lanjutkan sesi <ChevronRight />
                  </button>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setDialog("");
                        go("riwayat");
                      }}
                    >
                      Lihat semua sesi ({sessions.length})
                    </button>
                  )}
                </div>
              )}
              {today.map((t) => (
                <a key={t.text} href="#jadwal" className="list">
                  {t.text}
                </a>
              ))}
              {!latest && !today.length && <p>Belum ada pengingat hari ini.</p>}
            </>
          )}
        </Modal>
      )}
      {toast}
    </div>
  );
}
