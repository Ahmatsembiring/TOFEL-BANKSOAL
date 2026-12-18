import { useState, useEffect } from "react";
import { MessageSquareWarning } from "lucide-react";
import { client } from "./online";
import { Modal, Page } from "./ui";
import { toast } from "./store";

export function Report({ id }: { id: string }) {
  const [open, show] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  if (!client) return null;
  return (
    <>
      <button
        type="button"
        className="link"
        onClick={() => {
          fail("");
          show(true);
        }}
      >
        <MessageSquareWarning /> Laporkan soal
      </button>
      {open && (
        <Modal title={"Laporkan soal · " + id} close={() => show(false)}>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const detail = String(data.get("detail")).trim();
              if (!detail) return fail("Isi keterangan terlebih dahulu.");
              wait(true);
              const { error } = await client!
                .from("toefl_issues")
                .insert({ question_id: id, category: data.get("category"), detail });
              wait(false);
              if (error)
                return fail(
                  error.code === "23505"
                    ? "Laporan sejenis masih menunggu peninjauan."
                    : "Laporan gagal terkirim. Periksa koneksi atau hubungi admin.",
                );
              show(false);
              toast("Laporan terkirim ke admin.");
            }}
          >
            <label>
              Kategori
              <select name="category">
                {["Kunci jawaban", "Teks atau pilihan", "Audio", "Pembahasan", "Lainnya"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Keterangan
              <textarea
                name="detail"
                rows={4}
                maxLength={800}
                required
                placeholder="Jelaskan bagian yang perlu diperiksa. Jangan tulis data pribadi."
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="btn primary" type="submit" disabled={busy}>
              Kirim laporan
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
type Issue = { id: string; question_id: string; category: string; detail: string; created_at: string };
export function Issues() {
  const [rows, setRows] = useState<Issue[]>([]),
    [filter, change] = useState({ done: false, page: 0 }),
    [loading, wait] = useState(true),
    [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    wait(true);
    const { done, page } = filter;
    client!
      .from("toefl_issues")
      .select("id,question_id,category,detail,created_at")
      .eq("resolved", done)
      .order("created_at", { ascending: !done })
      .order("id")
      .range(page * 20, page * 20 + 20)
      .then(({ data, error }) => {
        if (!active) return;
        setRows(data || []);
        fail(!!error);
        wait(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);
  const { done, page } = filter;
  return (
    <div className="stack">
      <Page
        title="Laporan soal"
        sub="Tinjau masalah dari peserta dan perbarui materi di bank soal."
        action={
          <button className="btn" type="button" onClick={() => change({ ...filter })}>
            Perbarui
          </button>
        }
      />
      <div className="row">
        {["Perlu ditinjau", "Selesai"].map((s, i) => (
          <button
            key={s}
            className={"btn " + (!!i === done ? "primary" : "")}
            type="button"
            onClick={() => change({ done: !!i, page: 0 })}
          >
            {s}
          </button>
        ))}
      </div>
      {loading ? (
        <p>Memuat laporan…</p>
      ) : error ? (
        <p role="alert">Periksa koneksi dan pastikan supabase/reports.sql sudah dijalankan.</p>
      ) : !rows.length ? (
        <p>Belum ada laporan di sini.</p>
      ) : (
        rows.slice(0, 20).map((r) => (
          <article className="card stack" key={r.id}>
            <h2>
              {r.category} · {r.question_id}
            </h2>
            <small>{new Date(r.created_at).toLocaleString("id-ID")}</small>
            <p style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{r.detail}</p>
            <div className="row wrap">
              <a className="btn" href={"#bank/" + encodeURIComponent(r.question_id)}>
                Buka soal
              </a>
              {!done && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={async () => {
                    const { error } = await client!
                      .from("toefl_issues")
                      .update({ resolved: true })
                      .eq("id", r.id)
                      .select("id")
                      .single();
                    if (error) return toast("Status gagal diperbarui.");
                    change((f) => ({ ...f, page: 0 }));
                  }}
                >
                  Tandai selesai
                </button>
              )}
            </div>
          </article>
        ))
      )}
      {!loading && (page > 0 || rows.length > 20) && (
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={!page}
            onClick={() => change({ done, page: page - 1 })}
          >
            Sebelumnya
          </button>
          <span>Halaman {page + 1}</span>
          <button
            type="button"
            className="btn"
            disabled={rows.length <= 20}
            onClick={() => change({ done, page: page + 1 })}
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
