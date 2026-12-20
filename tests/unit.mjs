import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  secs,
  sets,
  ready,
  eligible,
  diagnosticQuestions,
  completePractice,
  pack,
  stats,
  mistakes,
  grouped,
  segments,
  nextSection,
  sessionBoard,
  timeLeft,
  dailyCounts,
  dateKey,
  unfinished,
} from "../src/model.ts";
const { questions: qs, passages, files } = JSON.parse(readFileSync("data/seed.json", "utf8"));
import { supplement } from "../tools/supplement.mjs";
test("Practice scripts, grouped audio and the placement assessment", () => {
  const enriched = qs.map(supplement);
  const diagnostic = diagnosticQuestions(enriched, passages);
  assert.equal(diagnostic.length, 9);
  assert.ok(diagnostic.every((q) => q.reasons.length === 4 && q.reasons.every(Boolean)));
  assert.equal(enriched.filter((q) => q.sec === "L" && ready(q)).length, 250);
  assert.equal(enriched.filter((q) => q.adapted).length, 200);
  const sample = qs.find((q) => q.id === "BL1");
  assert.equal(supplement({ ...sample, script: "My recording" }).script, "My recording");
  assert.equal(supplement({ ...sample, audio: "private" }).script, "");
  for (const i of sets.keys()) {
    const packQs = pack(enriched, i);
    for (const q of packQs) {
      assert.equal(q.reasons?.length, 4, q.id);
      assert.ok(
        q.reasons.every((r) => r.trim().length > 0),
        q.id,
      );
      if (q.evidence) assert.ok(passages[q.group].includes(q.evidence), q.id);
    }
    assert.equal(completePractice(packQs, passages), i !== 0);
    assert.equal(eligible(packQs, passages), false);
    for (const q of packQs.filter((q) => q.adapted)) {
      assert.ok(q.script.includes("Narrator: ") && !q.script.includes("undefined"), q.id);
      if (q.n > 30)
        assert.equal(packQs.filter((x) => x.context === q.context && x.group === q.group).length, 4, q.id);
    }
  }
});
const map = new Map(qs.map((q) => [q.id, q]));
test("8 sources, 570 unique IDs and 840 references", () => {
  assert.equal(files.length, 8);
  assert.equal(qs.length, 570);
  assert.equal(map.size, 570);
  assert.equal(qs.flatMap((q) => q.sources).length, 840);
  for (const q of qs) {
    assert.ok(q.options.length === 4 && q.options.every((o) => o.trim()), q.id);
    assert.match(q.key, /^[ABCD]$/);
    for (const [i, p] of q.sources) assert.ok(p > 0 && p <= [13, 31, 23, 25, 24, 24, 12, 6][i], q.id);
    if (q.sec === "S") assert.ok(q.n > 15 ? segments(q).length === 9 : q.stem.includes("____"), q.id);
  }
});
test("all five packages preserve 50/40/50 and lock incomplete exams", () => {
  for (const i of sets.keys()) {
    const a = pack(qs, i);
    assert.equal(a.length, 140);
    for (const [j, s] of secs.entries())
      assert.deepEqual(
        a.filter((q) => q.sec === s).map((q) => q.n),
        Array.from({ length: [50, 40, 50][j] }, (_, k) => k + 1),
      );
    assert.equal(eligible(a, passages), false);
    assert.equal(nextSection({ ids: a.map((q) => q.id), index: 49 }, map), 50);
    assert.equal(nextSection({ ids: a.map((q) => q.id), index: 89 }, map), 90);
  }
});
test("Resume uses the visible question number even when earlier questions were skipped", () => {
  const questions = pack(qs, 1);
  const map = new Map(questions.map((q) => [q.id, q]));
  const ids = questions.map((q) => q.id);
  const run = { ids, index: 54, answers: { [ids[0]]: "A", [ids[51]]: "B" } };
  const exam = sessionBoard({ ...run, exam: true }, map);
  assert.deepEqual([exam.position, exam.board.length, exam.answered], [5, 40, 1]);
  assert.equal(exam.board[exam.position - 1].q.id, ids[54]);
  const practice = sessionBoard({ ...run, exam: false }, map);
  assert.deepEqual([practice.position, practice.board.length, practice.answered], [55, 140, 2]);
});
test("Daily answers survive session switches and finishing on another date", () => {
  const a = new Date(2026, 5, 4, 23, 52),
    b = new Date(2026, 5, 5, 0, 3);
  const run = {
    id: "A",
    ids: ["x", "y", "z"],
    started: +a,
    answers: { x: "B", y: "C" },
    answeredAt: { x: +a, y: +b },
  };
  const state = { run, paused: [{ id: "B", ids: ["j"], started: +b, answers: { j: "A" } }], history: [] };
  assert.deepEqual(
    unfinished(state).map((x) => x.id),
    ["A", "B"],
  );
  const totals = dailyCounts(state);
  assert.equal(totals.get(dateKey(a)), 1);
  assert.equal(totals.get(dateKey(b)), 2);
  const result = {
    end: +b,
    items: [{ answer: "B", answeredAt: +a }, { answer: "C", answeredAt: +b }, { answer: "" }],
  };
  assert.deepEqual(dailyCounts({ ...state, run: null, history: [result] }), totals);
});
test("Structure translations preserve instructor overrides", () => {
  const q = qs.find((q) => q.id === "ThreeS1");
  assert.equal(qs.map(supplement).filter((q) => q.sec === "S" && q.translation).length, 120);
  assert.equal(supplement({ ...q, translation: "Guru" }).translation, "Guru");
  assert.equal(supplement({ ...q, stem: "Changed" }).translation, undefined);
});
test("Two Reading matches key columns on page 24", () =>
  assert.deepEqual(
    pack(qs, 3)
      .slice(-50)
      .map((q) => q.key)
      .join("")
      .match(/.{10}/g),
    ["DBBCADCABA", "BDCCABDBCB", "BDACDBDACB", "DDBCABDBAC", "DCBDBAACBD"],
  ));
test("Original PDF data before enrichment: 50 scripts, 200 missing recordings and 20 passages", () => {
  const a = qs.filter((q) => q.sec === "L" && ready(q));
  assert.equal(a.length, 50);
  for (const q of a) assert.ok(q.script.includes("Narrator:"), q.id);
  assert.equal(qs.filter((q) => !ready(q)).length, 200);
  assert.equal(Object.keys(passages).length, 20);
  const random = grouped(
    qs.filter((q) => q.sec === "R"),
    200,
  );
  assert.equal(random.length, 200);
  for (const [j, q] of random.entries()) {
    assert.ok(passages[q.group]?.length > 300);
    if (j && random[j - 1].group === q.group) assert.equal(random[j - 1].n, q.n - 1);
  }
});
test("raw results distinguish skipped items and review cadence", () => {
  const items = ["A", "D", ""].map((answer, i) => ({ id: i, answer, key: "A", seconds: 12 }));
  assert.deepEqual(stats(items), { total: 3, blank: 1, correct: 1, wrong: 1, acc: 33, seconds: 36 });
  const errors = mistakes([
    { items, end: 10 },
    { items: [{ ...items[1], answer: "A" }], end: 20 },
  ]);
  assert.equal(errors.get(1).level, 1);
  assert.equal(errors.get(2).due, 86400010);
  assert.equal(timeLeft(Date.now() - 1), 0);
});
