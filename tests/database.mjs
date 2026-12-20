import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
const db = join(mkdtempSync(join(tmpdir(), "study-check-")), "session.sqlite");
const origin = "http://127.0.0.1:6031";
async function withServer(fn) {
  const proc = spawn(process.execPath, ["server.mjs"], {
    windowsHide: true,
    env: { ...process.env, PORT: "6031", STUDY_DB: db },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const start = await Promise.race([once(proc.stdout, "data"), once(proc, "exit")]);
    assert.match(String(start[0]), /6031/);
    await fn();
  } finally {
    if (proc.exitCode === null) {
      const closed = once(proc, "exit");
      proc.kill();
      await closed;
    }
  }
}
const data = async () => await (await fetch(origin + "/api/data")).json();
const post = (rev, patch) =>
  fetch(origin + "/api/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rev, patch }),
  });
test("SQLite retains progress across server process restart", async () => {
  await withServer(async () => {
    const state = await data();
    assert.equal(state.questions.length, 570);
    assert.equal(state.questions.filter((q) => q.verified && q.note && q.translation).length, 40);
    const run = {
      id: "r",
      ids: ["AL1"],
      index: 0,
      spent: {},
      answers: { AL1: "B" },
      flags: [],
      played: [],
      deadline: 0,
    };
    assert.equal(
      (await post(0, { marks: ["AL1"], paused: [run], personalNotes: { AL1: "Remember" } })).status,
      200,
    );
    assert.equal((await post(1, { personalNotes: { AL1: 1 } })).status, 400);
    assert.equal((await post(1, { paused: [null] })).status, 400);
    assert.equal((await post(0, { marks: [] })).status, 409);
    assert.equal((await post(1, { run: { ids: ["missing"], index: 0 } })).status, 400);
  });
  await withServer(async () => {
    const state = await data();
    assert.equal(state.rev, 1);
    assert.deepEqual(state.marks, ["AL1"]);
    assert.equal(state.paused[0].answers.AL1, "B");
    assert.equal(state.personalNotes.AL1, "Remember");
    for (const i of state.files.keys()) {
      const res = await fetch(origin + "/source/" + i);
      assert.equal(res.headers.get("content-type"), "application/pdf");
      await res.body.cancel();
    }
  });
});
