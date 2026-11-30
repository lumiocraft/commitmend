#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";

import { lint } from "../src/lint.js";
import { LOG_FORMAT } from "../src/parse.js";
import { renderReport } from "../src/report.js";

const USAGE = `commit-doctor [file] [options]

Check commit messages against the conventional commit rules.

Usage
  git log --format='%H%x00%s%x00%b%x00%an%x00%aI%x00' | commit-doctor
  commit-doctor --git [-n 50] [--scopes api,cli] [--max-subject 72]

Options
  --git                  read the current repository's log instead of stdin
  -n, --count <n>        with --git, how many commits to read (default 100)
  --scopes <a,b>         allowed scopes; others are reported
  --max-subject <n>      subject length limit (default 72)
  --json                 print findings as JSON
  --fail-on <severity>   exit 1 when a finding at or above this severity exists
  --version              print the version
  --help                 print this text

Rules
  wip, conventional, unknown-type, subject-length, subject-period, past-tense,
  gerund, empty-description, unknown-scope, body-separator, body-width,
  breaking-note

Exit codes
  0 clean or below the --fail-on threshold, 1 findings at or above it,
  2 a message source could not be read
`;

function parseArgs(argv) {
  const options = { file: "", git: false, count: 100, scopes: [], maxSubject: 72, json: false, failOn: "" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => {
      index += 1;
      if (index >= argv.length) throw new Error(`${arg} needs a value`);
      return argv[index];
    };
    if (arg === "--git") options.git = true;
    else if (arg === "-n" || arg === "--count") options.count = Number(next());
    else if (arg === "--scopes") options.scopes = next().split(",").map((scope) => scope.trim()).filter(Boolean);
    else if (arg === "--max-subject") options.maxSubject = Number(next());
    else if (arg === "--json") options.json = true;
    else if (arg === "--fail-on") options.failOn = next();
    else if (arg === "--version") options.version = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg.startsWith("-")) throw new Error(`unknown option ${arg}`);
    else if (!options.file) options.file = arg;
  }
  return options;
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`commit-doctor: ${error.message}\n\n${USAGE}`);
  process.exit(2);
}

if (options.help) {
  process.stdout.write(USAGE);
  process.exit(0);
}
if (options.version) {
  process.stdout.write("0.1.0\n");
  process.exit(0);
}
if (options.failOn && !["error", "warning", "note"].includes(options.failOn)) {
  process.stderr.write("commit-doctor: --fail-on takes error, warning or note\n");
  process.exit(2);
}

let text;
let source;
if (options.git) {
  try {
    text = execFileSync("git", ["log", `-n${Math.max(1, options.count)}`, `--format=${LOG_FORMAT}`], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    source = `git log -n${options.count}`;
  } catch (error) {
    process.stderr.write(`commit-doctor: git log failed: ${error.message.split("\n")[0]}\n`);
    process.exit(2);
  }
} else if (options.file && options.file !== "-") {
  try {
    text = fs.readFileSync(options.file, "utf8");
    source = options.file;
  } catch (error) {
    process.stderr.write(`commit-doctor: cannot read ${options.file}: ${error.message}\n`);
    process.exit(2);
  }
} else {
  text = fs.readFileSync(0, "utf8");
  source = "(stdin)";
}

const result = lint(text, { scopes: options.scopes, maxSubject: options.maxSubject });

if (options.json) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} else {
  process.stdout.write(renderReport(result, source));
}

const rank = { error: 0, warning: 1, note: 2 };
if (options.failOn) {
  const worst = Math.min(rank.error + 3, ...result.findings.map((item) => rank[item.severity]));
  if (worst <= rank[options.failOn]) process.exit(1);
}
