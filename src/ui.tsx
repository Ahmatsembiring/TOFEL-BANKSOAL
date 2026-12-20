import { useEffect, useRef, type ReactNode } from "react";
import {
  CloudCheck,
  CloudOff,
  LoaderCircle,
  Headphones,
  BookOpen,
  SpellCheck,
  X,
  ArrowLeft,
  ChevronRight,
  Bookmark,
  Check,
  Inbox,
} from "lucide-react";
import { type Question, type Sec, names, toggle } from "./model";
import { useData, save, go, useSaveStatus, retrySave, download, current } from "./store";
import { online } from "./online";
export const icons = { L: Headphones, S: SpellCheck, R: BookOpen };
function backup() {
  download({ ...current(), version: 1 }, "TOEFL-cadangan");
}
export function SaveStatus() {
  const status = useSaveStatus();
  const saving = status === "saving";
  const label = saving ? "Menyimpan…" : "Tersimpan";
  if (status === "failed")
    return (
      <div className="syncError" role="alert">
        <CloudOff size={20} />
        <div>
          <b>Gagal menyimpan</b>
          <div>Periksa koneksi atau perubahan di perangkat lain. Unduh cadangan sebelum memuat ulang.</div>
        </div>
        <button className="btn" type="button" onClick={retrySave}>
          Coba lagi
        </button>
        <button className="link" type="button" onClick={backup}>
          Unduh cadangan
        </button>
      </div>
    );
  return (
    <span className={"syncStatus " + status} role="status" title={label}>
      {saving ? <LoaderCircle size={16} /> : <CloudCheck size={16} />}
      <span>{label}</span>
    </span>
  );
}

export function Badge({ s }: { s: Sec }) {
  const I = icons[s];
  return (
    <span className={"badge " + s}>
      <I size={21} />
      {names[s]}
    </span>
  );
}
export function Page({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="page">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  );
}
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row spread">
        <h2>{title}</h2>
        <button type="button" aria-label="Tutup" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Mark({ q }: { q: Question }) {
  const { marks } = useData();
  const active = marks.includes(q.id);
  return (
    <button
      type="button"
      className={active ? "blue" : ""}
      title="Simpan soal"
      onClick={() => save({ marks: toggle(marks, q.id) })}
    >
      <Bookmark fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Source({ q }: { q: Question }) {
  const { files } = useData();
  return (
    <div className="row wrap">
      {q.sources.map(([i, p]) =>
        online ? (
          <span className="tiny" key={i}>
            {files[i]} &middot; hlm. {p}
          </span>
        ) : (
          <a className="tiny" key={i} href={"/source/" + i + "#page=" + p} target="_blank" rel="noreferrer">
            {files[i]} · hlm. {p}
          </a>
        ),
      )}
    </div>
  );
}
export function Back({ path, label }: { path: string; label: string }) {
  return (
    <button type="button" className="link" onClick={() => go(path)}>
      <ArrowLeft />
      {label}
    </button>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="bar">
      <i style={{ width: Math.min(100, value) + "%" }} />
    </div>
  );
}
export function Task({ i }: { i: number }) {
  const { plan } = useData();
  const t = plan[i];
  return (
    <button
      type="button"
      className={"task " + (t.done ? "done" : "")}
      onClick={() => save({ plan: plan.map((a, j) => (i === j ? { ...a, done: !a.done } : a)) })}
    >
      <span>{t.done && <Check size={14} />}</span>
      {t.text}
      <ChevronRight size={15} />
    </button>
  );
}
export const dateLabel = (d: Date) =>
  d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export function SectionArt({ s }: { s: Sec }) {
  return (
    <svg className="art" viewBox="0 0 148 116" aria-hidden="true">
      <defs>
        <linearGradient id={"grad" + s} x2=".8" y2="1">
          <stop stopColor="var(--mid)" />
          <stop offset="1" stopColor="var(--ink)" />
        </linearGradient>
      </defs>
      <circle fill="var(--mid)" opacity=".14" r="48" cx="76" cy="57" />
      <g fill="var(--ink)">
        <path d="M21 41q0 6 6 6-6 1-6 7 0-6-6-7 6 0 6-6M115 8q0 9 9 9-9 1-9 10 0-9-9-10 9 0 9-9" />
        <circle cx="37" cy="20" r="2" />
        <circle cx="125" cy="76" r="2" />
      </g>
      <g transform="rotate(-12 75 58)" fill={"url(#grad" + s + ")"}>
        {s === "L" ? (
          <>
            <path d="M38 69V52a37 37 0 0 1 74 0v17" stroke="var(--ink)" fill="none" strokeWidth="10" />
            <path d="M38 49a37 37 0 0 1 73-5" stroke="var(--mid)" fill="none" strokeWidth="7" />
            {[0, 1].map((i) => (
              <g key={i} transform={i ? "translate(150 0) scale(-1 1)" : ""}>
                <rect x="30" y="57" width="25" height="35" rx="12" />
                <rect x="40" y="52" width="18" height="45" rx="9" fill="var(--ink)" />
                <rect x="44" y="54" width="15" height="41" rx="7" fill="var(--mid)" />
              </g>
            ))}
            <path d="M68 67v10m7-19v26m7-20v13" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : s === "S" ? (
          <>
            <rect x="39" y="20" width="69" height="85" rx="9" fill="var(--ink)" />
            <rect x="44" y="16" width="64" height="84" rx="8" fill="white" />
            <rect x="40" y="12" width="68" height="83" rx="7" />
            <path d="M51 12v83" stroke="#fff" opacity=".5" strokeWidth="2" />
            <text x="59" y="58" fontFamily="Georgia" fontSize="31" fontWeight="bold" fill="white">
              Aa
            </text>
            <path d="M60 69h37" stroke="white" strokeWidth="3" />
            <path d="M84 99l4-17 40-41 10 9-39 42z" fill="#ffc14d" />
            <path d="m84 99 4-17 11 10z" fill="#ffebbb" />
          </>
        ) : (
          <>
            <path d="M13 36q29-9 62 9 32-18 62-9v61q-31-9-62 4-31-13-62-4z" />
            <path d="M20 27q28-8 55 12 25-20 55-12v61q-28-4-55 9-28-13-55-9z" fill="#fff" />
            <path d="M75 39q25-20 55-12v61q-28-4-55 9z" fill="#d6f7ef" />
            {[42, 52, 62, 72].map((y) => (
              <path
                key={y}
                d={"M30 " + y + "q16-1 34 7m22 0q18-8 34-7"}
                stroke="var(--mid)"
                strokeWidth="3"
                fill="none"
              />
            ))}
            <path fill="#ff9d50" d="M98 26v33l7-7 6 4V24z" />
          </>
        )}
      </g>
    </svg>
  );
}
