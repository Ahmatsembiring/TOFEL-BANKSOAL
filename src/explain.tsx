import { type Question, segments } from "./model";
import { useState } from "react";
import { Languages, NotebookPen } from "lucide-react";
import { useData, save, current } from "./store";
import { notes, rule } from "./lessons";
import { Source } from "./ui";
import { Report } from "./issues";
import { translateEnglish } from "./translation";
export function PersonalNote({ id }: { id: string }) {
  const { personalNotes } = useData();
  const value = personalNotes[id] || "";
  const [draft, setDraft] = useState(value);
  function commit() {
    const text = draft.trim();
    setDraft(text);
    if (text === value) return;
    const notes = { ...current().personalNotes };
    if (text) notes[id] = text;
    else delete notes[id];
    save({ personalNotes: notes });
  }
  return (
    <details className="personalNote">
      <summary>
        <NotebookPen size={16} /> Catatan pribadi{value && <small> · Ada catatan</small>}
      </summary>
      <textarea
        aria-label="Catatan pribadi"
        rows={3}
        maxLength={4000}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        placeholder="Tulis cara mengingat jawaban atau hal yang ingin kamu pelajari lagi."
      />
      <div className="spread wrap">
        <small>Otomatis disimpan saat keluar dari kolom.</small>
        {value && (
          <button
            type="button"
            className="link"
            onClick={() => {
              if (confirm("Hapus catatan pribadi ini?")) {
                const notes = { ...current().personalNotes };
                delete notes[id];
                save({ personalNotes: notes });
                setDraft("");
              }
            }}
          >
            Hapus catatan
          </button>
        )}
      </div>
    </details>
  );
}
function Translate({ text, label }: { text: string; label: string }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function translate() {
    setBusy(true);
    setError(false);
    try {
      setValue(await translateEnglish(text));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return value ? (
    <p lang="id">{value}</p>
  ) : (
    <>
      <button className="link translateOption" type="button" disabled={busy} onClick={translate}>
        <Languages />
        {busy ? "Menerjemahkan…" : label}
      </button>
      {error && (
        <small role="status">
          Penerjemah Inggris–Indonesia belum tersedia di browser ini. Baca pembahasan bahasa Indonesia di
          bawah tiap pilihan.
        </small>
      )}
    </>
  );
}

export function Explanation({ q, answer }: { q: Question; answer: string }) {
  const { topics, passages } = useData(),
    k = "ABCD".indexOf(q.key),
    ok = answer === q.key;
  const [tip, ex] = rule(q.topic, topics),
    [note, tr, proof] = notes[q.id] || [];
  const evidence = q.evidence || proof;
  const lines = passages[q.group]?.split("\n") || [];
  const ref = Number(q.stem.match(/lines? (\d+)/i)?.[1]);
  const quote = evidence
    ? lines.find((l) => l.includes(evidence))
    : ref
      ? lines.slice(Math.max(0, ref - 2), ref + 1).join(" ")
      : "";
  return (
    <div className="explanation stack">
      <b style={{ color: ok ? "var(--green)" : "var(--red)" }}>
        {q.disputed && !q.verified
          ? "Kunci meragukan"
          : ok
            ? "Benar"
            : answer
              ? "Belum tepat"
              : "Tidak dijawab"}{" "}
        · Kunci {q.key}. {q.options[k]}
      </b>
      {!q.verified && <small>Kunci mengikuti sumber dan masih perlu diperiksa.</small>}
      {q.adapted && <small>Naskah latihan pengganti</small>}
      {q.script && <div className="english pre">{[q.context, q.script].filter(Boolean).join("\n")}</div>}
      {q.stem && (
        <div className="english">
          {q.fix
            ? segments(q).map((v, i) =>
                i === 2 * k + 1 ? <mark key={i}>{q.fix === "∅" ? "" : q.fix}</mark> : v,
              )
            : q.stem.split("____").map((v, i) => (
                <span key={i}>
                  {i > 0 && <mark>{q.options[k]}</mark>}
                  {v}
                </span>
              ))}
        </div>
      )}
      {q.fix && (
        <b>
          {q.options[k]} → {q.fix === "∅" ? "hapus" : q.fix}
        </b>
      )}
      {quote && (
        <blockquote>
          {evidence ? "Bukti" : "Konteks baris"} · {quote}
        </blockquote>
      )}
      {q.translation || tr ? (
        <p>
          <b>Arti dalam bahasa Indonesia</b>
          <br />
          {q.translation || tr}
        </p>
      ) : (
        (q.script || q.stem) && (
          <Translate
            key={q.id}
            text={
              q.script
                ? [q.context, q.script].filter(Boolean).join("\n")
                : q.stem.replace("____", q.options[k])
            }
            label="Terjemahkan soal"
          />
        )
      )}
      <div>
        <h3>
          {q.sec === "S" ? "Kaidah grammar · " : ""}
          {q.topic}
        </h3>
        {(q.note || note) && <p>{q.note || note}</p>}
        <p>{tip}</p>
        {ex && <i>{ex}</i>}
      </div>
      {q.reasons?.some(Boolean) && (
        <div className="stack">
          <h3>Bedah pilihan jawaban</h3>
          {q.options.map(
            (v, i) =>
              q.reasons?.[i] && (
                <div
                  key={`${q.id}-${i}`}
                  className={
                    "optionReason" + (i === k ? " keyReason" : answer === "ABCD"[i] ? " chosenReason" : "")
                  }
                >
                  <div className="row wrap">
                    <b>
                      {"ABCD"[i]} · <span lang="en">{v}</span>
                    </b>
                    {i === k && <small>Kunci</small>}
                    {answer === "ABCD"[i] && <small>Pilihanmu</small>}
                  </div>
                  {q.sec === "S" && q.stem.includes("____") && (
                    <div className="english" lang="en">
                      {q.stem.split("____")[0]}
                      <mark>{v}</mark>
                      {q.stem.split("____")[1]}
                    </div>
                  )}
                  <p>{q.reasons[i]}</p>
                  <Translate text={v} label={`Terjemahkan pilihan ${"ABCD"[i]}`} />
                </div>
              ),
          )}
        </div>
      )}
      <PersonalNote key={q.id} id={q.id} />
      <Source q={q} />
      <Report id={q.id} />
    </div>
  );
}
