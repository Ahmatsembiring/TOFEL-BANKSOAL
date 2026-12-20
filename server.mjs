import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync, createReadStream, statSync, existsSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import {supplement} from "./tools/supplement.mjs";
const port = Number(process.env.PORT || 6006);
const db = new DatabaseSync(process.env.STUDY_DB || "data/study.sqlite");
const seed = JSON.parse(readFileSync("data/seed.json", "utf8"));
db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;");
if (!db.prepare("PRAGMA user_version").get().user_version) {
  db.exec(`BEGIN;
 CREATE TABLE questions(id TEXT PRIMARY KEY, body TEXT NOT NULL CHECK(json_valid(body)));
 CREATE TABLE passages(id TEXT PRIMARY KEY, body TEXT NOT NULL);
 CREATE TABLE records(id TEXT PRIMARY KEY, body TEXT NOT NULL CHECK(json_valid(body)));
 CREATE TABLE speech(id TEXT PRIMARY KEY, wav BLOB NOT NULL);
 CREATE VIEW sources AS SELECT q.id, json_extract(s.value,'$[0]') document, json_extract(s.value,'$[1]') page FROM questions q,json_each(q.body,'$.sources') s;
 CREATE VIEW options AS SELECT q.id,o.key position,o.value text FROM questions q,json_each(q.body,'$.options') o;
 PRAGMA user_version=1;`);
  const ins = db.prepare("insert into questions values(?,?)");
  for (const q of seed.questions) ins.run(q.id, JSON.stringify(q));
  for (const [id, t] of Object.entries(seed.passages))
    db.prepare("insert into passages values(?,?)").run(id, t);
  db.exec("COMMIT");
}
const read = () =>
  Object.fromEntries(
    db
      .prepare("select * from records")
      .all()
      .map((r) => [r.id, JSON.parse(r.body)]),
  );
const revision = () => JSON.parse(db.prepare("select body from records where id='rev'").get()?.body || "0");
function validate(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return false;
  for (const k of Object.keys(p))
    if (
      ![
        "questions",
        "passages",
        "prefs",
        "marks",
        "history",
        "run",
        "paused",
        "personalNotes",
        "words",
        "plan",
        "highlights",
        "learned",
      ].includes(k)
    )
      return false;
  if (
    p.questions &&
    (!Array.isArray(p.questions) ||
      p.questions.some(
        (q) =>
          !q ||
          typeof q.id !== "string" ||
          !/^\w[\w-]{0,80}$/.test(q.id) ||
          !["S", "L", "R"].includes(q.sec) ||
          !Array.isArray(q.options) ||
          q.options.length !== 4 ||
          !q.options.every((t) => typeof t === "string" && t.trim()) ||
          !/^[ABCD]$/.test(q.key) ||
          !Array.isArray(q.sources) ||
          !q.sources.every((s) => Array.isArray(s) && seed.files[s[0]] && Number.isInteger(s[1])) ||
          !["stem", "script", "group", "topic", "level"].every((k) => typeof q[k] === "string") ||
          (q.audio && !/^data:audio\/(mpeg|wav|x-wav);base64,/.test(q.audio)),
      ))
  )
    return false;
  if (p.passages && Object.values(p.passages).some((t) => typeof t !== "string")) return false;
  for (const k of ["history", "marks", "words", "learned"]) if (k in p && !Array.isArray(p[k])) return false;
  if (
    p.history?.some(
      (r) =>
        !r?.items?.length ||
        !Array.isArray(r.items) ||
        !r.items.every((i) => i?.id && Number.isFinite(i.seconds)) ||
        !Number.isFinite(r.end),
    )
  )
    return false;
  if (
    "prefs" in p &&
    (!p.prefs ||
      typeof p.prefs.name !== "string" ||
      !Number.isFinite(p.prefs.daily) ||
      !Number.isFinite(p.prefs.target))
  )
    return false;
  if (
    "plan" in p &&
    (!Array.isArray(p.plan) ||
      p.plan.some(
        (t) => typeof t?.text !== "string" || typeof t.date !== "string" || typeof t.done !== "boolean",
      ))
  )
    return false;
  if (
    p.words?.some(
      (w) => typeof w?.word !== "string" || typeof w.meaning !== "string" || !Number.isFinite(w.stage),
    )
  )
    return false;
  if (
    "highlights" in p &&
    (!p.highlights ||
      Object.values(p.highlights).some((a) => !Array.isArray(a) || !a.every((v) => typeof v === "string")))
  )
    return false;
  if ("personalNotes" in p && (!p.personalNotes || typeof p.personalNotes !== "object" ||
    Array.isArray(p.personalNotes) || Object.values(p.personalNotes).some(t => typeof t !== "string" || t.length > 4000))) return false;
  if ("paused" in p && !Array.isArray(p.paused)) return false;
  for (const r of [...(p.paused ?? []), ...(p.run ? [p.run] : [])]) {
    if (!r) return false;
    if (
      !Array.isArray(r.ids) ||
      !r.ids[r.index] ||
      !r.answers ||
      !r.spent ||
      !Array.isArray(r.played) ||
      !Array.isArray(r.flags) ||
      !Number.isFinite(r.deadline)
    )
      return false;
    const exists = db.prepare("select 1 from questions where id=?");
    if (
      r.ids.some(
        (id) => typeof id !== "string" || (!exists.get(id) && !p.questions?.some((q) => q.id === id)),
      )
    )
      return false;
  }
  return true;
}
function save(p) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const { questions = [], passages = {}, ...rest } = p;
    const up = db.prepare("insert or replace into questions values(?,?)");
    for (const q of questions) up.run(q.id, JSON.stringify(q));
    for (const [k, v] of Object.entries(passages))
      db.prepare("insert or replace into passages values(?,?)").run(k, v);
    const rev = revision() + 1;
    for (const [k, v] of Object.entries({ ...rest, rev }))
      db.prepare("insert or replace into records values(?,?)").run(k, JSON.stringify(v));
    db.exec("COMMIT");
    return rev;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const pending = new Map();
async function speech({ text, voice }) {
  if (typeof text !== "string" || text.length > 3000 || !text.trim()) throw Error("Teks tidak valid");
  const id = createHash("sha256")
    .update(JSON.stringify([text, voice]))
    .digest("hex");
  const cached = db.prepare("select wav from speech where id=?").get(id);
  if (cached) return cached.wav;
  if (pending.has(id)) return pending.get(id);
  if (pending.size > 5) throw Error("Antrean suara penuh");
  const job = new Promise((ok, fail) => {
    const child = spawn(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", readFileSync("tools/speech.ps1", "utf8")],
      { windowsHide: true, timeout: 30000 },
    );
    const parts = [];
    child.stdout.on("data", (p) => parts.push(p));
    child.stderr.resume();
    child.on("error", fail);
    child.on("close", (code) => {
      const bytes = Buffer.concat(parts);
      if (code || bytes.toString("ascii", 0, 4) !== "RIFF")
        return fail(Error("Suara Windows tidak tersedia"));
      db.prepare("insert or replace into speech values(?,?)").run(id, bytes);
      ok(bytes);
    });
    child.stdin.end(Buffer.from(JSON.stringify({ text, voice })).toString("base64"));
  }).finally(() => pending.delete(id));
  pending.set(id, job);
  return job;
}
const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".html": "text/html",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".png": "image/png",
};
createServer(async (req, res) => {
  const send = (data, status = 200, type = "application/json") => {
    res.writeHead(status, {
      "Content-Type": type,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(type === "application/json" ? JSON.stringify(data) : data);
  };
  try {
    const host = req.headers.host;
    if (
      !["127.0.0.1:" + port, "localhost:" + port].includes(host) ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    )
      return send({}, 403);
    const path = new URL(req.url, "http://" + host).pathname;
    if (req.method === "GET" && path === "/api/data")
      return send({
        files: seed.files,
        topics: seed.topics,
        questions: db
          .prepare("select body from questions")
          .all()
          .map((r) => supplement(JSON.parse(r.body))),
        passages: Object.fromEntries(
          db
            .prepare("select * from passages")
            .all()
            .map((r) => [r.id, r.body]),
        ),
        rev: 0,
        ...read(),
      });
    if (req.method === "POST") {
      if (req.headers["content-type"] !== "application/json") return send({}, 415);
      let size = 0;
      const chunks = [];
      for await (const c of req) {
        size += c.length;
        if (size > 128 * 1024 * 1024) return send({}, 413);
        chunks.push(c);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString());
      if (path === "/api/speech") return send(await speech(body), 200, "audio/wav");
      if (path === "/api/validate")
        return validate(body.patch) ? send({ ok: true }) : send({ error: "Isi berkas tidak sesuai" }, 400);
      if (path !== "/api/save" || !validate(body.patch)) return send({ error: "Format tidak valid" }, 400);
      if (body.rev !== revision()) return send({ error: "Data berubah di tab lain. Muat ulang." }, 409);
      return send({ rev: save(body.patch) });
    }
    const src = path.match(/^\/source\/([0-7])$/);
    const file = src
      ? resolve(seed.files[src[1]])
      : resolve("dist", "." + (path === "/" ? "/index.html" : path));
    if ((!src && !file.startsWith(resolve("dist") + sep)) || !existsSync(file) || !statSync(file).isFile())
      return send({}, 404);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e.message);
    send({ error: "Gagal memproses data lokal." }, 400);
  }
}).listen(port, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + port;
  console.log("TOEFL 600+  " + url);
  if (process.argv.includes("--open") && process.platform === "win32")
    spawn("explorer.exe", [url], { windowsHide: true });
});
