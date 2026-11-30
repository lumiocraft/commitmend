import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const binary = path.join(here, "..", "bin", "commit-doctor.js");

async function run(args, options = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [binary, ...args], options);
    return { status: 0, stdout, stderr };
  } catch (error) {
    return { status: error.code ?? 1, stdout: error.stdout || "", stderr: error.stderr || "" };
  }
}

function makeRepo(messages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "commits-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "file.txt"), "one\n");
  execFileSync("git", ["add", "."], { cwd: dir });
  for (const message of messages) {
    fs.appendFileSync(path.join(dir, "file.txt"), `${message}\n`);
    execFileSync("git", ["commit", "-qam", message], { cwd: dir });
  }
  return dir;
}

test("--git reads the current repository", async () => {
  const dir = makeRepo(["feat: add a file", "Update the readme"]);
  const result = await run(["--git"], { cwd: dir });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /commits 2/);
  assert.match(result.stdout, /conventional/);
  assert.match(result.stdout, /Update the readme/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("--fail-on warning exits 1 when a non-conventional subject exists", async () => {
  const dir = makeRepo(["Update the readme"]);
  const result = await run(["--git", "--fail-on", "warning"], { cwd: dir });
  assert.equal(result.status, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a clean history exits 0 with --fail-on warning", async () => {
  const dir = makeRepo(["feat: add a file", "fix: correct the path"]);
  const result = await run(["--git", "--fail-on", "warning"], { cwd: dir });
  assert.equal(result.status, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("--json prints the parsed result", async () => {
  const dir = makeRepo(["feat: add a file"]);
  const result = await run(["--git", "--json"], { cwd: dir });
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.commits, 1);
  assert.deepEqual(parsed.subjects, ["feat: add a file"]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a missing file exits 2", async () => {
  const result = await run(["/tmp/definitely-not-here.log"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /cannot read/);
});

test("--version prints the version", async () => {
  const result = await run(["--version"]);
  assert.equal(result.stdout.trim(), "0.1.0");
});

test("an unknown option exits 2", async () => {
  const result = await run(["--nope"]);
  assert.equal(result.status, 2);
});
