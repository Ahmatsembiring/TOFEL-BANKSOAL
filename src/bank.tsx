import { useState } from "react";
import { Pencil, Plus, Shuffle, Play, FileDown } from "lucide-react";
import {
  unfinished,
  type Question,
  type Sec,
  names,
  secs,
  pack,
  sets,
  ready,
  grouped,
  segments,
} from "./model";
import { current, download, save, start, toast, useData } from "./store";
import { Page, Mark, Badge, Modal, Source, Empty } from "./ui";
import { notes } from "./lessons";
import { Explanation } from "./explain";
import { mayEdit } from "./online";
function readAudio(f: File, fn: (s: string) => void) {
  if (f.size > 15e6 || !["audio/mpeg", "audio/wav", "audio/x-wav"].includes(f.type))
    return toast("Pilih MP3 atau WAV hingga 15 MB.");
  const reader = new FileReader();
  reader.onload = () => fn(String(reader.result));
  reader.readAsDataURL(f);
}
function Editor({ item, close }: { item: Question; close: () => void }) {
  const { questions, passages, topics } = useData();
  const [q, set] = useState<Question>({
    ...item,
    note: item.note || notes[item.id]?.[0],
    translation: item.translation || notes[item.id]?.[1],
    evidence: item.evidence || notes[item.id]?.[2],
  });
  const [pass, write] = useState(passages[q.group] || "");
  function patch(fields: Partial<Question>) {
    set({ ...q, ...fields, verified: fields.verified ?? false });
  }
  const field = (
    k: "context" | "stem" | "fix" | "script" | "translation" | "note" | "evidence",
    title: string,
    area = false,
  ) => {
    const attr = {
      value: q[k] || "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        patch({ [k]: e.target.value }),
    };
    return (
      <label htmlFor={k}>
        {title}
        {area ? <textarea id={k} {...attr} /> : <input id={k} {...attr} />}
      </label>
    );
  };
  const exists = questions.some((x) => x.id === q.id);
  const [err, error] = useState("");
  function submit() {
    if (
      !q.topic.trim() ||
      !q.options.every((a) => a.trim()) ||
      (q.sec !== "L" && !q.stem.trim()) ||
      (q.sec === "R" && !pass.trim())
    )
      return error("Lengkapi topik, soal, empat pilihan, dan bacaan yang dibutuhkan.");
    if (q.fix && segments(q).length !== 9) return error("Teks A–D harus muncul berurutan di kalimat.");
    if (
      q.verified &&
      (!ready(q) ||
        !q.note ||
        (q.sec === "S" && !q.translation) ||
        (q.sec === "R" && (!q.evidence || !pass.includes(q.evidence))))
    )
      return error(
        "Validasi membutuhkan materi lengkap, pembahasan, terjemahan untuk grammar, dan kutipan bukti untuk Reading.",
      );
    if (q.context && !q.group.trim()) return error("Isi nama grup untuk menggunakan dialog bersama.");
    const g = q.sec === "R" ? q.group || q.id : q.group;
    const bank = questions.map((x) =>
      x.id === q.id
        ? { ...q, group: g }
        : x.sec === "L" && q.sec === "L" && g && x.group === g && x.context !== q.context
          ? { ...x, context: q.context, verified: false }
          : x.group === g && g && q.sec === "R" && pass !== passages[g]
            ? { ...x, verified: false }
            : x,
    );
    if (!exists) bank.push({ ...q, group: g });
    save({ questions: bank, ...(q.sec === "R" ? { passages: { ...passages, [g]: pass } } : {}) });
    close();
    toast("Soal diperbarui");
  }
  return (
    <Modal title={exists ? "Edit soal · " + q.id : "Tambah soal"} close={close}>
      <div className="stack">
        <Source q={q} />
        <div className="two">
          <label>
            Bagian
            <select disabled={exists} value={q.sec} onChange={(e) => patch({ sec: e.target.value as Sec })}>
              {secs.map((s) => (
                <option key={s} value={s}>
                  {names[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Kesulitan
            <select value={q.level} onChange={(e) => patch({ level: e.target.value })}>
              {levels.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Topik
          <input list="topics" value={q.topic} onChange={(e) => patch({ topic: e.target.value })} />
        </label>
        <datalist id="topics">
          {[...new Set([...topics, ...questions.map((x) => x.topic)])].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </datalist>
        {q.sec === "R" && (
          <>
            <label>
              Bacaan bersama (semua soal terkait ikut berubah)
              <textarea
                value={pass}
                onChange={(e) => {
                  write(e.target.value);
                  patch({});
                }}
              />
            </label>
            {field("evidence", "Kutipan bukti dari teks")}
          </>
        )}
        {q.sec === "L" && (
          <>
            {field("script", "Transkrip per baris · Man, Woman, Narrator diikuti tanda titik dua", true)}
            <label>
              Impor transkrip TXT
              <input
                type="file"
                accept=".txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) patch({ script: await f.text() });
                }}
              />
            </label>
            <label>
              Audio per soal (MP3 atau WAV)
              <input
                type="file"
                accept=".mp3,.wav"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) readAudio(f, (audio) => patch({ audio }));
                }}
              />
            </label>
            {q.audio && (
              <>
                <audio controls src={q.audio}>
                  <track kind="captions" label="Transkrip di atas" />
                </audio>
                <button type="button" onClick={() => patch({ audio: "" })}>
                  Lepas audio
                </button>
              </>
            )}
            <label>
              Grup dialog bersama (misalnya B-31-34)
              <input
                value={q.group}
                onChange={(e) =>
                  patch({
                    group: e.target.value,
                    context:
                      questions.find((x) => x.sec === "L" && x.group === e.target.value)?.context || "",
                  })
                }
              />
            </label>
            {q.group && (
              <>
                {field("context", "Dialog atau monolog untuk seluruh grup", true)}
                <small>
                  Isi transkrip per soal dengan pertanyaan narator. Saat ujian, teks grup diputar sekali di
                  awal rangkaian. Berkas rekaman per soal menggantikan seluruh audio untuk nomor itu.
                </small>
              </>
            )}
          </>
        )}
        {field("stem", "Pertanyaan atau kalimat", true)}
        {q.options.map((v, i) => (
          <label key={i}>
            Pilihan {"ABCD"[i]}
            <input
              value={v}
              onChange={(e) => patch({ options: q.options.map((a, j) => (j === i ? e.target.value : a)) })}
            />
          </label>
        ))}
        <label>
          Kunci
          <select value={q.key} onChange={(e) => patch({ key: e.target.value })}>
            {[..."ABCD"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        {q.sec === "S" &&
          field("fix", "Perbaikan Written Expression (∅ untuk hapus, kosong untuk Structure)")}
        {field("translation", "Terjemahan Indonesia", true)}
        {field("note", "Pembahasan", true)}
        {q.options.map((_, i) => (
          <label key={i}>
            Alasan pilihan {"ABCD"[i]}
            <textarea
              value={q.reasons?.[i] || ""}
              onChange={(e) =>
                patch({ reasons: q.options.map((_, j) => (j === i ? e.target.value : q.reasons?.[j] || "")) })
              }
            />
          </label>
        ))}
        <label className="row">
          <input
            type="checkbox"
            checked={q.verified}
            onChange={(e) => patch({ verified: e.target.checked })}
          />
          Sudah saya cocokkan dengan sumber dan kunci
        </label>
        {err && <p role="alert">{err}</p>}
        <button type="button" className="btn primary" onClick={submit}>
          Simpan perubahan
        </button>
      </div>
    </Modal>
  );
}
const levels = ["Dasar", "Menengah", "Lanjut"];
export function Bank({ query }: { query: string }) {
  const data = useData();
  const { questions, history, marks, personalNotes } = data;
  const [find, set] = useState(decodeURIComponent(query)),
    [filters, filter] = useState(["", "", "", "", "", ""]),
    [limit, show] = useState(20),
    [edit, open] = useState<Question | null>(null),
    [detail, inspect] = useState<Question | null>(null);
  const [setName, s, topic, l, status, progress] = filters;
  const latest = new Map<string, { correct: boolean; at: number }>();
  const missed = new Set<string>();
  function record(id: string, correct: boolean, at: number) {
    if (!correct) missed.add(id);
    if ((latest.get(id)?.at ?? -1) <= at) latest.set(id, { correct, at });
  }
  for (const r of history)
    for (const i of r.items) {
      if (i.answer) record(i.id, i.answer === i.key, i.answeredAt ?? r.end);
    }
  const attempted = new Set(latest.keys());
  const keys = new Map(questions.map((q) => [q.id, q.key]));
  for (const r of unfinished(data))
    for (const id of r.ids) {
      if (!r.answers[id]) continue;
      attempted.add(id);
      if (!r.exam) record(id, r.answers[id] === keys.get(id), r.answeredAt?.[id] ?? r.started);
    }
  function matches(id: string) {
    switch (progress) {
      case "Tersimpan":
        return marks.includes(id);
      case "Ada catatan":
        return !!personalNotes[id];
      case "Pernah salah":
        return missed.has(id);
      case "Terakhir benar":
        return latest.get(id)?.correct === true;
      case "Terakhir salah":
        return latest.get(id)?.correct === false;
      case "Sudah dijawab":
        return attempted.has(id);
      case "Belum dijawab":
        return !attempted.has(id);
      default:
        return true;
    }
  }
  const list = (setName ? pack(questions, sets.indexOf(setName)) : questions).filter(
    (q) =>
      (!s || names[q.sec] === s) &&
      (!l || q.level === l) &&
      (!topic || q.topic === topic) &&
      (!status ||
        (status === "Divalidasi"
          ? q.verified
          : status === "Kunci meragukan"
            ? q.disputed && !q.verified
            : status === "Perlu audio"
              ? !ready(q)
              : !q.verified)) &&
      matches(q.id) &&
      (!find ||
        [q.id, q.stem, q.topic, ...q.options, q.script, personalNotes[q.id]]
          .join(" ")
          .toLowerCase()
          .includes(find.trim().toLowerCase())),
  );
  const available = list.filter(ready);
  function select(i: number, title: string, a: string[]) {
    return (
      <select
        aria-label={title}
        value={filters[i]}
        onChange={(e) => {
          const f = [...filters];
          f[i] = e.target.value;
          if (i === 1) f[2] = "";
          filter(f);
          show(20);
        }}
      >
        <option value="">{title}</option>
        {a.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    );
  }
  return (
    <>
      <Page
        title="Bank soal"
        sub={questions.length + " soal unik · Tingkat kesulitan merupakan perkiraan awal."}
        action={
          mayEdit() && (
            <div className="row wrap">
              <button
                type="button"
                className="btn"
                onClick={() => download({ questions: list, passages: current().passages }, "soal")}
              >
                <FileDown />
                Ekspor
              </button>
              <a className="btn" href="#pengaturan">
                Impor
              </a>
              <button
                type="button"
                className="btn primary"
                onClick={() =>
                  open({
                    id: crypto.randomUUID(),
                    n: questions.length + 1,
                    options: ["", "", "", ""],
                    level: "Dasar",
                    stem: "",
                    script: "",
                    group: "",
                    key: "A",
                    topic: "",
                    sec: "S",
                    verified: false,
                    sources: [],
                  })
                }
              >
                <Plus />
                Tambah
              </button>
            </div>
          )
        }
      />
      <div className="stack">
        <div className="card stack">
          <input
            type="search"
            aria-label="Cari soal"
            value={find}
            onChange={(e) => set(e.target.value)}
            placeholder="Cari pertanyaan, pilihan, atau transkrip…"
          />
          <div className="row wrap filters">
            {select(0, "Semua paket", sets)}
            {select(1, "Semua bagian", Object.values(names))}
            {select(
              2,
              "Semua topik",
              [...new Set(questions.filter((q) => !s || names[q.sec] === s).map((q) => q.topic))].sort(),
            )}
            {select(3, "Kesulitan", levels)}
            {select(4, "Validasi", ["Divalidasi", "Perlu ditinjau", "Perlu audio", "Kunci meragukan"])}
            {select(5, "Aktivitas", [
              "Sudah dijawab",
              "Belum dijawab",
              "Terakhir benar",
              "Terakhir salah",
              "Pernah salah",
              "Tersimpan",
              "Ada catatan",
            ])}
          </div>
          <small>
            Hasil benar dan salah mengikuti jawaban terakhir yang sudah dinilai. Nilai ujian muncul setelah
            ujian selesai.
          </small>
        </div>
        <div className="spread wrap">
          <b>
            {list.length} soal · {available.length} dapat dilatih
          </b>
          <button
            type="button"
            className="btn primary"
            disabled={!available.length}
            onClick={() => start(grouped(available, 10), "Latihan acak")}
          >
            <Shuffle />
            Acak hingga 10 soal
          </button>
        </div>
        <div className="card">
          {list.slice(0, limit).map((q) => (
            <div key={q.id} className="list bankRow">
              <div>
                <div className="row wrap">
                  <Badge s={q.sec} />
                  <small>
                    #{q.n} · {q.topic} ·{" "}
                    {!ready(q)
                      ? "Perlu audio"
                      : q.verified
                        ? "Divalidasi"
                        : q.disputed
                          ? "Kunci meragukan"
                          : "Perlu ditinjau"}
                  </small>
                </div>
                <button type="button" className="preview" onClick={() => inspect(q)}>
                  {q.stem || q.options.join(" · ")}
                </button>
                {personalNotes[q.id] && <small className="blue">Ada catatan pribadi</small>}
                <Source q={q} />
              </div>
              <div className="row">
                <Mark q={q} />
                {mayEdit() && (
                  <button type="button" title="Edit soal" onClick={() => open(q)}>
                    <Pencil />
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  title="Latih soal"
                  disabled={!ready(q)}
                  onClick={() => start([q], q.topic)}
                >
                  <Play />
                </button>
              </div>
            </div>
          ))}
          {!list.length && <Empty>Tidak ada soal yang sesuai.</Empty>}
          {limit < list.length && (
            <button type="button" className="btn" onClick={() => show(limit + 30)}>
              Tampilkan lagi
            </button>
          )}
        </div>
      </div>
      {edit && <Editor item={edit} close={() => open(null)} />}
      {detail && (
        <Modal title={detail.topic} close={() => inspect(null)}>
          <p>{detail.stem}</p>
          {detail.options.map((t, j) => (
            <p key={j}>
              {"ABCD"[j]}. {t}
            </p>
          ))}
          <Explanation q={detail} answer="" />
        </Modal>
      )}
    </>
  );
}
