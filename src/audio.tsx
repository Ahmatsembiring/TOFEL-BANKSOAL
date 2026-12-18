import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Volume2, Settings2 } from "lucide-react";
import { current, setPrefs, toast, useData } from "./store";
import type { Question } from "./model";
import { online, reportActivity } from "./online";
type Role = "Woman" | "Man" | "Narrator";
let audio: HTMLAudioElement | undefined;
let token = 0;
let paused = false;
let url = "";
export function stop() {
  token++;
  paused = false;
  audio?.pause();
  audio = undefined;
  if (url) URL.revokeObjectURL(url);
  window.speechSynthesis?.cancel();
}
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
function web(text: string, voice: Role) {
  const p = current().prefs;
  return new Promise<void>((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    u.voice =
      voices.find((v) => v.name === p[voice]) ||
      voices[voice === "Man" ? 0 : voice === "Woman" ? 1 : 2] ||
      null;
    u.lang = "en-US";
    u.rate = p.rate;
    u.volume = p.volume;
    u.pitch = voice === "Woman" ? 1.13 : voice === "Man" ? 0.9 : 1;
    u.onend = () => resolve();
    u.onerror = () => reject(Error("TTS browser gagal"));
    speechSynthesis.speak(u);
  });
}
export async function speak(
  text: string,
  opts: {
    src?: string;
    step?: (speaker: string, percent: number) => void;
    finish?: () => void;
    fail?: () => void;
  } = {},
) {
  stop();
  const id = token;
  const lines = opts.src
    ? ["Audio"]
    : text
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
  try {
    for (const [i, line] of lines.entries()) {
      if (id !== token) return;
      const match = line.match(/^(Woman|Man|Narrator):\s*/i);
      const voice = (match?.[1] || "Narrator") as Role;
      const phrase = line.slice(match?.[0].length || 0);
      const p = current().prefs;
      opts.step?.(opts.src ? "Audio" : voice, (100 * i) / lines.length);
      let src = opts.src;
      if (!online && !src && p.engine === "Windows") {
        try {
          const res = await fetch("/api/speech", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: phrase, voice }),
          });
          if (res.ok) {
            const blob = await res.blob();
            if (id !== token) return;
            url = URL.createObjectURL(blob);
            src = url;
          }
        } catch {}
      }
      while (paused && id === token) await sleep(100);
      if (id !== token) return;
      if (src)
        await new Promise<void>((resolve, reject) => {
          const el = new Audio(src);
          audio = el;
          el.playbackRate = p.rate;
          el.volume = p.volume;
          el.ontimeupdate = () => {
            if (el.duration && token === id)
              opts.step?.(
                opts.src ? "Audio" : voice,
                (100 * (i + el.currentTime / el.duration)) / lines.length,
              );
          };
          el.onended = () => resolve();
          el.onerror = () => reject(Error("Audio gagal"));
          el.play().catch(reject);
        });
      else await web(phrase, voice);
      if (id !== token) return;
      if (url) {
        URL.revokeObjectURL(url);
        url = "";
      }
      audio = undefined;
      if (i < lines.length - 1) await sleep(p.delay);
    }
    if (id === token) opts.finish?.();
  } catch {
    if (id === token) {
      toast("Audio tidak dapat diputar. Periksa pengaturan suara perangkat.");
      reportActivity("audio_error");
      opts.fail?.();
    }
  }
}
export function AudioSettings() {
  const { prefs: p } = useData(),
    [voices, set] = useState<string[]>([]);
  useEffect(() => {
    const update = () =>
      set(
        window.speechSynthesis
          ?.getVoices()
          .filter((v) => v.lang.startsWith("en"))
          .map((v) => v.name) || [],
      );
    update();
    window.speechSynthesis?.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", update);
  }, []);
  return (
    <div className="stack">
      <div className="two">
        <label>
          Mesin suara
          <select value={p.engine} onChange={(e) => setPrefs({ engine: e.target.value })}>
            {!online && <option>Windows</option>}
            <option>Browser</option>
          </select>
        </label>
        <label>
          Jeda antarkalimat
          <select value={p.delay} onChange={(e) => setPrefs({ delay: +e.target.value })}>
            {[250, 500, 1000, 1500, 2000].map((t) => (
              <option value={t} key={t}>
                {t} ms
              </option>
            ))}
          </select>
        </label>
      </div>
      {p.engine === "Browser" ? (
        (["Woman", "Man", "Narrator"] as const).map((k) => (
          <label key={k}>
            {k}
            <select value={p[k]} onChange={(e) => setPrefs({ [k]: e.target.value })}>
              <option value="">Otomatis</option>
              {voices.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))
      ) : (
        <small>
          Suara lokal Zira dan David. Narator menggunakan tempo berbeda. Browser menjadi cadangan bila suara
          Windows tidak tersedia.
        </small>
      )}
      <label className="row">
        <input type="checkbox" checked={p.auto} onChange={(e) => setPrefs({ auto: e.target.checked })} />
        Putar otomatis saat latihan
      </label>
    </div>
  );
}
export function AudioCheck({ onReady }: { onReady: (v: boolean) => void }) {
  const [status, set] = useState("");
  useEffect(() => stop, []);
  return (
    <>
      <button
        type="button"
        className="btn"
        disabled={status === "Memutar…"}
        onClick={() => {
          onReady(false);
          set("Memutar…");
          speak("Narrator: Please check your headphones. Can you hear my voice?", {
            finish: () => set("Selesai"),
            fail: () => set("Gagal"),
          });
        }}
      >
        <Volume2 /> Tes audio {status}
      </button>
      {status === "Gagal" && <small role="alert">Periksa suara perangkat dan coba lagi sebelum mulai.</small>}
      <label className="row">
        <input
          key={status}
          type="checkbox"
          disabled={status !== "Selesai"}
          onChange={(e) => onReady(e.target.checked)}
        />
        Saya mendengar suara dengan jelas.
      </label>
    </>
  );
}
export function Player({
  includeContext = true,
  q,
  exam = false,
  used = false,
  onPlay,
  onFail,
  onEnd,
}: {
  q: Question;
  includeContext?: boolean;
  exam?: boolean;
  used?: boolean;
  onPlay?: () => void;
  onFail?: () => void;
  onEnd?: () => void;
}) {
  const { prefs: p } = useData();
  const [mode, set] = useState("idle"),
    [speaker, name] = useState("Listening"),
    [progress, update] = useState(0),
    [settings, toggle] = useState(false);
  const locked = useRef(false);
  function play() {
    if (exam && (locked.current || used)) return;
    locked.current = true;
    set("playing");
    onPlay?.();
    const intro = q.n === 1 ? "Narrator: Listen to the conversation. Then choose the best answer.\n" : "";
    speak(intro + [includeContext ? q.context : "", q.script].filter(Boolean).join("\n"), {
      src: q.audio,
      step: (v, x) => {
        name(v);
        update(x);
      },
      finish: () => {
        set("done");
        update(100);
        onEnd?.();
      },
      fail: () => {
        set("failed");
        onFail?.();
        locked.current = false;
      },
    });
  }
  const autoplay = useEffectEvent(() => {
    if ((exam || p.auto) && !used && !locked.current) play();
  });
  useEffect(() => {
    const t = setTimeout(autoplay, 250);
    return () => {
      clearTimeout(t);
      stop();
    };
  }, []);
  function press() {
    if (mode === "playing") {
      paused = true;
      audio?.pause();
      window.speechSynthesis?.pause();
      set("paused");
    } else if (mode === "paused") {
      paused = false;
      audio?.play();
      window.speechSynthesis?.resume();
      set("playing");
    } else play();
  }
  return (
    <div className="audio stack">
      <div className="row">
        {exam && mode === "failed" && (
          <button type="button" className="btn" onClick={play}>
            Coba audio lagi
          </button>
        )}
        {!exam && (
          <button
            type="button"
            className="btn primary"
            onClick={press}
            title={mode === "playing" ? "Jeda" : "Putar"}
          >
            {mode === "playing" ? <Pause /> : <Play />}
          </button>
        )}
        <div style={{ flex: 1 }}>
          <div className="spread">
            <b>{speaker}</b>
            <small>
              {mode === "failed"
                ? "Gagal diputar"
                : mode === "done"
                  ? "Selesai"
                  : exam
                    ? "Sekali putar"
                    : Math.round(progress) + "%"}
            </small>
          </div>
          <progress max="100" value={progress} />
        </div>
        {!exam && (
          <button type="button" onClick={play} title="Putar ulang">
            <RotateCcw />
          </button>
        )}
      </div>
      <div className="row wrap">
        <Volume2 size={18} />
        <input
          type="range"
          aria-label="Volume"
          value={p.volume}
          step=".05"
          min="0"
          max="1"
          onChange={(e) => {
            setPrefs({ volume: +e.target.value });
            if (audio) audio.volume = +e.target.value;
          }}
        />
        {!exam && (
          <>
            <select
              aria-label="Kecepatan suara"
              value={p.rate}
              onChange={(e) => {
                setPrefs({ rate: +e.target.value });
                if (audio) audio.playbackRate = +e.target.value;
              }}
            >
              {[0.65, 0.8, 1, 1.15, 1.3, 1.5].map((v) => (
                <option value={v} key={v}>
                  {v}×
                </option>
              ))}
            </select>
            <button type="button" title="Suara" onClick={() => toggle(!settings)}>
              <Settings2 />
            </button>
          </>
        )}
      </div>
      {settings && <AudioSettings />}
    </div>
  );
}
