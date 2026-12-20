import { useState } from "react";
import {
  Bookmark,
  Trophy,
  Play,
  ClipboardList,
  ArrowRight,
  Target,
  Check,
  CheckCheck,
  ChevronRight,
  CalendarDays,
  Goal,
  SlidersHorizontal,
  Clock3,
} from "lucide-react";
import {
  diagnosticQuestions,
  stats,
  breakdown,
  dateKey,
  day,
  secs,
  names,
  clock,
  sessionBoard,
  dailyCounts,
  unfinished,
  sets,
  docs,
  type Run,
  type Result,
  type Item,
  ready,
} from "./model";
import { go, start, useData, section, resume, setPrefs } from "./store";
import { AudioCheck } from "./audio";
import { Modal, Bar, Empty, Page, SectionArt, Task, Badge, dateLabel, Back } from "./ui";
import { Explanation } from "./explain";
import "./dashboard.css";
export function SessionReminder({ run }: { run: Run }) {
  const { questions } = useData();
  const map = new Map(questions.map((q) => [q.id, q]));
  const { board, position, answered } = sessionBoard(run, map);
  const section = names[board[position - 1].q.sec];

  return (
    <section className="sessionReminder" aria-label="Posisi terakhir">
      <div className="resumeLabel">
        <Bookmark size={15} fill="currentColor" aria-hidden="true" />
        <span>Posisi terakhir{run.title !== section && ` · ${run.title}`}</span>
      </div>
      <strong>
        {section} · Soal {position} dari {board.length}
      </strong>
      <div className="resumeProgress">
        <Bar value={(answered / board.length) * 100} />
        <span>{answered} soal dijawab</span>
      </div>
      {run.exam && (
        <span className="resumeTimer">
          <Clock3 size={14} /> Waktu ujian tetap dihitung saat kamu keluar.
        </span>
      )}
    </section>
  );
}

export function Dashboard() {
  const data = useData();
  const { prefs, questions, history, passages } = data;
  const sessions = unfinished(data);
  const [run] = sessions;
  const items = history.flatMap((r) => r.items),
    answered = items.filter((i) => i.answer);
  const all = stats(answered),
    time = stats(items).seconds;
  const exams = history.filter((r) => r.exam && !r.diagnostic);
  const initial = history.findLast((r) => r.diagnostic);
  const placement = diagnosticQuestions(questions, passages);
  const [preparing, prepare] = useState(false),
    [heard, confirmAudio] = useState(false);
  const weak = breakdown(items).find((x) => x.acc < 85);
  const training = questions.filter(
    (q) => ready(q) && (!q.disputed || q.verified) && q.topic === weak?.topic,
  );
  const startQuick = () =>
    run
      ? resume(run)
      : start(
          (training.length ? training : section("L").filter((q) => !q.disputed || q.verified)).slice(0, 5),
          weak ? "Latihan adaptif" : "Latihan awal",
        );
  const metrics = [
    { icon: CheckCheck, name: "Soal dikerjakan", val: all.total, unit: "soal", color: "blueTone" },
    { icon: Target, name: "Akurasi", val: all.total ? all.acc + "%" : "—", unit: "", color: "green" },
    {
      icon: Clock3,
      name: "Waktu belajar",
      val: time >= 3600 ? Math.floor(time / 3600) : Math.floor(time / 60),
      unit: time >= 3600 ? "jam " + Math.floor((time % 3600) / 60) + " mnt" : "menit",
      color: "purple",
    },
    {
      icon: Trophy,
      name: "Skor terakhir",
      val: exams.length ? stats(exams.at(-1)!.items).correct : "—",
      unit: exams.length ? "/ " + exams.at(-1)!.items.length : "",
      color: "orange",
    },
  ];
  return (
    <div className="dash stack">
      <div className="hero">
        <div className="goal">
          <Trophy size={15} />
          Target skor {prefs.target}+
        </div>
        <h1>Halo, {prefs.name}!</h1>
        {run ? (
          <SessionReminder run={run} />
        ) : (
          <p>
            {weak
              ? "Mari perkuat pemahamanmu tentang " + weak.topic + "."
              : "Master English. Reach Your Target."}
          </p>
        )}
        <div className="row">
          <button type="button" className="btn white" onClick={startQuick}>
            <Play fill="currentColor" />
            {run ? "Lanjutkan sesi" : "Mulai latihan"}
          </button>
          <button type="button" className="btn glass" onClick={() => go("simulasi")}>
            <ClipboardList />
            Simulasi TOEFL
          </button>
        </div>
      </div>
      {sessions.length > 1 && (
        <a href="#riwayat" className="link">
          Lihat semua sesi yang belum selesai ({sessions.length}) <ArrowRight />
        </a>
      )}
      {!run && (!initial || stats(initial.items).blank > 0) && placement.length > 0 && (
        <section className="card spread wrap placement">
          <div>
            <h2>Tes kemampuan awal</h2>
            <p>9 soal · 10 menit · Siapkan earphone. Audio diputar sekali.</p>
            <small>Listening 3 menit · Structure 3 menit · Reading 4 menit</small>
          </div>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              confirmAudio(false);
              prepare(true);
            }}
          >
            {initial ? "Ulangi tes awal" : "Mulai tes awal"} <ArrowRight />
          </button>
        </section>
      )}
      {preparing && (
        <Modal title="Persiapan tes awal" close={() => prepare(false)}>
          <div className="stack">
            <p>
              Kerjakan tiga soal per bagian. Waktu tetap berjalan saat tab ditutup. Pembahasan terbuka setelah
              tes selesai.
            </p>
            <AudioCheck onReady={confirmAudio} />
            <button
              type="button"
              className="btn primary"
              disabled={!heard}
              onClick={() => start(placement, "Tes kemampuan awal", true, true)}
            >
              Mulai sekarang
            </button>
          </div>
        </Modal>
      )}
      {initial && (
        <a className="link" href={"#hasil/" + initial.id}>
          Lihat evaluasi tes awal <ChevronRight />
        </a>
      )}
      <div className="four metrics">
        {metrics.map(({ icon: Icon, name, val, unit, color }) => (
          <div className={"card " + color} key={name}>
            <span className="icon">
              <Icon />
            </span>
            <div>
              <small>{name}</small>
              <strong>
                {val} <em>{unit}</em>
              </strong>
            </div>
          </div>
        ))}
      </div>
      <div className="splitDash">
        <div className="practice">
          <div className="spread">
            <h2>Latihan per bagian</h2>
            <a href="#bank" className="link">
              Bank soal <ArrowRight />
            </a>
          </div>
          <div className="three">
            {secs.map((s) => {
              const qs = questions.filter((q) => q.sec === s),
                n = new Set(answered.filter((i) => i.sec === s).map((i) => i.id)).size;
              return (
                <a key={s} href={"#" + s} className={"course " + s}>
                  <div className="artwrap">
                    <SectionArt s={s} />
                  </div>
                  <div className="coursebody">
                    <div className="spread">
                      <h3>{names[s]}</h3>
                      <ChevronRight size={17} />
                    </div>
                    <small>{qs.length} soal</small>
                    <Bar value={(n / qs.length) * 100} />
                    <small>{n} selesai</small>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
        <Daily />
      </div>
      <div className="splitDash">
        <Trend history={history} />
        <div className="card">
          <div className="spread">
            <h2>Rekomendasi</h2>
            <Goal color="var(--blue)" size={21} />
          </div>
          <h3 className="rec">{weak?.topic || "Kenali format TOEFL"}</h3>
          <p>
            {weak
              ? "Akurasi " +
                weak.acc +
                "% dalam " +
                weak.total +
                " soal. Ulangi materi ini dengan latihan terarah."
              : "Pelajari tiga bagian tes dan cara memilih jawaban sebelum memulai latihan."}
          </p>
          <a className="link" href={weak ? "#bank/" + encodeURIComponent(weak.topic) : "#belajar"}>
            {weak ? "Buka latihan" : "Pelajari materi"} <ArrowRight />
          </a>
        </div>
      </div>
      <div className="card">
        <div className="spread">
          <h2>Aktivitas terakhir</h2>
          <a className="link" href="#riwayat">
            Lihat semua <ArrowRight />
          </a>
        </div>
        <HistoryRows list={history.slice(-4)} />
      </div>
      <Summary />
    </div>
  );
}
function Daily() {
  const data = useData();
  const { prefs, plan } = data;
  const [editing, edit] = useState(false);
  const byDay = dailyCounts(data);
  const count = (d: Date) => byDay.get(dateKey(d)) ?? 0;
  const n = count(day()),
    goal = prefs.daily,
    percent = Math.min(100, Math.round((n / goal) * 100));
  const first = (day().getDay() + 6) % 7;
  return (
    <div className="card daily">
      <div className="spread">
        <h2>Target harian</h2>
        <button type="button" title="Atur target" onClick={() => edit(true)}>
          <SlidersHorizontal />
        </button>
      </div>
      {editing && (
        <Modal title="Target harian" close={() => edit(false)}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              setPrefs({ daily: Number(new FormData(event.currentTarget).get("daily")) });
              edit(false);
            }}
          >
            <label>
              Soal per hari
              <input type="number" name="daily" min="1" max="500" required defaultValue={prefs.daily} />
            </label>
            <p>
              Jawaban pertama tiap soal dalam satu sesi dihitung pada hari kamu menjawabnya, meski sesinya
              belum selesai.
            </p>
            <button type="submit" className="btn primary">
              Simpan target
            </button>
          </form>
        </Modal>
      )}
      <div className="row dailyBody">
        <div
          className="ring"
          style={{ background: "conic-gradient(var(--blue) " + percent + "%,var(--line) 0)" }}
        >
          <b>{percent}%</b>
        </div>
        <div>
          <strong>
            {n} <small>/ {goal} soal</small>
          </strong>
          <p>{n >= goal ? "Target tercapai!" : n === 0 ? "Ayo mulai hari ini!" : goal - n + " soal lagi"}</p>
        </div>
      </div>
      <div className="week">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((l, i) => {
          const d = day(i - first);
          return (
            <div
              key={l}
              title={dateLabel(d) + " · " + count(d) + " soal"}
              className={count(d) >= goal ? "hit" : first === i ? "today" : ""}
            >
              <small>{l}</small>
              <span>{count(d) >= goal ? <Check size={14} /> : d.getDate()}</span>
            </div>
          );
        })}
      </div>
      {plan
        .map((t, i) => t.date === dateKey() && <Task key={i} i={i} />)
        .filter(Boolean)
        .slice(0, 1)}
    </div>
  );
}
function Trend({ history }: { history: Result[] }) {
  const [filter, set] = useState("Semua");
  const vals = history
    .filter((r) =>
      filter === "Semua" || filter === "Simulasi"
        ? filter === "Semua" || r.exam
        : r.items.some((i) => i.sec === filter),
    )
    .map((r) => stats(r.items.filter((i) => filter.length > 1 || i.sec === filter)).acc)
    .slice(-10);
  const points = vals.map((v, i) => [20 + (i * 450) / Math.max(1, vals.length - 1), 109 - v]);
  return (
    <div className="card chart">
      <div className="spread">
        <h2>Perkembangan akurasi</h2>
        <select aria-label="Filter grafik" value={filter} onChange={(e) => set(e.target.value)}>
          <option>Semua</option>
          <option>Simulasi</option>
          {secs.map((s) => (
            <option key={s} value={s}>
              {names[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="plot">
        {[100, 75, 50, 25, 0].map((v) => (
          <small key={v}>{v}%</small>
        ))}
        {vals.length ? (
          <svg role="img" aria-label="Tren akurasi" viewBox="0 0 490 118" preserveAspectRatio="none">
            <polyline points={points.join(" ")} fill="none" stroke="var(--blue)" strokeWidth="2.5" />
            {points.map(([x, y], i) => (
              <circle key={x} cx={x} cy={y} r="4" fill="var(--blue)">
                <title>
                  Sesi {i + 1} · {vals[i]}%
                </title>
              </circle>
            ))}
          </svg>
        ) : (
          <span>Grafik akan muncul setelah latihan pertama.</span>
        )}
      </div>
    </div>
  );
}
export function SessionLibrary() {
  const data = useData();
  const [date, setDate] = useState("");
  const [source, setSource] = useState("");
  const [part, setPart] = useState("");
  const [view, setView] = useState("Semua");
  const [expanded, expand] = useState(false);
  const filterCount = [part, source, date].filter(Boolean).length;
  const map = new Map(data.questions.map((q) => [q.id, q]));
  function matches(at: number, title: string, ids: string[]) {
    if (date && dateKey(new Date(at)) !== date) return false;
    const named = sets.find((name) => title.startsWith(name + " · "));
    if (source && named && source !== named) return false;
    return ids.some((id) => {
      const q = map.get(id);
      return (
        (!part || q?.sec === part) &&
        (!source || named || q?.sources.some(([doc]) => doc === docs[sets.indexOf(source)]))
      );
    });
  }
  const active = unfinished(data).filter((r) => matches(r.started, r.title, r.ids));
  const done = data.history.filter((r) =>
    matches(
      r.end,
      r.title,
      r.items.map((item) => item.id),
    ),
  );
  const showOpen = view !== "Selesai" && active.length > 0;
  const showDone = view !== "Berlangsung" && done.length > 0;
  return (
    <>
      <Page
        title="Sesi & riwayat"
        sub="Lanjutkan latihan dari soal terakhir atau buka kembali hasil belajarmu."
      />
      <div className="stack">
        <div className="card stack sessionFilters" data-expanded={expanded}>
          <div className="spread wrap">
            <div className="row wrap">
              {["Semua", "Berlangsung", "Selesai"].map((tab) => (
                <button
                  type="button"
                  className={"btn" + (view === tab ? " primary" : "")}
                  key={tab}
                  aria-pressed={view === tab}
                  onClick={() => setView(tab)}
                >
                  {tab} ·{" "}
                  {tab === "Semua"
                    ? active.length + done.length
                    : tab === "Berlangsung"
                      ? active.length
                      : done.length}
                </button>
              ))}
            </div>
            <div className="row filterTools">
              <button
                type="button"
                className="link sessionFilterToggle"
                aria-expanded={expanded}
                aria-controls="sessionFilters"
                onClick={() => expand(!expanded)}
              >
                <SlidersHorizontal size={16} /> Filter{filterCount > 0 ? ` (${filterCount})` : ""}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setDate("");
                  setSource("");
                  setPart("");
                  setView("Semua");
                }}
              >
                Reset filter
              </button>
            </div>
          </div>
          <div id="sessionFilters" className="three">
            <label>
              Tanggal
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label>
              Paket soal
              <select aria-label="Paket soal" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">Semua paket</option>
                {sets.map((label) => (
                  <option key={label}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Bagian
              <select aria-label="Bagian" value={part} onChange={(e) => setPart(e.target.value)}>
                <option value="">Semua bagian</option>
                {secs.map((s) => (
                  <option key={s} value={s}>
                    {names[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <small>Tanggal mulai untuk sesi berlangsung dan tanggal selesai untuk hasil latihan.</small>
        </div>
        {showOpen && (
          <div className="stack">
            <h2>Belum selesai</h2>
            <div className="two">
              {active.map((run) => (
                <div className="card stack" key={run.id}>
                  <SessionReminder run={run} />
                  <div className="spread wrap">
                    <small>Mulai {new Date(run.started).toLocaleString("id-ID")}</small>
                    <button type="button" className="btn primary" onClick={() => resume(run)}>
                      Lanjutkan <ArrowRight />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {showDone && (
          <div className="card">
            <h2>Hasil latihan dan ujian</h2>
            <HistoryRows list={done} />
          </div>
        )}
        {!showOpen && !showDone && <Empty>Belum ada sesi yang cocok.</Empty>}
      </div>
    </>
  );
}

function HistoryRows({ list }: { list: Result[] }) {
  return list.length ? (
    [...list].reverse().map((r) => (
      <a className="list" key={r.id} href={"#hasil/" + r.id}>
        <CalendarDays />
        <div>
          <b>{r.title}</b>
          <p>
            {new Date(r.end).toLocaleString("id-ID")} · {r.items.length} soal
          </p>
        </div>
        <b>{stats(r.items).acc}%</b>
        <ChevronRight />
      </a>
    ))
  ) : (
    <Empty>Belum ada sesi yang selesai.</Empty>
  );
}
function Summary() {
  const { questions, history, prefs } = useData();
  const exams = history.filter((r) => r.exam && r.items.length === 140).map((r) => stats(r.items).correct);
  return (
    <div className="four">
      {[
        [
          "Soal dalam paket",
          questions.reduce((n, q) => n + q.sources.filter(([i]) => i > 0 && i < 6).length, 0),
        ],
        ["Soal unik", questions.length],
        ["Terbaik · 140 soal", exams.length ? Math.max(...exams) + "/140" : "—"],
        ["Target TOEFL", prefs.target + "+"],
      ].map(([k, v]) => (
        <div key={k} className="card stack">
          <small>{k}</small>
          <h2>{v}</h2>
        </div>
      ))}
    </div>
  );
}
function Skills({ items }: { items: Item[] }) {
  const scores = secs.map((s) => stats(items.filter((i) => i.sec === s)));
  const triangle = (v: number[]) =>
    v.map((r, j) => [100 + r * 0.75 * Math.sin(j * 2.0944), 92 - r * 0.75 * Math.cos(j * 2.0944)]).join(" ");
  return (
    <div className="two">
      <div className="card stack">
        <h2>Kemampuan per bagian</h2>
        {secs.map((s, j) => (
          <div className={s} key={s}>
            <div className="spread">
              <Badge s={s} />
              <small>
                {scores[j].correct}/{scores[j].total} · {clock(scores[j].seconds)} · {scores[j].acc}%
              </small>
            </div>
            <Bar value={scores[j].acc} />
          </div>
        ))}
      </div>
      <div className="card">
        <h2>Peta kemampuan</h2>
        <svg role="img" aria-label="Radar kemampuan" width="100%" height="175" viewBox="-20 0 240 155">
          {[25, 50, 75, 100].map((v) => (
            <polygon key={v} points={triangle([v, v, v])} fill="none" stroke="var(--line)" />
          ))}
          <polygon
            points={triangle(scores.map((v) => v.acc))}
            fill="#4571ed44"
            stroke="var(--blue)"
            strokeWidth="2"
          />
          <g fontSize="11" textAnchor="middle" fill="var(--sub)">
            <text x="100" y="12">
              Listening
            </text>
            <text x="164" y="148">
              Structure
            </text>
            <text x="35" y="148">
              Reading
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
function Topics({ items }: { items: Item[] }) {
  const rows = breakdown(items);
  return (
    <div className="card">
      <h2>Performa per topik</h2>
      {!rows.length ? (
        <Empty>Selesaikan latihan untuk mengetahui topik terlemah.</Empty>
      ) : (
        <>
          <p>
            {rows[0].acc < 100
              ? "Prioritas belajar berikutnya adalah " + rows[0].topic + "."
              : "Semua jawaban benar."}
          </p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Topik</th>
                  <th>Benar</th>
                  <th>Salah</th>
                  <th>Kosong</th>
                  <th>Akurasi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.topic}>
                    <td>
                      <a href={"#bank/" + encodeURIComponent(r.topic)}>{r.topic}</a>
                    </td>
                    <td>{r.correct}</td>
                    <td>{r.wrong}</td>
                    <td>{r.blank}</td>
                    <td>{r.acc}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
export function Analytics() {
  const data = useData();
  const counts = dailyCounts(data);
  const { history } = data,
    items = history.flatMap((r) => r.items);
  return (
    <>
      <Page title="Progres & analitik" sub="Akurasi, waktu, dan pola belajar dari sesi yang sudah selesai." />
      <div className="stack">
        <Summary />
        <Skills items={items} />
        <Trend history={history} />
        <div className="card">
          <h2>Aktivitas 12 minggu terakhir</h2>
          <div className="heat">
            {Array.from({ length: 84 }, (_, i) => {
              const d = day(i - 83),
                n = counts.get(dateKey(d)) ?? 0;
              return (
                <i
                  key={i}
                  title={dateLabel(d) + " · " + n + " soal"}
                  style={{
                    background: n ? "var(--green)" : "var(--line)",
                    opacity: n ? Math.min(1, 0.38 + n * 0.03) : 1,
                  }}
                />
              );
            })}
          </div>
        </div>
        <Topics items={items} />
        <div className="card">
          <div className="spread wrap">
            <h2>Riwayat belajar</h2>
            <a className="link" href="#riwayat">
              Filter riwayat <ArrowRight />
            </a>
          </div>
          <HistoryRows list={history} />
        </div>
      </div>
    </>
  );
}
function Evaluation({ result }: { result: Result }) {
  const ranking = secs
    .map((s) => ({ sec: s, ...stats(result.items.filter((i) => i.sec === s)) }))
    .filter((x) => x.total)
    .sort((a, b) => a.acc - b.acc);
  const weakest = ranking[0],
    overall = stats(result.items);
  if (!weakest) return null;
  const incomplete = overall.blank > 0;
  return (
    <div className="card stack">
      <h2>{result.diagnostic ? "Gambaran kemampuan awal" : "Evaluasi ujian"}</h2>
      <p>
        {incomplete
          ? "Masih ada soal kosong. Akurasi mencakup semua nomor."
          : overall.acc >= 85
            ? "Pemahaman kuat pada soal yang dikerjakan."
            : overall.acc >= 60
              ? "Dasar sudah terbentuk. Perdalam bagian yang paling sering keliru."
              : "Mulai dari konsep dasar dan latihan terarah."}
      </p>
      {result.diagnostic && (
        <small>Tes singkat ini hanya menunjukkan hasil sembilan soal dan tidak memprediksi skor resmi.</small>
      )}
      {ranking.map((x) => (
        <div className="spread" key={x.sec}>
          <b>{names[x.sec]}</b>
          <span>
            {x.correct}/{x.total} benar · {x.blank} kosong · {x.acc}%
          </span>
        </div>
      ))}
      {overall.acc < 100 && (
        <a className="link" href={"#" + weakest.sec}>
          Latih {names[weakest.sec]} <ChevronRight />
        </a>
      )}
    </div>
  );
}
export function ResultView({ id }: { id: string }) {
  const { history, questions } = useData(),
    r = history.find((a) => a.id === id);
  if (!r) return <Empty>Hasil tidak ditemukan.</Empty>;
  const a = stats(r.items),
    prev = history
      .slice(0, history.indexOf(r))
      .reverse()
      .find((x) => x.title === r.title);
  return (
    <div className="stack">
      <Back path="dashboard" label="Dashboard" />
      <div className="card">
        <Page
          title={r.title}
          sub={"Skor mentah " + a.correct + " dari " + a.total + " · " + clock(a.seconds) + " (mnt/dtk)"}
          action={
            <a className="btn primary" href="#ulasan">
              Tinjau kesalahan
            </a>
          }
        />
        <div className="four">
          {["Benar", "Salah", "Kosong", "Akurasi"].map((v, i) => (
            <div key={v}>
              <small>{v}</small>
              <h1>{[a.correct, a.wrong, a.blank, a.acc + "%"][i]}</h1>
            </div>
          ))}
        </div>
        {prev && <p>Akurasi sebelumnya {stats(prev.items).acc}%.</p>}
        <p>
          Skor mentah mengikuti kunci tersimpan. Tabel konversi untuk paket ini tidak tersedia, sehingga skor
          TOEFL dan pencapaian target belum dapat dihitung.
        </p>
      </div>
      {r.exam && <Evaluation result={r} />}
      <Skills items={r.items} />
      <Topics items={r.items} />
      <div className="card">
        <h2>Pembahasan</h2>
        {r.items.map((i, j) => {
          const q = questions.find((q) => q.id === i.id);
          return (
            q && (
              <details key={i.id}>
                <summary>
                  {j + 1}. {i.topic} · {i.answer || "Kosong"} → {i.key}
                </summary>
                <Explanation q={{ ...q, key: i.key }} answer={i.answer} />
              </details>
            )
          );
        })}
      </div>
    </div>
  );
}
