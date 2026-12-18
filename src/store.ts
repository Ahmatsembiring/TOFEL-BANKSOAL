import { useSyncExternalStore } from "react";
import { type State, type Question, type Sec, prefs, duration, diagnosticMinutes, ready } from "./model";
import { loadOnline, online, reportActivity, saveOnline, type Access } from "./online";
let state: State;
let message = "";
const listeners = new Set<() => void>();
function emit() {
  for (const f of listeners) f();
}
function listen(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}
export function useData() {
  return useSyncExternalStore(listen, () => state);
}
export function useNotice() {
  return useSyncExternalStore(listen, () => message);
}
let timeout: number;
export function toast(t: string) {
  message = t;
  emit();
  clearTimeout(timeout);
  timeout = window.setTimeout(() => {
    message = "";
    emit();
  }, 3200);
}
async function localData() {
  const r = await fetch("/api/data");
  if (!r.ok) throw Error();
  return r.json();
}
export async function init(account?: { id: string; name: string; role: Access }) {
  const data = account ? await loadOnline(account.id, account.name, account.role) : await localData();
  failed = false;
  state = {
    marks: [],
    history: [],
    run: null,
    words: [],
    highlights: {},
    plan: [],
    learned: [],
    ...data,
    prefs: { ...prefs, ...data.prefs },
  };
  rev = state.rev;
  currentBefore = state.questions;
}
let rev = 0,
  pending = 0,
  failed = false;
let queue = Promise.resolve();
window.addEventListener("beforeunload", (e) => {
  if (pending || failed) {
    e.preventDefault();
    e.returnValue = true;
  }
});
export const current = () => state;
export const flush = () => queue;
export function save(patch: Partial<State>) {
  if (failed) return;
  state = { ...state, ...patch };
  const snapshot = state;
  const body = { ...patch };
  if (!online && patch.questions) {
    const m = new Map(currentBefore.map((q) => [q.id, q]));
    body.questions = patch.questions.filter((q) => m.get(q.id) !== q);
    currentBefore = patch.questions;
  }
  emit();
  pending++;
  queue = queue
    .then(async () => {
      if (failed) return;
      if (online) {
        rev = await saveOnline(snapshot, body, rev);
        return;
      }
      const r = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patch: body, rev }),
      });
      if (!r.ok) throw Error((await r.json()).error);
      rev = (await r.json()).rev;
    })
    .catch((e) => {
      if (online) reportActivity("save_error");
      failed = true;
      alert("Perubahan belum tersimpan. " + e.message + " Ekspor cadangan sebelum memuat ulang.");
    })
    .finally(() => {
      pending--;
    });
  return queue;
}
let currentBefore: Question[] = [];
export function setPrefs(p: Partial<State["prefs"]>) {
  save({ prefs: { ...state.prefs, ...p } });
}
export function go(path: string) {
  location.hash = path;
}
export function start(qs: Question[], title: string, exam = false, diagnostic = false) {
  if (!qs.length || qs.some((q) => !ready(q)))
    return toast("Belum ada soal yang dapat diputar. Lengkapi audio atau transkrip.");
  if (state.run && !confirm("Ganti sesi yang belum selesai? Jawaban sesi tersebut akan dihapus.")) return;
  save({
    run: {
      id: crypto.randomUUID(),
      title,
      ids: qs.map((q) => q.id),
      index: 0,
      answers: {},
      spent: {},
      played: [],
      flags: [],
      exam,
      diagnostic,
      deadline: exam ? Date.now() + (diagnostic ? diagnosticMinutes : duration)[qs[0].sec] * 60000 : 0,
      started: Date.now(),
    },
  });
  go("sesi");
}
export function section(s: Sec) {
  return state.questions
    .filter((q) => q.sec === s && ready(q))
    .sort((a, b) => Number(b.verified) - Number(a.verified) || Number(!!a.disputed) - Number(!!b.disputed));
}
export function download(o: unknown, name: string) {
  const el = document.createElement("a");
  el.download = name + ".json";
  el.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: "application/json" }));
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 3000);
}
