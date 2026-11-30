export function renderReport(result, source) {
  const lines = [];
  lines.push("commit-doctor 0.1.0");
  lines.push(`source  ${source}`);
  const percent = result.commits ? Math.round((result.conventional / result.commits) * 100) : 0;
  lines.push(`commits ${result.commits} · ${result.conventional} conventional (${percent}%)`);
  lines.push("");
  if (!result.findings.length) {
    lines.push("no findings.");
    return `${lines.join("\n")}\n`;
  }
  const byRule = new Map();
  for (const item of result.findings) {
    if (!byRule.has(item.rule)) byRule.set(item.rule, []);
    byRule.get(item.rule).push(item);
  }
  const ordered = [...byRule.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  for (const [rule, items] of ordered) {
    const severity = items[0].severity;
    lines.push(`${severity.padEnd(7)} ${rule} (${items.length})`);
    for (const item of items.slice(0, 3)) {
      lines.push(`  ${item.commit}  ${item.subject.slice(0, 60)}`);
      lines.push(`            ${item.message}`);
    }
    if (items.length > 3) lines.push(`  ... ${items.length - 3} more`);
    lines.push("");
  }
  const parts = [];
  for (const severity of ["error", "warning", "note"]) {
    if (result.counts[severity]) parts.push(`${result.counts[severity]} ${severity}${result.counts[severity] === 1 ? "" : "s"}`);
  }
  lines.push(`Found ${parts.join(", ")}.`);
  return `${lines.join("\n")}\n`;
}
