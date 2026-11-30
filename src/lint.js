import { parseConventional, parseLog } from "./parse.js";
import {
  checkBody,
  checkConventional,
  checkScope,
  checkSubject,
  checkType,
  checkWip,
} from "./rules.js";

export function lintCommit(commit, options = {}) {
  const parsed = parseConventional(commit.subject);
  const findings = [
    ...checkWip(commit),
    ...checkConventional(commit, parsed),
    ...checkType(commit, parsed),
    ...checkSubject(commit, parsed, options),
    ...checkScope(commit, parsed, options),
    ...checkBody(commit, parsed),
  ];
  return findings;
}

export function lint(logText, options = {}) {
  const commits = parseLog(logText);
  const findings = [];
  let conventional = 0;
  for (const commit of commits) {
    const commitFindings = lintCommit(commit, options);
    if (parseConventional(commit.subject)) conventional += 1;
    findings.push(...commitFindings);
  }
  const counts = { error: 0, warning: 0, note: 0 };
  for (const item of findings) counts[item.severity] = (counts[item.severity] || 0) + 1;
  return {
    commits: commits.length,
    conventional,
    findings,
    counts,
    subjects: commits.map((commit) => commit.subject),
  };
}
