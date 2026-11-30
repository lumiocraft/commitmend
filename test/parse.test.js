import assert from "node:assert/strict";
import { test } from "node:test";

import { LOG_FORMAT, parseConventional, parseLog } from "../src/parse.js";

const DATE = "2026-11-30T10:00:00+02:00";
const record = (hash, subject, body) => [hash, subject, body, "Ada", DATE, ""].join("\0");

test("the log format matches what the parser reads", () => {
  assert.equal(LOG_FORMAT.split("%x00").length - 1, 5);
});

test("parses records, keeping a multi-line body", () => {
  const commits = parseLog(record("a".repeat(40), "feat(api): add thing", "\nline one\nline two"));
  assert.equal(commits.length, 1);
  assert.equal(commits[0].subject, "feat(api): add thing");
  assert.match(commits[0].body, /line one\nline two/);
  assert.equal(commits[0].author, "Ada");
});

test("parses several commits and ignores the leading newline git adds", () => {
  const text = `\n${record("b".repeat(40), "fix: one", "")}\n${record("c".repeat(40), "fix: two", "")}`;
  const commits = parseLog(text);
  assert.equal(commits.length, 2);
  assert.equal(commits[0].hash, "b".repeat(40));
  assert.equal(commits[1].subject, "fix: two");
});

test("conventional subjects are split into type, scope and description", () => {
  assert.deepEqual(parseConventional("feat(api): add a route"), {
    type: "feat",
    scope: "api",
    breaking: false,
    description: "add a route",
  });
  assert.equal(parseConventional("fix!: drop node 16").breaking, true);
  assert.equal(parseConventional("no type here"), null);
  assert.equal(parseConventional("feat:no space"), null);
});
