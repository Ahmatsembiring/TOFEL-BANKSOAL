import { useState, useEffect, useRef, useCallback, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  Eye,
  EyeOff,
  LockKeyhole,
  LogOut,
  Mail,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  UserRoundX,
} from "lucide-react";
import { access, recoveryLink, client, members, type Member, type Access } from "./online";
import { init, flush } from "./store";
import { Page } from "./ui";
import "./access.css";

const captions = [
  ["Better English.", "Bigger dreams."],
  ["Small steps.", "Real progress."],
  ["Study today.", "Shine tomorrow."],
];

function GraduateScene() {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  function select(index: number) {
    setPaused(true);
    setSlide((index + captions.length) % captions.length);
  }

  return (
    <figure
      className="graduateScene"
      data-paused={paused}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      onPointerUp={(event) => {
        if (!start.current || !event.isPrimary) return;
        const dx = event.clientX - start.current.x;
        const dy = event.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) select(slide + (dx < 0 ? 1 : -1));
      }}
    >
      <img
        src="/graduates-760.webp"
        srcSet="/graduates-760.webp 760w, /graduates-1254.webp 1254w"
        sizes="(max-width: 820px) 100vw, (max-width: 1500px) 56vw, 820px"
        width="1254"
        height="1254"
        fetchPriority="high"
        alt="Tiga wisudawan bertoga merayakan kelulusan di depan kampus."
      />
      <div className="graduateGlints" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <button
        type="button"
        className="captionToggle"
        aria-label={paused ? "Putar animasi" : "Jeda animasi"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
      <fieldset className="captionSteps" aria-label="Pilihan kutipan">
        {captions.map(([title], index) => (
          <button
            key={title}
            type="button"
            aria-label={`Kutipan ${index + 1} dari ${captions.length}`}
            aria-current={index === slide}
            onClick={() => select(index)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              const next =
                (index + (event.key === "ArrowRight" ? 1 : -1) + captions.length) % captions.length;
              select(next);
              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }}
          >
            <span>
              {index === slide && <i onAnimationEnd={() => setSlide((index + 1) % captions.length)} />}
            </span>
          </button>
        ))}
      </fieldset>
      <figcaption lang="en" aria-live={paused ? "polite" : "off"}>
        {captions.map(([headline, accent], index) => (
          <span key={headline} aria-hidden={index !== slide}>
            {headline} <em>{accent}</em>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function Entry({ children }: { children: ReactNode }) {
  return (
    <div className="entry">
      <GraduateScene />
      <div className="entryPanel">
        <div className="entryBrand">
          <img src="/logo.svg" width="42" alt="" />
          <span>
            TOEFL <b>600+</b>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

function Resend({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function send() {
    if (busy || seconds > 0) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await client!.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: location.origin + "/" },
      });
      if (error?.status === 429) {
        setMessage("Permintaan dibatasi. Tunggu sebentar sebelum mencoba lagi.");
        setSeconds(60);
      } else if (error) {
        setMessage("Email belum bisa dikirim. Hubungi admin untuk memeriksa layanan email.");
      } else {
        setSeconds(60);
        setMessage("Permintaan terkirim. Jika akun masih menunggu verifikasi, periksa email kamu.");
      }
    } catch {
      setMessage("Koneksi bermasalah. Coba lagi nanti.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <b>{email}</b>
      <button type="button" className="btn" onClick={send} disabled={busy || seconds > 0}>
        {busy
          ? "Memproses…"
          : seconds
            ? "Kirim ulang dalam " + seconds + " detik"
            : "Kirim ulang email verifikasi"}
      </button>
      {message && <small role="status">{message}</small>}
    </div>
  );
}

function Recovery({ reset, close }: { reset: boolean; close: () => void }) {
  const [busy, wait] = useState(false);
  const [done, finish] = useState(false);
  const [message, notify] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    if (reset && password !== data.get("confirm")) return notify("Kedua kata sandi harus sama.");
    wait(true);
    notify("");
    try {
      const { error } = reset
        ? await client!.auth.updateUser({ password })
        : await client!.auth.resetPasswordForEmail(String(data.get("email")).trim(), {
            redirectTo: location.origin + "/",
          });
      if (error)
        notify(
          error.status === 429
            ? "Terlalu banyak permintaan. Coba lagi nanti."
            : reset
              ? "Gagal mengubah kata sandi. Gunakan kata sandi baru atau minta tautan baru."
              : "Tautan belum bisa dikirim. Coba lagi nanti.",
        );
      else finish(true);
    } catch {
      notify("Periksa koneksi internet kamu.");
    } finally {
      wait(false);
    }
  }
  return (
    <Entry>
      <h1>
        {done
          ? reset
            ? "Kata sandi diperbarui"
            : "Periksa email kamu"
          : reset
            ? "Buat kata sandi baru"
            : "Lupa kata sandi?"}
      </h1>
      <p>
        {done
          ? reset
            ? "Gunakan kata sandi baru saat masuk berikutnya."
            : "Jika akun terdaftar, tautan untuk mengganti kata sandi akan dikirim ke email kamu. Periksa juga folder spam."
          : reset
            ? "Gunakan minimal 8 karakter."
            : "Masukkan email akunmu untuk menerima tautan pemulihan."}
      </p>
      {!done && (
        <form className="stack" onSubmit={submit}>
          {reset ? (
            <>
              <label>
                Kata sandi baru
                <input name="password" type="password" autoComplete="new-password" minLength={8} required />
              </label>
              <label>
                Ulangi kata sandi
                <input name="confirm" type="password" autoComplete="new-password" minLength={8} required />
              </label>
            </>
          ) : (
            <label>
              Email akun
              <input required name="email" type="email" autoComplete="email" />
            </label>
          )}
          {message && (
            <p className="accessError" role="alert">
              {message}
            </p>
          )}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Memproses…" : reset ? "Simpan kata sandi" : "Kirim tautan"}
          </button>
        </form>
      )}
      <button type="button" className="link" disabled={busy} onClick={close}>
        {reset ? (done ? "Lanjutkan" : "Batal") : "Kembali ke halaman masuk"}
      </button>
    </Entry>
  );
}

function Login() {
  const [forgot, setForgot] = useState(false);
  const [signup, setSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const sent = !!verifyEmail;
  if (forgot) return <Recovery reset={false} close={() => setForgot(false)} />;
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
      if (error?.code === "email_not_confirmed" || (!error && !data.session)) {
        setShowPassword(false);
        setVerifyEmail(credentials.email);
      } else if (error) {
        setMessage(
          error.status === 429
            ? "Terlalu banyak percobaan. Coba lagi nanti."
            : signup
              ? "Pendaftaran gagal. Periksa email dan kata sandi, lalu coba lagi."
              : "Belum bisa masuk. Periksa email dan kata sandi.",
        );
      }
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
          ? "Buka tautan verifikasi di kotak masuk atau folder spam. Jika admin sudah menyetujui akunmu, kamu bisa langsung berlatih setelah verifikasi."
          : signup
            ? "Latihan terbuka setelah email terverifikasi dan admin menyetujui akunmu."
            : "Lanjutkan latihan dan pantau progres TOEFL kamu."}
      </p>
      {sent && <Resend email={verifyEmail} />}
      {!sent && (
        <form className="stack" onSubmit={submit}>
          <div className="entryField">
            <label htmlFor="entry-email">Email</label>
            <div className="entryInput">
              <Mail aria-hidden="true" />
              <input
                id="entry-email"
                name="email"
                required
                type="email"
                placeholder="nama@email.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
          </div>
          <div className="entryField">
            <div className="spread">
              <label htmlFor="entry-password">Kata sandi</label>
              {!signup && (
                <button
                  className="link forgotLink"
                  disabled={busy}
                  type="button"
                  onClick={() => {
                    setShowPassword(false);
                    setMessage("");
                    setForgot(true);
                  }}
                >
                  Lupa kata sandi?
                </button>
              )}
            </div>
            <div className="entryInput">
              <LockKeyhole aria-hidden="true" />
              <input
                key={signup ? "signup" : "login"}
                id="entry-password"
                name="password"
                required
                type={showPassword ? "text" : "password"}
                minLength={signup ? 8 : 1}
                placeholder={signup ? "Minimal 8 karakter" : "Masukkan kata sandi"}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              <button
                type="button"
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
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
          setShowPassword(false);
          setSignup(!sent && !signup);
          setVerifyEmail("");
          setMessage("");
        }}
      >
        {sent ? (
          "Kembali ke halaman masuk"
        ) : signup ? (
          <>
            <span>Sudah punya akun?</span> Masuk
          </>
        ) : (
          <>
            <span>Belum punya akun?</span> Daftar
          </>
        )}
      </button>
      {!sent && (
        <small className="activityNotice">
          <ShieldCheck aria-hidden="true" />
          <span>
            Admin dapat melihat waktu akses, perangkat, aktivitas latihan, dan kendala teknis. Jawabanmu tidak
            masuk ke log.
          </span>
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
        if (
          !(await flush()) &&
          !confirm(
            "Perubahan belum tersimpan. Keluar sekarang akan menghilangkan perubahan tersebut. Tetap keluar?",
          )
        )
          return;
        const { error } = await client!.auth.signOut({ scope: "local" });
        if (error) alert("Belum bisa keluar. Coba lagi.");
      }}
    >
      <LogOut /> Keluar
    </button>
  );
}

export function Gate({ children }: { children: ReactNode }) {
  const [recover, setRecover] = useState(recoveryLink);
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
      if (_event === "PASSWORD_RECOVERY") setRecover(true);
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
    if (!id || recover) return;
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
  }, [id, email, recover]);
  if (!client)
    return (
      <Entry>
        <h1>Konfigurasi belum lengkap</h1>
        <p>Hubungi admin untuk memeriksa pengaturan Supabase.</p>
      </Entry>
    );
  if (id === null) return <Login />;
  if (id && recover) return <Recovery reset close={() => setRecover(false)} />;
  if (!error && (role === "approved" || role === "admin")) return <>{children}</>;
  if (!error && !role)
    return (
      <div className="accessLoading" role="status">
        <img src="/logo.svg" width="38" alt="" />
        Memeriksa akses…
      </div>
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
  const [notice, setNotice] = useState("");
  const refresh = useCallback(async (person?: Member, decision?: Member["status"]) => {
    if (
      person &&
      decision &&
      !confirm(
        decision === "approved" && !person.verified
          ? `Setujui ${person.email} sekarang? Akses belajar tetap terkunci sampai pemilik akun memverifikasi email.`
          : `${decision === "approved" ? "Setujui akses" : decision === "revoked" ? "Cabut akses" : "Tolak pendaftaran"} ${person.email}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      setNotice("");
      const updated = await members(person?.id, decision);
      setList(updated);
      if (decision && person) {
        const account = updated.find((m) => m.id === person.id);
        const waiting = decision === "approved" && account && !account.verified;
        setNotice(
          person.email +
            " · " +
            labels[decision] +
            (waiting ? ". Akses otomatis terbuka setelah verifikasi email." : ""),
        );
      }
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
        sub="Kamu bisa menyetujui lebih dulu. Akses belajar terbuka setelah email juga terverifikasi."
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
              onClick={() => {
                setFilter(k);
                setNotice("");
              }}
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
        {notice && (
          <p className="approvalNotice" role="status">
            {notice}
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
                {m.verified
                  ? "Email terverifikasi"
                  : m.status === "approved"
                    ? "Akses terkunci sampai email terverifikasi"
                    : "Email belum terverifikasi"}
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
                  disabled={busy}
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
