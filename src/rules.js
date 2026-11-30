// Every rule is a small function over one parsed commit, so a failing case is
// easy to point at and a new rule is easy to add.

export const TYPES = ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"];

const WIP = /^(wip|wip:|fixup!|squash!|tmp|temp|asdf|\.)/i;
const FIRST_WORD_ING = /^(\w+ing)\b/i;
const PAST_TENSE = /^(added|fixed|changed|updated|removed|deleted|refactored|improved|created|renamed|moved|implemented|adjusted|corrected)\b/i;

function finding(rule, severity, message, commit) {
  return { rule, severity, commit: commit.hash.slice(0, 8), subject: commit.subject, message };
}

export function checkConventional(commit, parsed) {
  if (!parsed) {
    return [finding("conventional", "warning", "not a conventional commit: expected type(scope): description", commit)];
  }
  return [];
}

export function checkType(commit, parsed) {
  if (!parsed) return [];
  if (!TYPES.includes(parsed.type)) {
    return [finding("unknown-type", "warning", `type "${parsed.type}" is not one of ${TYPES.join(", ")}`, commit)];
  }
  return [];
}

export function checkSubject(commit, parsed, options = {}) {
  const findings = [];
  const max = options.maxSubject ?? 72;
  if (commit.subject.length > max) {
    findings.push(finding("subject-length", "warning", `subject is ${commit.subject.length} characters, the limit is ${max}`, commit));
  }
  const description = parsed ? parsed.description : commit.subject;
  if (description && /[.]$/.test(description)) {
    findings.push(finding("subject-period", "note", "subject ends with a period", commit));
  }
  if (description && PAST_TENSE.test(description)) {
    findings.push(finding("past-tense", "note", `"${description.split(/\s+/)[0]}" reads as past tense; the convention is imperative`, commit));
  }
  if (description && FIRST_WORD_ING.test(description)) {
    findings.push(finding("gerund", "note", `"${description.split(/\s+/)[0]}" reads as a gerund; the convention is imperative`, commit));
  }
  if (parsed && !parsed.description.trim()) {
    findings.push(finding("empty-description", "error", "the description after the colon is empty", commit));
  }
  return findings;
}

export function checkScope(commit, parsed, options = {}) {
  if (!parsed || !parsed.scope) return [];
  const allowed = options.scopes;
  if (allowed && allowed.length && !allowed.includes(parsed.scope)) {
    return [finding("unknown-scope", "warning", `scope "${parsed.scope}" is not in the allowed list: ${allowed.join(", ")}`, commit)];
  }
  return [];
}

export function checkWip(commit) {
  if (WIP.test(commit.subject)) {
    return [finding("wip", "warning", "work-in-progress or fixup commit; squash it before merging", commit)];
  }
  return [];
}

export function checkBody(commit, parsed) {
  const findings = [];
  if (commit.body) {
    const lines = commit.body.split("\n");
    if (lines[0].trim() !== "") {
      findings.push(finding("body-separator", "note", "the body should start with a blank line after the subject", commit));
    }
    if (lines.some((line) => line.length > 100)) {
      findings.push(finding("body-width", "note", "a body line is longer than 100 characters", commit));
    }
  }
  if (parsed && parsed.breaking && !/BREAKING CHANGE/.test(commit.body)) {
    findings.push(finding("breaking-note", "note", "a breaking change is marked with ! but the body has no BREAKING CHANGE note", commit));
  }
  return findings;
}
