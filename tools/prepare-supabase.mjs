import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {supplement} from "./supplement.mjs";
import { notes } from "../src/notes.ts";

export function prepare(owner, path, email = "") {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(owner))
    throw Error("Masukkan UID admin dari Authentication > Users.");
  if (email && !/^[^\s@]+@[^\s@]+$/.test(email)) throw Error("Email admin tidak valid.");
  const seed = JSON.parse(readFileSync("data/seed.json", "utf8"));
  const material = {
    files: seed.files,
    topics: seed.topics,
    questions: seed.questions,
    passages: seed.passages,
  };
  const personal = {};
  if (existsSync(path)) {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
      db.exec("BEGIN");
      material.questions = db
        .prepare("select body from questions order by rowid")
        .all()
        .map((r) => JSON.parse(r.body));
      material.passages = Object.fromEntries(
        db
          .prepare("select * from passages")
          .all()
          .map((r) => [r.id, r.body]),
      );
      for (const { id, body } of db.prepare("select * from records where id != 'rev'").all())
        personal[id] = JSON.parse(body);
      db.exec("COMMIT");
    } finally {
      db.close();
    }
  }
  material.questions=material.questions.map(supplement);
  for (const question of material.questions) {
    const info = notes[question.id];
    if (!info) continue;
    question.note ||= info[0];
    question.translation ||= info[1];
    question.evidence ||= info[2];
  }
  const literal = (data) => "'" + JSON.stringify(data).replaceAll("'", "''") + "'::jsonb";
  const statements = [
    `insert into public.toefl_material(id,body) values(1,${literal(material)}) on conflict do nothing;`,
  ];
  if (Object.keys(personal).length)
    statements.push(
      `insert into public.toefl_progress(user_id,rev,body) values('${owner}',1,${literal(personal)}) on conflict do nothing;`,
    );
  return readFileSync("supabase/setup.sql", "utf8")
    .replace("commit;", () => "commit;\n" + readFileSync("supabase/reports.sql", "utf8"))
    .replace("ADMIN_UID", owner)
    .replace("-- INITIAL_DATA", () => statements.join("\n"))
    .replace("ADMIN_EMAIL", () => email.replaceAll("'", "''"));
}

if (import.meta.main) {
  const { positionals } = parseArgs({ allowPositionals: true });
  const sql = prepare(positionals[0] || process.env.TOEFL_ADMIN_UID, "data/study.sqlite", positionals[1]);
  mkdirSync("work", { recursive: true });
  writeFileSync("work/setup.sql", sql);
  console.log("work/setup.sql siap. Isinya privat. Jalankan di SQL Editor proyek toefl-600.");
}
