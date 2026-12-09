const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../assets/course.js");

const course = {
  units: [
    {
      id: "scratch", label: "Unit 1 · Before AWS", page: "lessons/00-from-scratch.html",
      steps: [{ id: "two-machines", title: "Two machines" }, { id: "the-name", title: "The name" }]
    },
    {
      id: "vpc", label: "Unit 2 · Foundations", page: "lessons/01-foundations.html",
      steps: [{ id: "regions", title: "Regions" }, { id: "cidr", title: "CIDR" }]
    }
  ]
};

test("flatten returns every step in reading order", () => {
  const flat = C.flatten(course);
  assert.equal(flat.length, 4);
  assert.deepEqual(flat.map((s) => s.key), ["scratch#two-machines", "scratch#the-name", "vpc#regions", "vpc#cidr"]);
});

test("flatten carries position inside the unit", () => {
  const flat = C.flatten(course);
  assert.equal(flat[2].unitIndex, 1);
  assert.equal(flat[2].stepIndex, 0);
  assert.equal(flat[2].stepCount, 2);
  assert.equal(flat[2].unitLabel, "Unit 2 · Foundations");
});

test("keys round-trip", () => {
  assert.equal(C.key("vpc", "cidr"), "vpc#cidr");
  assert.deepEqual(C.parseKey("vpc#cidr"), { unit: "vpc", step: "cidr" });
  assert.deepEqual(C.parseKey("odd"), { unit: "odd", step: "" });
});

test("a missing key is not found", () => {
  assert.equal(C.locate(C.flatten(course), "nope#x"), -1);
});

test("next crosses a unit boundary", () => {
  const flat = C.flatten(course);
  assert.equal(C.nextOf(flat, "scratch#the-name").key, "vpc#regions");
});

test("next past the end is null", () => {
  assert.equal(C.nextOf(C.flatten(course), "vpc#cidr"), null);
});

test("previous at the start is null", () => {
  assert.equal(C.prevOf(C.flatten(course), "scratch#two-machines"), null);
});

test("progress ignores keys that are no longer in the course", () => {
  const flat = C.flatten(course);
  const p = C.progress(flat, ["scratch#two-machines", "ghost#gone"]);
  assert.equal(p.done, 1);
  assert.equal(p.total, 4);
  assert.equal(p.pct, 25);
});

test("progress reports per unit", () => {
  const p = C.progress(C.flatten(course), ["vpc#regions", "vpc#cidr"]);
  assert.deepEqual(p.byUnit.vpc, { done: 2, total: 2 });
  assert.deepEqual(p.byUnit.scratch, { done: 0, total: 2 });
});

test("progress of an empty course does not divide by zero", () => {
  assert.equal(C.progress([], []).pct, 0);
});

test("firstUndone resumes where the reader stopped", () => {
  const flat = C.flatten(course);
  assert.equal(C.firstUndone(flat, []).key, "scratch#two-machines");
  assert.equal(C.firstUndone(flat, ["scratch#two-machines"]).key, "scratch#the-name");
});

test("firstUndone is null when everything is done", () => {
  const flat = C.flatten(course);
  assert.equal(C.firstUndone(flat, flat.map((s) => s.key)), null);
});

test("unitForPage finds the unit that owns a page", () => {
  const found = C.unitForPage(course, "lessons/01-foundations.html");
  assert.equal(found.index, 1);
  assert.equal(found.unit.id, "vpc");
  assert.equal(C.unitForPage(course, "index.html"), null);
});

test("stepAt only matches when both page and anchor agree", () => {
  const flat = C.flatten(course);
  assert.equal(C.stepAt(flat, "lessons/01-foundations.html", "cidr").key, "vpc#cidr");
  assert.equal(C.stepAt(flat, "lessons/01-foundations.html", "the-name"), null);
});

test("markDone is idempotent and remembers the last step", () => {
  let state = { done: [], last: "" };
  state = C.markDone(state, "a#b");
  state = C.markDone(state, "a#b");
  assert.deepEqual(state.done, ["a#b"]);
  assert.equal(state.last, "a#b");
});

test("readStore survives a broken payload", () => {
  const fake = { getItem: () => "{not json", setItem: () => {} };
  assert.deepEqual(C.readStore(fake), { done: [], last: "" });
});

test("readStore and writeStore round-trip through a store", () => {
  const bag = {};
  const fake = { getItem: (k) => bag[k] ?? null, setItem: (k, v) => { bag[k] = v; } };
  C.writeStore(fake, { done: ["x#y"], last: "x#y" });
  assert.deepEqual(C.readStore(fake), { done: ["x#y"], last: "x#y" });
});
