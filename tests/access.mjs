import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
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
        email_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz);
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
    await db.exec("set role anon");
    await assert.rejects(query("select * from public.toefl_material"), { code: "42501" });
    await assert.rejects(query("select public.toefl_members()"), { code: "42501" });
    await login(student);
    const status = () => first("select public.toefl_access()");
    const count = () => first("select count(*)::int from public.toefl_material");
    const decide = (id, state) => first(`select public.toefl_members('${id}','${state}')`);
    const write = (id) => query(`insert into public.toefl_progress values ('${id}',1,'{}')`);
    assert.equal(await status(), "pending");
    assert.equal(await count(), 0);
    await assert.rejects(write(student), { code: "42501" });
    await assert.rejects(decide(student, "approved"), { code: "42501" });
    await assert.rejects(query("select * from toefl_private.owner"), { code: "42501" });
    await login(owner);
    assert.equal(await status(), "admin");
    assert.equal((await first("select public.toefl_members()")).length, 2);
    await assert.rejects(decide(owner, "revoked"));
    await assert.rejects(decide(other, "approved"));
    await assert.rejects(decide(student, "admin"));
    await decide(student, "rejected");
    await login(student);
    assert.equal(await status(), "rejected");
    assert.equal(await count(), 0);
    await login(owner);
    await decide(student, "approved");
    await write(owner);
    await login(student);
    assert.equal(await status(), "approved");
    assert.equal(await first("select jsonb_array_length(body->'questions') from public.toefl_material"), 570);
    assert.deepEqual(await query("update public.toefl_material set rev=123 returning rev"), []);
    await assert.rejects(decide(other, "approved"), { code: "42501" });
    assert.deepEqual(await query("select * from public.toefl_progress"), []);
    await assert.rejects(write(other), { code: "42501" });
    await write(student);
    assert.equal(await first("select user_id from public.toefl_progress"), student);
    await login(owner);
    assert.equal(await first("select count(*)::int from public.toefl_progress"), 1);
    await decide(student, "revoked");
    await login(student);
    assert.equal(await status(), "revoked");
    assert.equal(await count(), 0);
    assert.deepEqual(await query("select * from public.toefl_progress"), []);
  } finally {
    await db.close();
  }
});
