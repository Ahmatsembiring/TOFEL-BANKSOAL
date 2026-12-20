import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Flag,
  Timer,
  LogOut,
  Highlighter,
  Languages,
  Plus,
  Minus,
} from "lucide-react";
import { resume, useData, save, current, toast, setPrefs, go, start } from "./store";
import {
  duration,
  completePractice,
  diagnosticMinutes,
  full,
  names,
  secs,
  sets,
  ready,
  pack,
  eligible,
  segments,
  clock,
  timeLeft,
  toggle,
  nextSection,
  sessionBoard,
  type Sec,
  unfinished,
  type Run,
  type Question,
} from "./model";
import { Mark, Bar, Modal, Page, Badge, SaveStatus } from "./ui";
import { AudioCheck, Player, stop } from "./audio";
import { AddWord } from "./pages";
import { notes, deck } from "./lessons";
import { Explanation, PersonalNote } from "./explain";
import "./study.css";
import { online } from "./online";
import original from "../data/directions.json";
import { Report } from "./issues";
import { translateEnglish } from "./translation";
const directions = {
  L: "Listen to the recording and the question. Choose the best answer. The recording will not be repeated.",
  S: "For questions 1–15, choose the word or phrase that best completes the sentence. For questions 16–40, choose the underlined part that must be changed.",
  R: "Read each passage and choose the best answer based on what is stated or implied in the passage.",
};
function focus() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => toast("Layar penuh tidak didukung."));
}
export function Exam() {
  const data = useData();
  const { questions, passages } = data;
  const [run] = unfinished(data);
  const [set, select] = useState(0),
    [checked, check] = useState(false),
    [part, choose] = useState<Sec | "all" | null>(null);
  const qs = pack(questions, set),
    complete = eligible(qs, passages),
    playable = completePractice(qs, passages);
  const list = qs.filter((q) => part === "all" || part === q.sec);
  const hasListening = list.some((q) => q.sec === "L");
  useEffect(() => stop, []);
  return (
    <>
      <Page
        title="Simulasi TOEFL"
        sub="Pilih paket dan bagian yang akan diuji."
        action={
          run && (
            <button type="button" onClick={() => resume(run)} className="btn primary">
              Lanjutkan sesi
            </button>
          )
        }
      />
      <div className="stack">
        <div className="card stack">
          <div className="row wrap">
            {sets.map((v, j) => (
              <button
                type="button"
                className={"btn " + (j === set ? "primary" : "")}
                key={v}
                onClick={() => {
                  select(j);
                  check(false);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="spread wrap">
            <div>
              <h2>{sets[set]} · 140 soal</h2>
              <p>115 menit · {qs.filter((q) => q.verified).length} soal divalidasi</p>
            </div>
            <button type="button" className="btn primary" disabled={!playable} onClick={() => choose("all")}>
              {complete || !playable ? "Simulasi penuh" : "Simulasi penuh · Latihan"}
            </button>
          </div>
          {!complete && (
            <div className="hint">
              {playable
                ? "Mode latihan tersedia untuk 140 soal. Sebagian kunci masih perlu diperiksa. Hasil berupa skor mentah untuk evaluasi pribadi."
                : "Simulasi penuh membutuhkan seluruh soal, bacaan dan tiga jenis Listening."}
              {!playable && set === 0 && completePractice(pack(questions, 1), passages) && (
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    select(1);
                    check(false);
                  }}
                >
                  Buka Paket B <ChevronRight />
                </button>
              )}
            </div>
          )}
        </div>
        <div className="three">
          {secs.map((s) => {
            const a = qs.filter((q) => q.sec === s),
              ok = a.filter(ready).length;
            return (
              <div key={s} className="card stack">
                <div>
                  <Badge s={s} />
                </div>
                <h2>
                  {a.length} soal · {duration[s]} menit
                </h2>
                <p>
                  {ok !== a.length
                    ? a.length - ok + " soal perlu audio atau transkrip."
                    : a.every((q) => q.verified)
                      ? "Semua kunci dan pilihan di bagian ini sudah diperiksa."
                      : s === "L"
                        ? set === 0
                          ? "Paket A berisi dialog pendek saja. Tiga kunci perlu dikonfirmasi."
                          : "Audio siap diputar."
                        : "Boleh kembali ke soal dalam bagian yang sama."}
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => choose(s)}
                  disabled={!ok || ok !== a.length}
                >
                  Uji {names[s]} <ChevronRight />
                </button>
              </div>
            );
          })}
        </div>
        <div className="card">
          <h2>Ketentuan ujian</h2>
          <p>
            Waktu berjalan sejak ujian dimulai, termasuk saat tab ditutup. Jawaban tersimpan otomatis. Setiap
            bagian yang berakhir dikunci. Hasil menggunakan skor mentah.
          </p>
          <p>
            Listening diputar sekali. Setelah audio selesai, pilih jawaban dalam 12 detik. Soal berganti
            otomatis.
          </p>
        </div>
      </div>
      {part && (
        <Modal
          title={sets[set] + " · " + (part === "all" ? "Simulasi penuh" : names[part])}
          close={() => {
            choose(null);
            check(false);
            stop();
          }}
        >
          <div className="stack">
            {list.some((q) => q.adapted) && (
              <p>
                Naskah Listening pengganti dibacakan dengan suara sintetis. Sebagian soal masih perlu
                ditinjau.
              </p>
            )}
            {secs
              .filter((s) => s === part || part === "all")
              .map((s) => (
                <div key={s}>
                  <h3>
                    {full[s]} · {duration[s]} menit
                  </h3>
                  <p lang="en">{directions[s]}</p>
                  <details>
                    <summary>Instruksi asli · Practice Test Two</summary>
                    {original
                      .filter((d) => d.sec === s)
                      .map((d) => (
                        <div key={d.page}>
                          {online ? (
                            <b>Halaman {d.page}</b>
                          ) : (
                            <a
                              className="link"
                              href={"/source/5#page=" + d.page}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Halaman {d.page}
                            </a>
                          )}
                          <p lang="en">{d.text}</p>
                        </div>
                      ))}
                  </details>
                </div>
              ))}
            {hasListening && <AudioCheck onReady={check} />}
            <button
              type="button"
              className="btn primary"
              disabled={hasListening && !checked}
              onClick={() => {
                stop();
                start(
                  list,
                  sets[set] +
                    " · " +
                    (part === "all"
                      ? complete
                        ? "Simulasi penuh"
                        : "Simulasi penuh (latihan)"
                      : names[part]),
                  true,
                );
              }}
            >
              Mulai ujian
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
function LanguageHelp({ text, translation }: { text: string; translation?: string }) {
  const [value, show] = useState(""),
    [word, add] = useState<string | null>(null);
  const selected = useRef("");
  function capture() {
    selected.current = window.getSelection()?.toString().trim() || "";
  }
  async function translate() {
    const t = selected.current || text;
    const known = deck.find((w) => w.word === t.toLowerCase());
    if (known) return show(known.meaning);
    if (!selected.current && translation) return show(translation);
    show("Menyiapkan terjemahan…");
    try {
      show(await translateEnglish(t));
    } catch {
      show(
        "Terjemahan lokal untuk teks ini belum tersedia. Gunakan browser dengan penerjemah Inggris–Indonesia atau tambahkan arti sendiri.",
      );
    }
  }
  return (
    <div className="stack">
      <div className="row wrap">
        <button type="button" className="link" onPointerDown={capture} onClick={translate}>
          <Languages />
          Terjemahkan
        </button>
        <button type="button" className="link" onPointerDown={capture} onClick={() => add(selected.current)}>
          <Plus />
          Kosakata
        </button>
      </div>
      {value && <p>{value}</p>}
      {word !== null && <AddWord text={word} close={() => add(null)} />}
    </div>
  );
}
function Passage({ q, exam, reveal }: { q: Question; exam: boolean; reveal: boolean }) {
  const { passages, prefs, highlights } = useData();
  const txt = passages[q.group] || "";
  const selection = useRef(""),
    ids = highlights[q.group] || [];
  const proof = reveal ? q.evidence || notes[q.id]?.[2] : "";
  const spans = [...ids, proof].filter(Boolean);
  const text = txt.split("\n");
  return (
    <section className="card passage">
      <div className="spread">
        <h3>Reading Passage</h3>
        <div className="row">
          <button
            type="button"
            title="Perkecil"
            onClick={() => setPrefs({ font: Math.max(14, prefs.font - 1) })}
          >
            <Minus />
          </button>
          <button
            type="button"
            title="Perbesar"
            onClick={() => setPrefs({ font: Math.min(27, prefs.font + 1) })}
          >
            <Plus />
          </button>
          {!exam && (
            <button
              type="button"
              title="Sorot teks terpilih"
              onPointerDown={() => {
                selection.current = window.getSelection()?.toString().trim() || "";
              }}
              onClick={() => {
                const t = selection.current;
                if (!t || !txt.includes(t)) return toast("Pilih teks dalam bacaan terlebih dahulu.");
                save({ highlights: { ...highlights, [q.group]: toggle(ids, t) } });
              }}
            >
              <Highlighter />
            </button>
          )}
        </div>
      </div>
      <article lang="en" className="english" style={{ fontSize: prefs.font }}>
        {text.map((l, i) => {
          const parts = l.split(/(\s+)/);
          let pos = 0;
          return (
            <div className="lineText" key={i}>
              <small>{i + 1}</small>
              <span>
                {parts.map((v, j) => {
                  const start = pos;
                  pos += v.length;
                  return !exam &&
                    spans.some((t) =>
                      t
                        ?.split("\n")
                        .some(
                          (a) =>
                            a && l.includes(a) && start >= l.indexOf(a) && start < l.indexOf(a) + a.length,
                        ),
                    ) ? (
                    <mark key={j}>{v}</mark>
                  ) : (
                    v
                  );
                })}
              </span>
            </div>
          );
        })}
      </article>
      {!exam && (
        <>
          <small>Pilih kata atau paragraf untuk menerjemahkan dan menyimpan kosakata.</small>
          <LanguageHelp text={txt} />
        </>
      )}
    </section>
  );
}
function patchRun(p: Partial<Run>) {
  const r = current().run;
  if (r) save({ run: { ...r, ...p } });
}
export function Session() {
  const { run, questions } = useData();
  const r = run!,
    map = new Map(questions.map((q) => [q.id, q])),
    id = r.ids[r.index],
    q = map.get(id)!,
    s = q.sec;
  const exam = r.exam,
    listen = exam && s === "L",
    answer = r.answers[id] || "",
    shown = !!answer && !exam;
  const [, refresh] = useState(0),
    [dialog, ask] = useState(""),
    [advanceAt, setAdvance] = useState(0);
  const [trans, show] = useState(false);
  const { board, position, answered } = sessionBoard(r, map);
  const last = board.at(-1)!.i === r.index;
  const elapsed = useRef(0);
  const spent = () => ({ ...current().run!.spent, [id]: (current().run!.spent[id] || 0) + elapsed.current });
  function jump(i: number, deadline = r.deadline) {
    const t = spent();
    elapsed.current = 0;
    setAdvance(0);
    show(false);
    ask("");
    patchRun({ index: i, spent: t, deadline });
    document.querySelector(".paper")?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }
  function end() {
    const a = current().run;
    if (!a || a.id !== r.id || a.index !== r.index) return;
    const n = exam ? nextSection(a, map) : -1;
    if (n >= 0) {
      const endAt =
        Math.min(a.deadline, Date.now()) +
        (r.diagnostic ? diagnosticMinutes : duration)[map.get(a.ids[n])!.sec] * 60000;
      jump(n, endAt);
      return;
    }
    const t = spent();
    const items = a.ids.map((k) => {
      const x = map.get(k)!;
      return {
        id: k,
        key: x.key,
        sec: x.sec,
        topic: x.topic,
        answer: a.answers[k] || "",
        answeredAt: a.answers[k] ? (a.answeredAt?.[k] ?? a.started) : undefined,
        seconds: t[k] || 0,
      };
    });
    const result = { id: r.id, items, end: Date.now(), title: r.title, exam, diagnostic: r.diagnostic };
    save({ run: null, history: [...current().history, result] });
    go("hasil/" + r.id);
  }
  const onTick = useEffectEvent(() => {
    if (!current().run) return;
    if (!document.hidden || exam) elapsed.current++;
    if (elapsed.current >= 5) {
      const t = spent();
      elapsed.current = 0;
      patchRun({ spent: t });
    }
    if (exam && timeLeft(r.deadline) === 0) end();
    else if (listen && advanceAt && timeLeft(advanceAt) === 0) {
      if (last) end();
      else jump(r.index + 1);
    }
    refresh((x) => x + 1);
  });
  useEffect(() => {
    const timer = window.setInterval(onTick, 1000);
    return () => clearInterval(timer);
  }, []);
  const recover = useEffectEvent(() => {
    if (listen && r.played.includes(id)) setAdvance(Date.now() + 12000);
  });
  useEffect(() => {
    if (id) recover();
  }, [id]);
  function choose(v: string) {
    if (exam && timeLeft(r.deadline) === 0) {
      end();
      return;
    }
    if (!shown)
      patchRun({
        answers: { ...r.answers, [id]: v },
        answeredAt: { ...r.answeredAt, [id]: r.answeredAt?.[id] ?? (r.answers[id] ? r.started : Date.now()) },
      });
  }
  const script = [q.context, q.script].filter(Boolean).join("\n");
  const firstInGroup = !q.group || map.get(r.ids[r.index - 1])?.group !== q.group;
  const parts = q.fix ? segments(q) : [];
  const goNext = () => (last ? ask("finish") : jump(r.index + 1));
  const tone = (j: number) =>
    shown && q.key === "ABCD"[j] ? " correct" : answer === "ABCD"[j] ? (shown ? " wrong" : " selected") : "";
  return (
    <div className="session">
      <div className="examHead">
        <div className="row">
          <img src="/logo.svg" width="32" alt="TOEFL 600+" />
          <b>
            {exam ? "Ujian" : "Latihan"} · {names[s]}
          </b>
        </div>
        <div className="row">
          <b className="row">
            <Timer size={17} />
            {clock(exam ? timeLeft(r.deadline) : statsTime(r) + elapsed.current)}
          </b>
          <button type="button" title="Layar penuh" onClick={focus}>
            <Maximize />
          </button>
          <button type="button" title="Simpan dan keluar" onClick={() => ask("leave")}>
            <LogOut />
          </button>
        </div>
      </div>
      <main>
        <div className="spread">
          <b>{r.title}</b>
          <div className="row">
            <SaveStatus />
            <small>
              {answered} / {board.length} dijawab
            </small>
          </div>
        </div>
        <Bar value={(100 * answered) / board.length} />
        <div className={s === "R" ? "reading" : "working"}>
          {s === "R" && <Passage key={q.group} q={q} exam={exam} reveal={shown} />}
          <section className="card paper stack">
            <div className="spread">
              <div className="row wrap">
                <Badge s={s} />
                <b>Soal {position}</b>
              </div>
              {!exam ? (
                <Mark q={q} />
              ) : (
                !listen && (
                  <button
                    type="button"
                    title="Tandai"
                    className={r.flags.includes(id) ? "blue" : ""}
                    onClick={() => patchRun({ flags: toggle(r.flags, id) })}
                  >
                    <Flag fill={r.flags.includes(id) ? "currentColor" : "none"} />
                  </button>
                )
              )}
            </div>
            {!exam && (
              <small>
                {q.topic} · {q.verified ? "Divalidasi" : q.disputed ? "Kunci meragukan" : "Perlu ditinjau"}
              </small>
            )}
            {!exam && !shown && <Report key={id} id={id} />}
            {s === "L" && (
              <>
                {q.adapted && !q.audio && <small>Naskah latihan · Suara sintetis</small>}
                <Player
                  includeContext={!exam || firstInGroup}
                  key={q.id}
                  q={q}
                  exam={exam}
                  used={r.played.includes(id)}
                  onPlay={() => {
                    if (exam) patchRun({ played: [...r.played, id] });
                  }}
                  onFail={() => {
                    const active = current().run;
                    if (exam && active && active.ids[active.index] === id)
                      patchRun({ played: active.played.filter((k) => k !== id) });
                  }}
                  onEnd={() => {
                    if (exam) setAdvance(Date.now() + 12000);
                  }}
                />
                {listen && advanceAt > 0 && <small>Berikutnya dalam {timeLeft(advanceAt)} detik</small>}
                {!exam && (
                  <>
                    <button type="button" className="link" onClick={() => show(!trans)}>
                      {trans ? "Sembunyikan" : "Tampilkan"} transkrip
                    </button>
                    {trans && (
                      <div className="stack">
                        <div className="pre english">{script || "Belum ada transkrip."}</div>
                        <LanguageHelp text={script} translation={q.translation || notes[q.id]?.[1]} />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {parts.length > 0 ? (
              <>
                <p>Choose the underlined part that must be changed.</p>
                <div className="sentence english" lang="en">
                  {parts.map((v, i) =>
                    i % 2 ? (
                      <button
                        type="button"
                        disabled={shown}
                        className={tone((i - 1) / 2)}
                        key={i}
                        onClick={() => choose("ABCD"[(i - 1) / 2])}
                      >
                        {v}
                        <small>{"ABCD"[(i - 1) / 2]}</small>
                      </button>
                    ) : (
                      v
                    ),
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="english" lang="en">
                  {q.stem || "Choose the best answer."}
                </div>
                <div className="choices">
                  {q.options.map((v, i) => (
                    <button
                      type="button"
                      key={i}
                      lang="en"
                      disabled={shown}
                      onClick={() => choose("ABCD"[i])}
                      className={"option" + tone(i)}
                    >
                      <b>{"ABCD"[i]}</b>
                      {v}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="spread">
              {!listen && (
                <button
                  type="button"
                  className="btn"
                  disabled={r.index === board[0].i}
                  onClick={() => jump(r.index - 1)}
                >
                  <ChevronLeft />
                  Kembali
                </button>
              )}
              <button type="button" className="btn primary" onClick={goNext}>
                {last ? "Selesaikan" : "Berikutnya"}
                <ChevronRight />
              </button>
            </div>
            {!exam && !shown && <PersonalNote key={q.id} id={q.id} />}
            {shown && <Explanation key={q.id} q={q} answer={answer} />}
          </section>
          {s !== "R" && navigatorPanel()}
        </div>
        {s === "R" && navigatorPanel()}
      </main>
      {dialog && (
        <Modal title={dialog === "leave" ? "Simpan dan keluar?" : "Akhiri bagian ini?"} close={() => ask("")}>
          <p>
            {dialog === "leave"
              ? exam
                ? "Waktu ujian tetap berjalan. Audio yang telah diputar tidak dapat diulang."
                : "Sesi dapat dilanjutkan dari dashboard."
              : board.length - answered + " soal belum dijawab. Jawaban akan dikunci."}
          </p>
          <div className="row">
            <button type="button" className="btn" onClick={() => ask("")}>
              Batal
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                if (dialog === "leave") {
                  patchRun({ spent: spent() });
                  go("dashboard");
                } else end();
              }}
            >
              {dialog === "leave" ? "Keluar" : "Konfirmasi"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
  function navigatorPanel() {
    return (
      <div className="card stack navigator">
        <h3>Navigasi soal</h3>
        <div className="numbers">
          {board.map(({ q: a, i }, j) => (
            <button
              type="button"
              disabled={listen}
              title={r.flags.includes(a.id) ? "Ditandai" : r.answers[a.id] ? "Terjawab" : "Belum dijawab"}
              key={a.id}
              className={
                (r.answers[a.id] ? "filled " : "") +
                (i === r.index ? "active " : "") +
                (r.flags.includes(a.id) ? "flag" : "")
              }
              onClick={() => jump(i)}
            >
              {j + 1}
            </button>
          ))}
        </div>
        <small>Terisi = dijawab · Bingkai = aktif{exam && !listen ? " · Jingga = ditandai" : ""}</small>
        <button type="button" className="btn" onClick={() => ask("finish")}>
          {exam ? "Akhiri bagian" : "Akhiri latihan"}
        </button>
      </div>
    );
  }
}
function statsTime(r: Run) {
  return Object.values(r.spent).reduce((a, b) => a + b, 0);
}
