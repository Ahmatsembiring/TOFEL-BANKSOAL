import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { upgrade, learningUpgrade } from "../tools/supplement.mjs";
import { prepare } from "../tools/prepare-supabase.mjs";

test("Registration, owner approval, progress isolation and revocation", async () => {
  const db = new PGlite();
  const [owner, student, other] = [1, 2, 3].map((n) => "00000000-0000-4000-8000-00000000000" + n);
  const query = async (sql) => (await db.query(sql)).rows;
  const first = async (sql) => Object.values((await query(sql))[0])[0];
  const login = (id) => db.exec(`set role authenticated; set "request.jwt.claim.sub" = '${id}'`);
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select current_setting('request.jwt.claim.sub',true)::uuid
      $$;
      grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key, email text, created_at timestamptz default now(),
        last_sign_in_at timestamptz, email_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz);
      insert into auth.users(id,email,email_confirmed_at) values
        ('${student}','student@example.test',now()), ('${owner}','owner@example.test',now()),
        ('${other}','other@example.test',null);
    `);
    const path = "work/nonexistent-test.sqlite";
    await assert.rejects(db.exec(prepare(owner, path, "student@example.test")), /Cek UID dan email admin/);
    await db.exec("rollback");
    const setup = prepare(owner, path, "owner@example.test");
    const results = await db.exec(setup);
    assert.deepEqual(results.at(-1).rows, [
      { admin: "owner@example.test", soal: 570, bacaan: 20, progres_admin: false },
    ]);
    await db.exec(setup);
    const raw = JSON.parse(readFileSync("data/seed.json", "utf8")).questions;
    raw.find((q) => q.id === "OneL1").script = "Custom audio text";
    await db.query(
      "update public.toefl_material set body=jsonb_set(body,'{questions}',$1::jsonb) where id=1",
      [JSON.stringify(raw)],
    );
    await db.exec(upgrade());
    const before = await first("select rev from public.toefl_material");
    const upgraded = await db.exec(upgrade());
    assert.equal(Number(upgraded.at(-1).rows[0].listening_siap), 250);
    assert.equal(Number(upgraded.at(-1).rows[0].naskah_latihan), 199);
    assert.equal(Number(upgraded.at(-1).rows[0].pembahasan), 569);
    assert.equal(
      await first(
        "select q->>'script' from public.toefl_material m, jsonb_array_elements(body->'questions') q where q->>'id'='OneL1'",
      ),
      "Custom audio text",
    );
    assert.equal(await first("select rev from public.toefl_material"), before);
    const migration = learningUpgrade();
    await db.exec(`insert into toefl_private.decisions(user_id,status) values ('${other}','rejected')`);
    await db.exec(migration);
    const meaningCount = await first(
      "select count(*)::int from public.toefl_material m, jsonb_array_elements(body->'questions') q where q->>'sec'='S' and coalesce(q->>'translation','')<>''",
    );
    assert.equal(meaningCount, 120);
    const migratedRevision = await first("select rev from public.toefl_material");
    await db.exec(migration);
    assert.equal(await first("select rev from public.toefl_material"), migratedRevision);
    const approval = readFileSync("supabase/approval.sql", "utf8");
    await db.exec(approval);
    await db.exec(approval);
    await db.exec("set role anon");
    await assert.rejects(query("select public.toefl_admin()"), { code: "42501" });
    await assert.rejects(query("select * from public.toefl_material"), { code: "42501" });
    await assert.rejects(query("select public.toefl_members()"), { code: "42501" });
    await login(student);
    const issue = () =>
      query("insert into public.toefl_issues(question_id,category,detail) values ('AL1','Audio','terputus')");
    await assert.rejects(issue(), { code: "42501" });
    const status = () => first("select public.toefl_access()");
    const count = () => first("select count(*)::int from public.toefl_material");
    const decide = (id, state) => first(`select public.toefl_members('${id}','${state}')`);
    const write = (id) => query(`insert into public.toefl_progress values ('${id}',1,'{}')`);
    assert.equal(await status(), "pending");
    assert.equal(await count(), 0);
    const report = (kind) => first(`select public.toefl_report('${kind}')`);
    const dashboard = () => first("select public.toefl_admin()");
    await assert.rejects(dashboard(), { code: "42501" });
    await assert.rejects(report("opened"), { code: "42501" });
    await assert.rejects(write(student), { code: "42501" });
    await assert.rejects(decide(student, "approved"), { code: "42501" });
    await assert.rejects(query("select * from toefl_private.owner"), { code: "42501" });
    await login(owner);
    assert.equal(await status(), "admin");
    assert.equal((await first("select public.toefl_members()")).length, 2);
    assert.equal((await dashboard()).pending, 1);
    assert.equal((await first("select public.toefl_admin(false,'other@','rejected')")).totalEvents, 1);
    await assert.rejects(decide(owner, "revoked"));
    const preapproved = (await decide(other, "approved")).find((m) => m.id === other);
    assert.equal(preapproved.status, "approved");
    assert.equal(preapproved.verified, false);
    await login(other);
    assert.equal(await status(), "pending");
    assert.equal(await count(), 0);
    await assert.rejects(write(other), { code: "42501" });
    await assert.rejects(decide(other, "approved"), { code: "42501" });
    await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${other}'`);
    await login(other);
    assert.equal(await status(), "approved");
    assert.equal(await count(), 1);
    await login(owner);
    await decide(other, "rejected");
    await assert.rejects(decide(student, "admin"));
    await decide(student, "rejected");
    await login(student);
    assert.equal(await status(), "rejected");
    assert.equal(await count(), 0);
    await login(owner);
    await decide(student, "approved");
    await write(owner);
    await login(student);
    await issue();
    assert.deepEqual(await query("select * from public.toefl_issues"), []);
    await assert.rejects(issue(), { code: "23505" });
    assert.deepEqual(await query("update public.toefl_issues set resolved=true returning id"), []);
    await login(owner);
    assert.equal((await query("update public.toefl_issues set resolved=true returning id")).length, 1);
    await login(student);
    assert.equal(await status(), "approved");
    assert.equal(await first("select jsonb_array_length(body->'questions') from public.toefl_material"), 570);
    assert.deepEqual(await query("update public.toefl_material set rev=123 returning rev"), []);
    await assert.rejects(decide(other, "approved"), { code: "42501" });
    assert.deepEqual(await query("select * from public.toefl_progress"), []);
    await assert.rejects(write(other), { code: "42501" });
    await assert.rejects(dashboard(), { code: "42501" });
    await assert.rejects(query("select * from toefl_private.events"), { code: "42501" });
    await assert.rejects(report("approved"), { code: "42501" });
    await db.exec(`set request.headers='{"user-agent":"Android Mobile"}'`);
    await report("opened");
    await report("opened");
    await report("audio_error");
    await write(student);
    const progress = async (body) =>
      db.query("update public.toefl_progress set body=$1::jsonb where user_id=$2", [
        JSON.stringify(body),
        student,
      ]);
    await progress({ run: { id: "sample", exam: false } });
    await progress({ run: { id: "sample", answers: { item: "PRIVATE_ANSWER" } } });
    await progress({ run: null, paused: [{ id: "sample" }] });
    await progress({ run: { id: "sample" }, paused: [] });
    await progress({
      run: null,
      history: [{ id: "sample", items: [{ sec: "R", answer: "PRIVATE_ANSWER" }] }],
    });
    assert.equal(await first("select user_id from public.toefl_progress"), student);
    await login(owner);
    assert.equal(await first("select count(*)::int from public.toefl_progress"), 1);
    await query("update public.toefl_material set body=body,rev=rev+1");
    await decide(student, "revoked");
    await decide(student, "revoked");
    const summary = await dashboard();
    assert.equal(summary.total, 2);
    assert.equal(summary.questions, 570);
    assert.equal(summary.pending, 0);
    assert.equal(summary.week.length, 7);
    assert.equal(summary.week.at(-1).count, 1);
    const log = await first("select public.toefl_admin(false,'STUDENT@')");
    assert.deepEqual(log.rows.map((r) => r.kind).sort(), [
      "approved",
      "audio_error",
      "opened",
      "practice_end",
      "practice_start",
      "rejected",
      "revoked",
      "signup",
    ]);
    assert.equal(log.rows.find((r) => r.kind === "practice_end").section, "R");
    assert.equal(log.rows.find((r) => r.kind === "opened").device, "HP");
    assert.ok(!JSON.stringify(log).includes("PRIVATE_ANSWER"));
    assert.equal((await first("select public.toefl_admin(false,'','errors')")).totalEvents, 1);
    // One translation migration and one edit by the admin. Reapplying the migration is a no-op.
    assert.equal((await first("select public.toefl_admin(false,'','material')")).totalEvents, 2);
    assert.equal((await first("select public.toefl_admin(false,'','','2100-01-01')")).totalEvents, 0);
    await login(student);
    assert.equal(await status(), "revoked");
    assert.equal(await count(), 0);
    assert.deepEqual(await query("select * from public.toefl_progress"), []);
    await db.exec(`reset role;
      create table auth.audit_log_entries(id uuid default gen_random_uuid(),created_at timestamptz default now(),payload jsonb);
      insert into auth.audit_log_entries(payload) values ('{"actor_id":"${student}","action":"logout"}');
      update auth.users set last_sign_in_at=now() where id='${student}';`);
    await db.exec(migration);
    await login(owner);
    assert.equal((await first("select public.toefl_admin(false,'','logout')")).totalEvents, 1);
    assert.equal((await first("select public.toefl_admin(false,'','login')")).totalEvents, 1);
    assert.equal((await first("select public.toefl_admin(false,'','revoked')")).totalEvents, 1);
  } finally {
    await db.close();
  }
});
