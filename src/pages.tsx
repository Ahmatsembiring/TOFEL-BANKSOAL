import { useEffect, useState, useEffectEvent } from "react";
import { ArrowRight, Check, Play, Volume2, Shuffle, Download, Plus } from "lucide-react";
import {
  dailyCounts,
  type Sec,
  type Run,
  type Word,
  type Question,
  day,
  dateKey,
  names,
  secs,
  full,
  toggle,
  mistakes,
  breakdown,
  grouped,
  ready,
  shuffle,
} from "./model";
import { current, save, setPrefs, start, download, toast, useData, section } from "./store";
import { AudioSettings, speak, stop } from "./audio";
import { Page, Bar, Task, Badge, Empty, Modal, SectionArt, dateLabel } from "./ui";
import { rule, lessons, deck } from "./lessons";
import { Explanation } from "./explain";
import { online, mayEdit } from "./online";
import { Logout } from "./access";
export { Bank } from "./bank";
export function Learn({ sec }: { sec?: Sec }) {
  const { topics, learned, history, questions } = useData();
  const [tab, set] = useState<Sec>(sec || "L");
  const [level, choose] = useState("");
  const all = section(tab).filter((x) => !level || x.level === level);
  const cat = tab === "S" ? topics : Object.keys(lessons).slice(...(tab === "L" ? [0, 3] : [3]));
  const weak = breakdown(history.flatMap((r) => r.items).filter((i) => i.sec === tab)).find(
    (t) => t.acc < 85 && all.some((q) => q.topic === t.topic),
  );
  const priority = all.filter((x) => x.topic === weak?.topic);
  return (
    <>
      <Page
        title={sec ? full[sec] : "Belajar TOEFL"}
        sub="Baca konsep, pelajari contoh, lalu uji pemahamanmu."
      />
      <div className="stack">
        <div className="three">
          {secs.map((s) => (
            <button
              type="button"
              className={"card subject " + s + (s === tab ? " selected" : "")}
              key={s}
              onClick={() => {
                set(s);
                choose("");
                if (sec) location.hash = s;
              }}
            >
              <SectionArt s={s} />
              <div>
                <h3>{names[s]}</h3>
                <small>{section(s).length} soal latihan</small>
              </div>
            </button>
          ))}
        </div>
        <div className="card stack">
          <div className="spread wrap">
            <h2>{full[tab]}</h2>
            <select aria-label="Kesulitan" value={level} onChange={(e) => choose(e.target.value)}>
              <option value="">Semua tingkat</option>
              {["Dasar", "Menengah", "Lanjut"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          {tab === "L" && (
            <p>
              {questions.filter((q) => q.sec === "L" && ready(q)).length} soal siap diputar. Naskah latihan
              ditulis untuk melengkapi audio yang tidak tersedia. Teks diputar dengan suara sintetis kecuali
              jika ada rekaman.
            </p>
          )}
          <div className="row wrap">
            <button
              type="button"
              className="btn primary"
              disabled={!all.length}
              onClick={() => start(all.slice(0, 10), names[tab])}
            >
              <Play />
              Latihan terarah
            </button>
            <button
              type="button"
              className="btn"
              disabled={!all.length}
              onClick={() => start(grouped(all, 10), "Acak · " + names[tab])}
            >
              <Shuffle />
              Latihan acak
            </button>
            <button
              type="button"
              className="btn"
              disabled={!weak}
              onClick={() => start(grouped(priority, 10), "Adaptif · " + weak?.topic)}
            >
              Adaptif {weak ? "· " + weak.topic : "· perlu data latihan"}
            </button>
          </div>
        </div>
        <div className="card">
          <div className="spread">
            <h2>Materi {names[tab]}</h2>
            <small>
              {cat.filter((k) => learned.includes(k)).length} / {cat.length} dipelajari
            </small>
          </div>
          <br />
          {cat.map((k, i) => {
            const [tip, ex] = rule(k, topics),
              qs = all.filter((x) => x.topic === k);
            return (
              <details key={k} open={i === 0}>
                <summary>
                  {learned.includes(k) ? "✓ " : ""}
                  {tab === "L" ? "Part " + "ABC"[i] + " · " : i + 1 + ". "}
                  {k}
                </summary>
                <p>{tip}</p>
                <blockquote lang="en">{ex}</blockquote>
                <div className="row wrap">
                  <button type="button" className="btn" onClick={() => save({ learned: toggle(learned, k) })}>
                    <Check />
                    {learned.includes(k) ? "Sudah dipelajari" : "Tandai selesai"}
                  </button>
                  {qs.length ? (
                    <button type="button" className="btn primary" onClick={() => start(qs.slice(0, 10), k)}>
                      Latihan · {Math.min(10, qs.length)} soal
                    </button>
                  ) : (
                    <a className="link" href={"#bank/" + encodeURIComponent(k)}>
                      Cek sumber atau filter <ArrowRight />
                    </a>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </>
  );
}
export function Review() {
  const { questions, history } = useData(),
    [mode, set] = useState("Semua"),
    [topic, filter] = useState("");
  const m = mistakes(history);
  const list = questions.filter((q) => {
    const x = m.get(q.id);
    return (
      x &&
      (!topic || q.topic === topic) &&
      (mode === "Semua" ||
        (mode === "Sering salah"
          ? x.count > 1
          : mode === "Perlu diulang"
            ? x.due <= Date.now()
            : x.level < 3))
    );
  });
  return (
    <>
      <Page
        title="Tinjau kesalahan"
        sub="Pengulangan dijadwalkan setelah 1, 3, 7, 14, dan 30 hari. Tiga jawaban benar berurutan menandakan penguasaan."
      />
      <div className="stack">
        <div className="row wrap">
          <select value={mode} onChange={(e) => set(e.target.value)}>
            {["Semua", "Sering salah", "Belum dikuasai", "Perlu diulang"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select value={topic} onChange={(e) => filter(e.target.value)}>
            <option value="">Semua topik</option>
            {[...new Set([...m.values()].map((v) => v.last.topic))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn primary"
            disabled={!list.length}
            onClick={() => start(list.filter(ready).slice(0, 15), "Ulangi kesalahan")}
          >
            Latih kembali
          </button>
        </div>
        <div className="card">
          {!list.length && (
            <Empty>
              Belum ada kesalahan untuk filter ini.
              <a className="link" href="#bank">
                Buka bank soal
              </a>
            </Empty>
          )}
          {list.map((q) => {
            const v = m.get(q.id)!;
            return (
              <details key={q.id}>
                <summary>
                  {q.topic} #{q.n} · {v.count} kali salah ·{" "}
                  {v.level >= 3 ? "Dikuasai" : "Ulang " + dateKey(new Date(v.due))}
                </summary>
                <Explanation q={q} answer={v.last.answer} />
                {history.map((r) => {
                  const i = r.items.find((t) => t.id === q.id);
                  return (
                    i && (
                      <p key={r.id}>
                        {dateKey(new Date(r.end))} · {i.answer || "Kosong"} / {i.key} · {i.seconds} detik
                      </p>
                    )
                  );
                })}
              </details>
            );
          })}
        </div>
      </div>
    </>
  );
}
export function AddWord({ text, close }: { text: string; close: () => void }) {
  const { words } = useData();
  const [w, set] = useState<Word>(
    deck.find((v) => v.word === text.toLowerCase()) || {
      word: text,
      meaning: "",
      syn: "",
      ant: "",
      example: "",
      stage: 0,
      due: 0,
      kind: "Pribadi",
    },
  );
  return (
    <Modal title="Simpan kosakata" close={close}>
      <div className="stack">
        {(["word", "meaning", "example", "syn", "ant"] as const).map((k, i) => (
          <label key={k}>
            {["Kata", "Arti Indonesia", "Contoh", "Sinonim", "Antonim"][i]}
            <input value={w[k]} onChange={(e) => set({ ...w, [k]: e.target.value })} />
          </label>
        ))}
        <button
          type="button"
          className="btn primary"
          disabled={!w.word.trim() || !w.meaning.trim()}
          onClick={() => {
            save({ words: [w, ...words.filter((x) => x.word !== w.word)] });
            close();
          }}
        >
          Simpan
        </button>
      </div>
    </Modal>
  );
}
export function Words() {
  const { words } = useData(),
    [adding, add] = useState(false),
    [i, set] = useState(0),
    [flip, turn] = useState(false),
    [mode, change] = useState("Kartu"),
    [kind, filter] = useState("Semua"),
    [choice, pick] = useState("");
  const all = [...words, ...deck.filter((w) => !words.some((x) => x.word === w.word))];
  const a = all.filter(
    (w) => (kind === "Semua" || w.kind === kind) && (mode !== "Jatuh tempo" || w.due <= Date.now()),
  );
  const w = a[i % a.length];
  const [options, roll] = useState<string[]>([]);
  const changeOptions = useEffectEvent(() => {
    if (w)
      roll(
        shuffle([
          w.meaning,
          ...shuffle(all.filter((x) => x.word !== w.word))
            .slice(0, 3)
            .map((x) => x.meaning),
        ]),
      );
  });
  useEffect(() => {
    if (w?.word) changeOptions();
    return stop;
  }, [w?.word]);
  function next(good: boolean) {
    const stage = good ? w.stage + 1 : 0;
    const updated = { ...w, stage, due: Date.now() + [1, 3, 7, 14, 30][Math.min(stage, 4)] * 86400000 };
    save({
      words: words.some((x) => x.word === w.word)
        ? words.map((x) => (x.word === w.word ? updated : x))
        : [...words, updated],
    });
    turn(false);
    pick("");
    set(mode === "Jatuh tempo" ? 0 : i + 1);
  }
  return (
    <>
      <Page
        title="Kosakata"
        sub="Kartu dari materi TOEFL dan koleksi pribadi."
        action={
          <button type="button" className="btn primary" onClick={() => add(true)}>
            <Plus />
            Tambah kata
          </button>
        }
      />
      <div className="stack">
        <div className="row wrap">
          {["Kartu", "Kuis", "Jatuh tempo"].map((v) => (
            <button
              type="button"
              key={v}
              className={"btn " + (v === mode ? "primary" : "")}
              onClick={() => {
                change(v);
                set(0);
                pick("");
                turn(false);
              }}
            >
              {v}
            </button>
          ))}
          <select
            value={kind}
            onChange={(e) => {
              filter(e.target.value);
              turn(false);
              pick("");
              set(0);
            }}
          >
            {["Semua", "Akademik", "Phrasal verb", "Idiom", "Pribadi"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        {w ? (
          <div className="card stack flash">
            <div className="spread">
              <Badge s="R" />
              <small>
                {(i % a.length) + 1} / {a.length}
              </small>
            </div>
            <h1>
              {w.word}{" "}
              <button type="button" title="Pengucapan" onClick={() => speak(w.word)}>
                <Volume2 />
              </button>
            </h1>
            <p>{w.example}</p>
            {mode === "Kuis" ? (
              <div className="two">
                {options.map((v) => (
                  <button
                    type="button"
                    className={"btn " + (choice && v === w.meaning ? "correct" : v === choice ? "wrong" : "")}
                    key={v}
                    disabled={!!choice}
                    onClick={() => pick(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            ) : (
              !flip && (
                <button type="button" className="btn" onClick={() => turn(true)}>
                  Balik kartu
                </button>
              )
            )}
            {(flip || choice) && (
              <>
                <h2>{w.meaning}</h2>
                <p>
                  Sinonim · {w.syn || "—"}
                  <br />
                  Antonim · {w.ant || "—"}
                </p>
                {choice ? (
                  <button type="button" className="btn primary" onClick={() => next(choice === w.meaning)}>
                    Kartu berikutnya
                  </button>
                ) : (
                  <div className="two">
                    <button type="button" className="btn" onClick={() => next(false)}>
                      Ulangi
                    </button>
                    <button type="button" className="btn primary" onClick={() => next(true)}>
                      Sudah ingat
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <Empty>Belum ada kartu untuk pilihan ini.</Empty>
        )}
        <div className="card">
          <h2>Koleksi · {a.length}</h2>
          {a.map((x) => (
            <button
              type="button"
              className="list"
              key={x.word}
              onClick={() => {
                set(a.indexOf(x));
                turn(false);
                pick("");
              }}
            >
              {x.word}
              <small>
                {x.kind}
                {x.due ? " · " + dateKey(new Date(x.due)) : ""}
              </small>
            </button>
          ))}
        </div>
      </div>
      {adding && <AddWord text="" close={() => add(false)} />}
    </>
  );
}
function Goals() {
  const { prefs: p } = useData();
  return (
    <div className="three">
      <label>
        Tanggal ujian
        <input type="date" value={p.examDate} onChange={(e) => setPrefs({ examDate: e.target.value })} />
      </label>
      {(["target", "daily"] as const).map((k) => (
        <label key={k}>
          {k === "target" ? "Target skor" : "Soal per hari"}
          <input
            type="number"
            min={1}
            max={k === "target" ? 677 : 500}
            defaultValue={p[k]}
            onBlur={(e) => {
              const v = Math.max(1, Math.min(Number(e.target.max), Math.round(+e.target.value)));
              e.target.value = String(v);
              setPrefs({ [k]: v });
            }}
          />
        </label>
      ))}
    </div>
  );
}
export function Planner() {
  const data = useData();
  const { plan, history, prefs } = data,
    [days, set] = useState(14),
    [task, type] = useState(""),
    [date, select] = useState(dateKey());
  const weak = breakdown(history.flatMap((r) => r.items)).find((t) => t.acc < 85);
  const left = prefs.examDate
    ? Math.max(1, Math.ceil((Date.parse(prefs.examDate) - Date.parse(dateKey())) / 86400000))
    : days;
  const recommendation = Math.min(140, Math.ceil(current().questions.filter(ready).length / left));
  function generate() {
    const size = Math.max(1, Math.min(365, Math.round(days)));
    const entries = Array.from({ length: size }, (_, i) => ({
      date: dateKey(day(i)),
      done: false,
      text:
        (i % 4 === 3 ? "Tinjau kesalahan" : i % 4 === 0 && weak ? weak.topic : names[secs[i % 3]]) +
        " · " +
        prefs.daily +
        " soal",
    }));
    save({
      plan: [...plan, ...entries.filter((x) => !plan.find((t) => t.date === x.date && t.text === x.text))],
    });
  }
  const counts = dailyCounts(data);
  const week = Array.from({ length: 7 }, (_, i) => counts.get(dateKey(day(-i))) ?? 0).reduce(
    (sum, n) => sum + n,
    0,
  );
  return (
    <>
      <Page title="Jadwal belajar" sub="Atur rutinitas berdasarkan waktu yang tersedia dan hasil latihan." />
      <div className="stack">
        <div className="card stack">
          <Goals />
          <p>
            Rekomendasi untuk menuntaskan bank soal yang bisa dilatih dalam {left} hari adalah{" "}
            {recommendation} soal per hari. {weak && "Prioritaskan " + weak.topic + "."}
          </p>
          <b>
            7 hari terakhir · {week} / {prefs.daily * 7} soal
          </b>
          <Bar value={(week * 100) / (prefs.daily * 7)} />
          <div className="row wrap">
            {[7, 14, 30].map((v) => (
              <button
                type="button"
                key={v}
                className={"btn " + (days === v ? "primary" : "")}
                onClick={() => set(v)}
              >
                {v} hari
              </button>
            ))}
            <label>
              Durasi khusus
              <input
                style={{ width: 105 }}
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn primary"
              disabled={days < 1 || days > 365}
              onClick={generate}
            >
              Susun program
            </button>
          </div>
        </div>
        <div className="card stack">
          <div className="row wrap">
            <input type="date" style={{ width: 164 }} value={date} onChange={(e) => select(e.target.value)} />
            <input
              style={{ flex: "1 1 150px" }}
              value={task}
              placeholder="Tambah agenda belajar"
              onChange={(e) => type(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              disabled={!date || !task.trim()}
              onClick={() => {
                save({ plan: [...plan, { date, text: task, done: false }] });
                type("");
              }}
            >
              Tambah
            </button>
          </div>
          {plan.length ? (
            [...new Set(plan.map((t) => t.date))].sort().map((d) => (
              <div key={d}>
                <h3>{dateLabel(new Date(d + "T12:00:00"))}</h3>
                {plan.map(
                  (t, i) =>
                    t.date === d && (
                      <div key={i} className="row">
                        <Task i={i} />
                        <button
                          type="button"
                          title="Hapus agenda"
                          onClick={() => save({ plan: plan.filter((_, j) => j !== i) })}
                        >
                          ×
                        </button>
                      </div>
                    ),
                )}
              </div>
            ))
          ) : (
            <Empty>Susun program atau tambahkan agenda pertamamu.</Empty>
          )}
        </div>
      </div>
    </>
  );
}
function ProfilePhoto() {
  const { prefs: p } = useData();
  const [busy, wait] = useState(false);
  async function upload(file: File) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)
      return toast("Pilih JPG, PNG, atau WebP hingga 5 MB.");
    wait(true);
    try {
      const bitmap = await createImageBitmap(file);
      const size = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 160;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(
        bitmap,
        (bitmap.width - size) / 2,
        (bitmap.height - size) / 2,
        size,
        size,
        0,
        0,
        160,
        160,
      );
      bitmap.close();
      setPrefs({ photo: canvas.toDataURL("image/jpeg", 0.8) });
    } catch {
      toast("Foto tidak dapat dibaca. Coba foto lain.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="row wrap">
      {p.photo ? (
        <img className="portrait" width={72} height={72} src={p.photo} alt="Foto profil" />
      ) : (
        <span className="portrait initial">{p.name[0]?.toUpperCase()}</span>
      )}
      <div>
        <label className="btn uploadPhoto">
          {busy ? "Memproses…" : p.photo ? "Ganti foto" : "Pilih foto"}
          <input
            type="file"
            disabled={busy}
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </label>
        <small>JPG, PNG, WebP · Maksimal 5 MB</small>
      </div>
      {p.photo && (
        <button className="link" type="button" disabled={busy} onClick={() => setPrefs({ photo: "" })}>
          Hapus foto
        </button>
      )}
    </div>
  );
}
export function SettingsPage() {
  const d = useData(),
    p = d.prefs;
  useEffect(() => stop, []);
  async function restore(f: File) {
    try {
      const v = JSON.parse(await f.text());
      if (
        !v ||
        !Array.isArray(v.questions) ||
        !v.passages ||
        v.questions.some(
          (q: Question) =>
            !q.id ||
            !q.options ||
            q.options.length !== 4 ||
            !q.options.every((x) => typeof x === "string" && x.trim()) ||
            !secs.includes(q.sec) ||
            !["A", "B", "C", "D"].includes(q.key) ||
            !Array.isArray(q.sources) ||
            (q.sec === "R" && !v.passages[q.group]) ||
            ![q.stem, q.script, q.topic, q.level, q.group].every((x) => typeof x === "string"),
        )
      )
        throw Error();
      const fullBackup = v.version === 1;
      if (
        fullBackup &&
        (!v.history ||
          !Array.isArray(v.history) ||
          !v.prefs?.name ||
          !v.prefs?.daily ||
          !Array.isArray(v.plan) ||
          !Array.isArray(v.words) ||
          !Array.isArray(v.marks) ||
          !Array.isArray(v.learned) ||
          !v.highlights)
      )
        throw Error();
      const m = new Map(d.questions.map((q) => [q.id, q]));
      for (const q of v.questions as Question[]) m.set(q.id, q);
      if (fullBackup) {
        const { paused = [], personalNotes = {} } = v;
        if (
          !personalNotes ||
          typeof personalNotes !== "object" ||
          Array.isArray(personalNotes) ||
          Object.values(personalNotes).some((text) => typeof text !== "string" || text.length > 4000) ||
          !Array.isArray(paused)
        )
          throw Error();
        const sessions: Run[] = v.run ? [v.run, ...paused] : paused;
        if (
          sessions.some(
            (r) =>
              !r?.id ||
              !Array.isArray(r.ids) ||
              !r.ids[r.index] ||
              r.ids.some((id) => !m.has(id)) ||
              !r.answers ||
              !r.spent ||
              !Array.isArray(r.flags) ||
              !Array.isArray(r.played) ||
              !Number.isFinite(r.deadline),
          ) ||
          new Set(sessions.map((r) => r.id)).size !== sessions.length
        )
          throw Error();
      }
      if (
        !confirm(
          fullBackup
            ? "Pulihkan progres dan gabungkan bank soal dari cadangan ini?"
            : "Gabungkan soal? ID yang sama akan diperbarui.",
        )
      )
        return;
      const {
        prefs,
        plan,
        history,
        run,
        paused = [],
        personalNotes = {},
        words,
        marks,
        learned,
        highlights,
      } = v;
      const patch = {
        questions: [...m.values()],
        passages: { ...d.passages, ...v.passages },
        ...(fullBackup
          ? { prefs, plan, history, run, paused, personalNotes, words, marks, learned, highlights }
          : {}),
      };
      if (!online) {
        const validation = await fetch("/api/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patch }),
        });
        if (!validation.ok) throw Error();
      } else if (patch.prefs) patch.prefs.engine = "Browser";
      await save(patch);
      toast("Impor diproses");
    } catch {
      toast("Format tidak valid. Gunakan berkas JSON hasil ekspor aplikasi.");
    }
  }
  return (
    <>
      <Page
        title="Pengaturan"
        sub={online ? "Preferensi dan progres akun kamu." : "Preferensi pribadi dan data di perangkat ini."}
        action={online && <Logout />}
      />
      <div className="stack">
        <div className="card stack">
          <h2>Profil saya</h2>
          <ProfilePhoto />
          <div className="two">
            <label>
              Nama lengkap
              <input
                autoComplete="name"
                defaultValue={p.fullName}
                maxLength={80}
                onBlur={(e) => setPrefs({ fullName: e.target.value.trim() })}
              />
            </label>
            <label>
              Kampus
              <input
                autoComplete="organization"
                defaultValue={p.campus}
                maxLength={100}
                onBlur={(e) => setPrefs({ campus: e.target.value.trim() })}
              />
            </label>
          </div>
          <div className="two">
            <label>
              Nama panggilan
              <input
                defaultValue={p.name}
                maxLength={28}
                onBlur={(e) => setPrefs({ name: e.target.value.trim() || p.name })}
              />
            </label>
            <label>
              Tema
              <select
                value={p.dark ? "Gelap" : "Terang"}
                onChange={(e) => setPrefs({ dark: e.target.value === "Gelap" })}
              >
                <option>Terang</option>
                <option>Gelap</option>
              </select>
            </label>
          </div>
          <Goals />
        </div>
        <div className="card stack">
          <h2>Suara dan Listening</h2>
          <AudioSettings />
          <button
            type="button"
            className="btn"
            onClick={() =>
              speak(
                "Woman: Are the exams corrected yet?\nMan: No, but they will be corrected by noon.\nNarrator: What does the man mean?",
              )
            }
          >
            <Volume2 />
            Tes suara
          </button>
        </div>
        <div className="card stack">
          <h2>Cadangan lokal</h2>
          <p>
            Ekspor berisi soal, rekaman impor, sesi, jadwal, dan riwayat. Simpan berkas ini secara pribadi.
            Rekaman sintetis akan dibuat ulang bila diperlukan.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => download({ ...d, version: 1 }, "TOEFL-" + dateKey())}
          >
            <Download />
            Unduh cadangan
          </button>
          {mayEdit() && (
            <label>
              Impor soal atau pulihkan cadangan
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  if (e.target.files?.[0]) restore(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>
    </>
  );
}
