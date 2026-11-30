# commit-doctor

Check a git history against the conventional commit rules, in one command: type, scope, subject length, imperative mood, body separator, WIP commits.

Conventional commits are only worth having if they are actually followed. `commit-doctor` reads the log you already have and tells you how much of it parses, which rules are broken most often, and which commits to fix before the changelog gets generated from them.

Real run against one of this project's own repositories:

```console
$ commit-doctor --git
commit-doctor 0.1.0
source  git log -n100
commits 4 · 0 conventional (0%)

warning conventional (4)
  b795d52d  README: real crawl output from nodejs.org
            not a conventional commit: expected type(scope): description
  ad9ea8db  Add repository metadata
            not a conventional commit: expected type(scope): description
  e555c364  Adopt the origin the seed redirects to; test it
            not a conventional commit: expected type(scope): description
  ... 1 more

Found 4 warnings.
```

Grouped by rule with counts, so a history of two hundred commits reads as a short list of habits to change.

## Install

```console
$ npm install --global commit-doctor
```

or without installing:

```console
$ npx commit-doctor --git
```

Node 18 or newer. No dependencies, nothing to configure.

## Usage

```console
commit-doctor [file] [--git] [-n 100] [--scopes api,cli] [--max-subject 72]
                     [--json] [--fail-on error|warning|note]
```

| Input | What it does |
| --- | --- |
| `--git` | Reads the current repository with `git log`. |
| `-n`, `--count` | How many commits to read with `--git` (default 100). |
| a file, or stdin | Reads NUL-separated records in the format `%H%x00%s%x00%b%x00%an%x00%aI%x00`. |

| Flag | What it does |
| --- | --- |
| `--scopes` | Allowed scopes. A commit with another scope is reported. |
| `--max-subject` | Subject length limit (default 72). |
| `--json` | Print the parsed result: commit count, conventional share, findings, subjects. |
| `--fail-on` | Exit 1 when a finding at or above that severity exists. |

Exit codes: `0` clean or below the threshold, `1` findings at or above `--fail-on`, `2` the messages could not be read.

To check a history without a checkout:

```console
$ git log --format='%H%x00%s%x00%b%x00%an%x00%aI%x00' | commit-doctor
```

## Rules

| Rule | Severity | What it catches |
| --- | --- | --- |
| `wip` | warning | `wip`, `wip:`, `fixup!`, `squash!` and other scratch subjects. |
| `conventional` | warning | A subject that is not `type(scope): description`. |
| `unknown-type` | warning | A type outside `feat fix docs style refactor perf test build ci chore revert`. |
| `subject-length` | warning | A subject longer than `--max-subject`. |
| `subject-period` | note | A subject that ends with a period. |
| `past-tense` | note | `added`, `fixed`, `changed` and friends; the convention is imperative. |
| `gerund` | note | `adding`, `fixing`; the convention is imperative. |
| `empty-description` | error | `feat:` with nothing after the colon. |
| `unknown-scope` | warning | A scope outside `--scopes`, when that list is given. |
| `body-separator` | note | A body that starts on the line after the subject instead of after a blank line. |
| `body-width` | note | A body line longer than 100 characters. |
| `breaking-note` | note | `feat!:` with no `BREAKING CHANGE:` note in the body. |

## In CI

```yaml
- name: Check the last 20 commits
  run: npx commit-doctor --git -n 20 --fail-on error
```

`--fail-on error` blocks the two things that break a changelog (an empty description) without turning a legacy history red on day one. Raise it to `warning` once the history is clean.

## Limits

- The imperative check is a word list, not grammar. It catches `added` and `adding` and misses clever phrasing.
- Types and scopes are checked against the defaults plus `--scopes`; there is no config file to keep the tool honest about being small.
- It reads the log, it never rewrites it. Fixing a history is `git rebase`'s job.
- Merge commits are linted like any other subject, so a repository that merges with default messages will show a `conventional` warning per merge.

## Tests

```console
$ npm test
```

21 tests on the Node built-in test runner: log parsing including multi-line bodies, conventional parsing, every rule with a positive and negative case, scope and length options, and the CLI against real temporary git repositories.

## License

MIT. See [LICENSE](LICENSE).
