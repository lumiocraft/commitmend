# Changelog

## 0.1.0 - 2026-11-30

First release.

- Read a repository with `--git` or NUL-separated log records on stdin.
- 12 rules: WIP and fixup commits, non-conventional subjects, unknown types and scopes, subject length, trailing period, past tense and gerunds, empty descriptions, body separator and width, missing `BREAKING CHANGE` notes.
- Findings grouped by rule with counts, plus the share of commits that parse as conventional.
- `--scopes`, `--max-subject`, `--json` and `--fail-on error|warning|note`.
