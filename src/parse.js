// Reads commit messages from `git log --format=...%x00` output: one record per
// commit, fields separated by NUL, so a message can contain any newline.

export const LOG_FORMAT = "%H%x00%s%x00%b%x00%an%x00%aI%x00";

export function parseLog(text) {
  const parts = String(text).split("\0");
  const commits = [];
  // Five fields per commit. Git writes the separator after the last field, so
  // the next record starts one part later, with the newline it adds in front.
  for (let index = 0; index + 4 < parts.length; index += 5) {
    const hash = parts[index].replace(/^\n+/, "").trim();
    if (!hash) continue;
    commits.push({
      hash,
      subject: parts[index + 1].trim(),
      body: parts[index + 2].replace(/\s+$/, ""),
      author: parts[index + 3].trim(),
      date: parts[index + 4].trim(),
    });
  }
  return commits;
}

const CONVENTIONAL = /^(?<type>[a-z]+)(?:\((?<scope>[^)]+)\))?(?<breaking>!)?:(?:\s+(?<description>.*)|$)/;

export function parseConventional(subject) {
  const match = CONVENTIONAL.exec(subject);
  if (!match || !match.groups) return null;
  return {
    type: match.groups.type,
    scope: match.groups.scope || "",
    breaking: Boolean(match.groups.breaking),
    description: match.groups.description || "",
  };
}
