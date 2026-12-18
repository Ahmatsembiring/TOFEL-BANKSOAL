import { type Question, segments } from "./model";
import { useData } from "./store";
import { notes, rule } from "./lessons";
import { Source } from "./ui";
import { Report } from "./issues";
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
      {(q.translation || tr) && <p>{q.translation || tr}</p>}
      <div>
        <h3>{q.topic}</h3>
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
                <div key={i}>
                  <b className={i === k ? "blue" : ""}>
                    {"ABCD"[i]} · {v}
                  </b>
                  <p>{q.reasons[i]}</p>
                </div>
              ),
          )}
        </div>
      )}
      <Source q={q} />
      <Report id={q.id} />
    </div>
  );
}
