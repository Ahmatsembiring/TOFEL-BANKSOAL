import { useState, useEffect, useRef, useCallback, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, Clock3, LogOut, RefreshCw, UserRoundX } from "lucide-react";
import { access, client, members, type Member, type Access } from "./online";
import { init, flush } from "./store";
import { Page } from "./ui";
import "./access.css";

function Entry({ children }: { children: ReactNode }) {
  return (
    <div className="entry">
      <div className="entryPanel">
        <div className="entryBrand">
          <img src="/logo.svg" width="42" alt="" />
          TOEFL <b>600+</b>
        </div>
        {children}
      </div>
    </div>
  );
}

function Login() {
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const credentials = { email: String(form.get("email")).trim(), password: String(form.get("password")) };
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = signup
        ? await client!.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin + "/" },
          })
        : await client!.auth.signInWithPassword(credentials);
      if (error) {
        setMessage(
          error.status === 429
            ? "Terlalu banyak percobaan. Coba lagi nanti."
            : error.code === "email_not_confirmed"
              ? "Verifikasi email kamu sebelum masuk."
              : signup
                ? "Pendaftaran gagal. Periksa email dan kata sandi, lalu coba lagi."
                : "Belum bisa masuk. Periksa email dan kata sandi.",
        );
      } else if (!data.session) setSent(true);
    } catch {
      setMessage("Tidak dapat terhubung. Periksa internet kamu.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Entry>
      <h1>{sent ? "Periksa email kamu" : signup ? "Daftar untuk belajar" : "Masuk ke ruang belajar"}</h1>
      <p>
        {sent
          ? "Buka tautan verifikasi jika kamu menerima email pendaftaran. Setelah itu, masuk untuk melihat status persetujuan admin."
          : signup
            ? "Setelah verifikasi email, tunggu persetujuan admin untuk mulai berlatih."
            : "Lanjutkan latihan dan pantau progres TOEFL kamu."}
      </p>
      {!sent && (
        <form className="stack" onSubmit={submit}>
          <label>
            Email
            <input name="email" required type="email" placeholder="nama@email.com" autoComplete="email" />
          </label>
          <label>
            Kata sandi
            <input
              name="password"
              required
              type="password"
              minLength={signup ? 8 : 1}
              placeholder={signup ? "Minimal 8 karakter" : "Kata sandi kamu"}
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          {message && (
            <p className="accessError" role="alert">
              {message}
            </p>
          )}
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Memproses…" : signup ? "Daftar" : "Masuk"}
            <ArrowRight />
          </button>
        </form>
      )}
      <button
        type="button"
        className="link"
        disabled={busy}
        onClick={() => {
          setSignup(!signup);
          setSent(false);
          setMessage("");
        }}
      >
        {signup ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
      </button>
      {!sent && (
        <small className="activityNotice">
          Admin dapat melihat waktu akses, jenis perangkat, aktivitas latihan, dan kendala teknis. Jawabanmu
          tidak masuk ke log aktivitas.
        </small>
      )}
    </Entry>
  );
}

export function Logout() {
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        await flush();
        const { error } = await client!.auth.signOut({ scope: "local" });
        if (error) alert("Belum bisa keluar. Coba lagi.");
      }}
    >
      <LogOut /> Keluar
    </button>
  );
}

export function Gate({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Access>();
  const [error, setError] = useState("");
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    if (!client) return;
    let activeId: string | undefined;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id;
      if (activeId && activeId !== next) {
        setRole(undefined);
        history.replaceState(null, "", location.pathname);
        location.reload();
        return;
      }
      activeId = next;
      setEmail(session?.user.email || "");
      setId(next || null);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!id) return;
    let disposed = false,
      loaded = false,
      checking = false;
    async function check() {
      if (!id || checking || disposed) return;
      checking = true;
      try {
        const status = await access();
        if (disposed) return;
        if (status === "approved" || status === "admin") {
          if (!loaded) await init({ id, name: email.split("@")[0].slice(0, 28) || "Pelajar", role: status });
          loaded = true;
        } else loaded = false;
        if (!disposed) {
          setError("");
          setRole(status);
        }
      } catch (e) {
        if (!disposed && !loaded) setError(e instanceof Error ? e.message : "Gagal memeriksa status.");
      } finally {
        checking = false;
      }
    }
    retry.current = check;
    check();
    const visible = () => {
      if (!document.hidden) check();
    };
    const timer = window.setInterval(visible, 60000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      disposed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [id, email]);
  if (!client)
    return (
      <Entry>
        <h1>Konfigurasi belum lengkap</h1>
        <p>Hubungi admin untuk memeriksa pengaturan Supabase.</p>
      </Entry>
    );
  if (id === null) return <Login />;
  if (!error && (role === "approved" || role === "admin")) return <>{children}</>;
  if (!error && !role)
    return (
      <Entry>
        <p role="status">Memeriksa akses…</p>
      </Entry>
    );
  return (
    <Entry>
      {role === "pending" ? <Clock3 className="accessIcon" /> : <UserRoundX className="accessIcon" />}
      <h1>
        {error
          ? "Belum terhubung"
          : role === "pending"
            ? "Menunggu persetujuan admin"
            : role === "rejected"
              ? "Pendaftaran ditolak"
              : "Akses dicabut"}
      </h1>
      <p>{email}</p>
      <p>
        {error ||
          (role === "pending"
            ? "Pendaftaranmu sudah diterima. Latihan akan terbuka setelah admin menyetujui akunmu."
            : "Hubungi admin jika kamu ingin mengajukan akses kembali.")}
      </p>
      <div className="row wrap">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            setError("");
            setRole(undefined);
            retry.current();
          }}
        >
          <RefreshCw /> Cek status
        </button>
        <Logout />
      </div>
    </Entry>
  );
}

const labels = { pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak", revoked: "Dicabut" };
export function Applicants() {
  const [list, setList] = useState<Member[]>([]);
  const [filter, setFilter] = useState<Member["status"]>("pending");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const refresh = useCallback(async (person?: Member, decision?: Member["status"]) => {
    if (
      person &&
      decision &&
      !confirm(
        `${decision === "approved" ? "Setujui akses" : decision === "revoked" ? "Cabut akses" : "Tolak pendaftaran"} ${person.email}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      setList(await members(person?.id, decision));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const rows = list.filter(
    (m) => m.status === filter && m.email.toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <Page
        title="Persetujuan akun"
        sub="Hanya akun yang kamu setujui yang bisa membuka latihan."
        action={
          <button type="button" disabled={busy} className="btn" onClick={() => refresh()}>
            <RefreshCw /> Perbarui
          </button>
        }
      />
      <div className="card stack">
        <div className="row wrap">
          {(Object.keys(labels) as Member["status"][]).map((k) => (
            <button
              key={k}
              type="button"
              className={filter === k ? "btn primary" : "btn"}
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {labels[k]} · {list.filter((m) => m.status === k).length}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          aria-label="Cari email"
          placeholder="Cari alamat email"
          onChange={(e) => setQuery(e.target.value)}
        />
        {error && (
          <p className="accessError" role="alert">
            {error}
          </p>
        )}
        {busy && <p role="status">Memperbarui daftar…</p>}
        {!busy && !error && !rows.length && <p>Tidak ada akun di daftar ini.</p>}
        {rows.map((m) => (
          <div key={m.id} className="memberRow">
            <div>
              <b>{m.email}</b>
              <small>
                {new Date(m.created).toLocaleDateString("id-ID")} ·{" "}
                {m.verified ? "Email terverifikasi" : "Email belum terverifikasi"}
              </small>
            </div>
            <div className="row wrap">
              {filter === "pending" && (
                <button type="button" className="btn" disabled={busy} onClick={() => refresh(m, "rejected")}>
                  Tolak
                </button>
              )}
              {filter === "approved" ? (
                <button type="button" className="btn" disabled={busy} onClick={() => refresh(m, "revoked")}>
                  <UserRoundX />
                  Cabut akses
                </button>
              ) : (
                <button
                  type="button"
                  className="btn primary"
                  disabled={busy || !m.verified}
                  onClick={() => refresh(m, "approved")}
                >
                  <Check />
                  Setujui
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
