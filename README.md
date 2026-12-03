# commitmend

Check a git history against the conventional commit rules, in one command: type, scope, subject length, imperative mood, body separator, WIP commits.

Conventional commits are only worth having if they are actually followed. `commitmend` reads the log you already have and tells you how much of it parses, which rules are broken most often, and which commits to fix before the changelog gets generated from them.

Real run against one of this project's own repositories:

```
$ git log -n 40 --format='%H%x00%s%x00%b%x00%an%x00%aI%x00' | commitmend
commitmend 0.1.0
source  (stdin)
commits 40 · 40 conventional (100%)

note    body-separator (30)
  d70752c4  chore(deps): update actions/checkout action to v4 (#950)
            the body should start with a blank line after the subject
  017dcb68  chore(master): release 9.5.0 (#867)
            the body should start with a blank line after the subject
  6c75ed0b  fix(deps): update dependency conventional-changelog-conventi
            the body should start with a blank line after the subject
  ... 27 more

warning subject-length (10)
  6c75ed0b  fix(deps): update dependency conventional-changelog-conventi
            subject is 88 characters, the limit is 72
  095e1ebc  test: updates .gitignore test to check against a default pac
            subject is 108 characters, the limit is 72
  2785023c  fix: Ensures provided `packageFiles` arguments are merged wi
            subject is 134 characters, the limit is 72
  ... 7 more

note    past-tense (2)
  843c5725  docs: Updated generate artifacts code snippet (#645)
            "Updated" reads as past tense; the convention is imperative
  fcc33cfa  docs(README): Changed incorrect reference to bumpFiles (repl
            "Changed" reads as past tense; the convention is imperative

note    body-width (1)
  2785023c  fix: Ensures provided `packageFiles` arguments are merged wi
            a body line is longer than 100 characters

Found 10 warnings, 33 notes.
```

Grouped by rule with counts, so a history of two hundred commits reads as a short list of habits to change.

**1. The problem: a history with habits nobody agreed on** (a throwaway demo repo)

![git log --oneline of ten mixed commits](docs/1-input.png)

**2. Run it**

![commitmend grouping the findings by rule](docs/2-run.png)

**3. Use the result in CI** (`--fail-on error` exits 1 on the empty `feat:`, `--json` for scripts)

![commitmend --fail-on error with exit code 1, and --json](docs/3-result.png)

The screenshots are rendered from real runs. A run on a real project's history:

![commitmend checking 40 real commits from conventional-changelog/standard-version](docs/terminal.png)

The screenshot is a real run over the last 40 commits of `conventional-changelog/standard-version`: every one is conventional, and it still finds body separators, over-long subjects and past-tense subjects.

## Start here

1. Install it:

   ```sh
   npm install --global github:lumiocraft/commitmend
   ```

2. Run it inside a repository:

   ```sh
   commitmend
   ```

3. It reads the history you already have and reports how much of it follows the rules and which commits break them. No config, nothing to set up first.

## Install

```console
$ npm install --global github:lumiocraft/commitmend
```

or without installing:

```console
$ npx github:lumiocraft/commitmend --git
```

Node 18 or newer. No dependencies, nothing to configure.

## Usage

```console
commitmend [file] [--git] [-n 100] [--scopes api,cli] [--max-subject 72]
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
$ git log --format='%H%x00%s%x00%b%x00%an%x00%aI%x00' | commitmend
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
  run: npx github:lumiocraft/commitmend --git -n 20 --fail-on error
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

---

Made by Lumiocraft - https://github.com/lumiocraft
