import assert from "node:assert/strict";
import { test } from "node:test";

import { lint, lintCommit } from "../src/lint.js";

const commit = (subject, body = "") => ({ hash: "a".repeat(40), subject, body, author: "Ada", date: "2026-11-30" });
const rulesOf = (subject, body) => lintCommit(commit(subject, body)).map((item) => item.rule);

test("a good conventional commit has no findings", () => {
  assert.deepEqual(rulesOf("feat(api): add the search route"), []);
  assert.deepEqual(rulesOf("fix: stop the retry loop"), []);
  assert.deepEqual(rulesOf("chore(deps): bump node to 20"), []);
});

test("a non-conventional subject is reported once", () => {
  const rules = rulesOf("Update the readme");
  assert.ok(rules.includes("conventional"));
  assert.ok(!rules.includes("unknown-type"));
});

test("an unknown type is reported", () => {
  assert.ok(rulesOf("feature: add a thing").includes("unknown-type"));
});

test("subject length is checked against the limit", () => {
  const long = `feat: ${"x".repeat(80)}`;
  assert.ok(rulesOf(long).includes("subject-length"));
  const findings = lintCommit(commit(long), { maxSubject: 200 });
  assert.ok(!findings.some((item) => item.rule === "subject-length"));
});

test("a trailing period and past tense are notes", () => {
  assert.ok(rulesOf("fix: stop the loop.").includes("subject-period"));
  assert.ok(rulesOf("fix: fixed the loop").includes("past-tense"));
  assert.ok(rulesOf("fix: fixing the loop").includes("gerund"));
  assert.ok(!rulesOf("fix: fix the loop").includes("past-tense"));
});

test("wip and fixup commits are reported", () => {
  assert.ok(rulesOf("wip").includes("wip"));
  assert.ok(rulesOf("fixup! feat: add a route").includes("wip"));
});

test("scopes can be restricted", () => {
  const findings = lintCommit(commit("feat(web): add a page"), { scopes: ["api", "cli"] });
  assert.ok(findings.some((item) => item.rule === "unknown-scope"));
  const allowed = lintCommit(commit("feat(api): add a route"), { scopes: ["api", "cli"] });
  assert.ok(!allowed.some((item) => item.rule === "unknown-scope"));
});

test("a body that does not start with a blank line is a note", () => {
  const findings = lintCommit(commit("feat: add a thing", "body starts right away"));
  assert.ok(findings.some((item) => item.rule === "body-separator"));
  const separated = lintCommit(commit("feat: add a thing", "\nbody starts after a blank line"));
  assert.ok(!separated.some((item) => item.rule === "body-separator"));
});

test("a breaking marker without a BREAKING CHANGE note is reported", () => {
  assert.ok(rulesOf("feat!: drop node 16").includes("breaking-note"));
  const withNote = lintCommit(commit("feat!: drop node 16", "\nBREAKING CHANGE: node 16 is gone"));
  assert.ok(!withNote.some((item) => item.rule === "breaking-note"));
});

test("lint counts commits and the conventional share", () => {
  const text = [
    `\n${["a".repeat(40), "feat: one", "", "Ada", "2026-11-30", ""].join("\0")}`,
    `${["b".repeat(40), "Update readme", "", "Ada", "2026-11-30", ""].join("\0")}`,
  ].join("");
  const result = lint(text);
  assert.equal(result.commits, 2);
  assert.equal(result.conventional, 1);
  assert.equal(result.counts.warning, 1);
});

test("a type with nothing after the colon is an empty-description error, not just non-conventional", () => {
  assert.ok(rulesOf("feat:").includes("empty-description"));
  assert.ok(!rulesOf("feat:").includes("conventional"));
  assert.ok(rulesOf("fix(api)!:").includes("empty-description"));
  assert.ok(rulesOf("wip").includes("conventional"));
});
