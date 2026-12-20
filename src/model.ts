export const names = { L: "Listening", S: "Structure", R: "Reading" };
export type Sec = keyof typeof names;
export const secs = Object.keys(names) as Sec[];
export const full = {
  L: "Listening Comprehension",
  S: "Structure & Written Expression",
  R: "Reading Comprehension",
};
export const duration = { L: 35, S: 25, R: 55 };
export const sets = ["Paket A", "Paket B", "Practice Test One", "Practice Test Two", "Practice Test Three"];
export const docs = [1, 2, 3, 5, 4];
export type Question = {
  id: string;
  n: number;
  sec: Sec;
  topic: string;
  stem: string;
  options: string[];
  group: string;
  script: string;
  context?: string;
  key: string;
  level: string;
  sources: [number, number][];
  verified: boolean;
  disputed?: boolean;
  fix?: string;
  translation?: string;
  note?: string;
  audio?: string;
  adapted?: boolean;
  reasons?: string[];
  evidence?: string;
};
export type Item = {
  answeredAt?: number;
  id: string;
  answer: string;
  key: string;
  seconds: number;
  topic: string;
  sec: Sec;
};
export type Result = {
  diagnostic?: boolean;
  id: string;
  title: string;
  exam: boolean;
  items: Item[];
  end: number;
};
export type Run = {
  diagnostic?: boolean;
  id: string;
  title: string;
  ids: string[];
  index: number;
  answers: Record<string, string>;
  answeredAt?: Record<string, number>;
  flags: string[];
  spent: Record<string, number>;
  played: string[];
  exam: boolean;
  deadline: number;
  started: number;
};
export type Word = {
  word: string;
  meaning: string;
  example: string;
  syn: string;
  ant: string;
  kind: string;
  due: number;
  stage: number;
};
export const prefs = {
  name: "Ahmat",
  fullName: "",
  campus: "",
  photo: "",
  dark: false,
  small: false,
  target: 600,
  daily: 20,
  examDate: "",
  volume: 0.85,
  rate: 1,
  delay: 500,
  auto: false,
  engine: "Windows",
  Man: "",
  Woman: "",
  Narrator: "",
  font: 18,
};
export type State = {
  rev: number;
  files: string[];
  topics: string[];
  questions: Question[];
  passages: Record<string, string>;
  prefs: typeof prefs;
  marks: string[];
  history: Result[];
  run: Run | null;
  paused: Run[];
  personalNotes: Record<string, string>;
  words: Word[];
  plan: { date: string; text: string; done: boolean }[];
  highlights: Record<string, string[]>;
  learned: string[];
};
export function unfinished({ run, paused }: Pick<State, "run" | "paused">) {
  return run ? [run, ...paused] : paused;
}

// Count one response per question in each session. Legacy sessions lack per-answer times.
export function dailyCounts(state: Pick<State, "run" | "paused" | "history">) {
  const counts = new Map<string, number>();
  function add(at: number) {
    const key = dateKey(new Date(at));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const result of state.history)
    for (const item of result.items) if (item.answer) add(item.answeredAt ?? result.end);
  for (const run of unfinished(state))
    for (const id of run.ids) if (run.answers[id]) add(run.answeredAt?.[id] ?? run.started);
  return counts;
}

export function pack(qs: Question[], set: number) {
  return qs
    .filter((q) => q.sources.some((s) => s[0] === docs[set]))
    .sort((a, b) => secs.indexOf(a.sec) - secs.indexOf(b.sec) || a.n - b.n);
}
export function ready(q: Question) {
  return !!(q.sec !== "L" || q.audio || q.script.trim());
}
export const diagnosticMinutes = { L: 3, S: 3, R: 4 };
export function diagnosticQuestions(qs: Question[], passages: State["passages"]) {
  const list = ["AL1", "AL34", "AL36", "TwoS1", "TwoS7", "TwoS20", "TwoR1", "TwoR2", "TwoR3"].map((id) =>
    qs.find((q) => q.id === id),
  );
  return list.every(
    (q): q is Question =>
      !!q &&
      ready(q) &&
      !q.disputed &&
      !!q.key &&
      q.options.length === 4 &&
      (q.sec !== "R" || !!passages[q.group]),
  )
    ? list
    : [];
}
export function eligible(qs: Question[], passages: State["passages"]) {
  return qs.every((q) => q.verified) && completePractice(qs, passages);
}
export function completePractice(qs: Question[], passages: State["passages"]) {
  return (
    secs.every((s) => {
      const a = qs.filter((q) => q.sec === s);
      return (
        a.length === (s === "S" ? 40 : 50) &&
        a.every(
          (q, j) =>
            q.n === j + 1 &&
            ready(q) &&
            q.options.every((option) => option.trim()) &&
            (q.sec !== "R" || passages[q.group]) &&
            q.options.length === 4 &&
            /^[ABCD]$/.test(q.key),
        )
      );
    }) &&
    ["Short Conversations", "Longer Conversations", "Short Talks"].every((t) =>
      qs.some((q) => q.sec === "L" && q.topic === t),
    )
  );
}
export function stats(items: Item[]) {
  const correct = items.filter((i) => i.answer === i.key).length,
    blank = items.filter((i) => !i.answer).length,
    total = items.length;
  return {
    total,
    correct,
    blank,
    wrong: total - blank - correct,
    acc: total ? Math.round((correct * 100) / total) : 0,
    seconds: items.reduce((a, b) => a + b.seconds, 0),
  };
}
export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function day(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
export function clock(s: number) {
  return [Math.floor(s / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
}
export function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let j = r.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [r[j], r[k]] = [r[k], r[j]];
  }
  return r;
}
export function grouped(qs: Question[], count: number) {
  const m = new Map<string, Question[]>();
  for (const q of qs) {
    const k = q.group ? q.sec + q.group : q.id;
    if (!m.has(k)) m.set(k, []);
    m.get(k)?.push(q);
  }
  return shuffle([...m.values()])
    .flatMap((a) => a.sort((u, v) => u.n - v.n))
    .slice(0, count);
}
export function breakdown(items: Item[]) {
  return Object.entries(Object.groupBy(items, (i) => i.topic))
    .map(([topic, a]) => ({ topic, ...stats(a || []) }))
    .sort((a, b) => a.acc - b.acc || b.total - a.total);
}
export function mistakes(history: Result[]) {
  const m = new Map<string, { last: Item; count: number; level: number; due: number }>();
  for (const r of history)
    for (const i of r.items) {
      const old = m.get(i.id),
        bad = i.answer !== i.key;
      if (!old && !bad) continue;
      const level = bad ? 0 : (old?.level || 0) + 1;
      m.set(i.id, {
        last: i,
        count: (old?.count || 0) + Number(bad),
        level,
        due: r.end + [1, 3, 7, 14, 30][Math.min(level, 4)] * 86400000,
      });
    }
  return m;
}
export function toggle(a: string[], v: string) {
  return a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
}
// Ujian mengulang nomor soal di tiap bagian. Latihan memakai urutan seluruh sesi.
export function sessionBoard(run: Run, map: Map<string, Question>) {
  const section = map.get(run.ids[run.index])?.sec;
  const board = run.ids
    .map((id, i) => ({ q: map.get(id)!, i }))
    .filter(({ q }) => !run.exam || q.sec === section);
  const position = board.findIndex(({ i }) => i === run.index) + 1;
  const answered = board.filter(({ q }) => run.answers[q.id]).length;
  return { board, position, answered };
}

export function nextSection(run: Run, map: Map<string, Question>) {
  const s = map.get(run.ids[run.index])?.sec;
  return run.ids.findIndex((id, i) => i > run.index && map.get(id)?.sec !== s);
}
export function timeLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}
export function segments(q: Question) {
  let rest = q.stem;
  const parts = [];
  for (const v of q.options) {
    const p = rest.indexOf(v);
    if (p < 0) return [];
    parts.push(rest.slice(0, p), v);
    rest = rest.slice(p + v.length);
  }
  return [...parts, rest];
}
