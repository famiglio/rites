---
id: quality-checks
title: Quality checks
summary: Every project runs the same fixers and checks on the computer, in Git hooks and in CI, with scripts that say whether they change files.
prefix: QC
labels: [quality, tooling, formatting]
skills: [configure-lefthook, run-quality-checks]
status: draft
---

# Quality checks

## Decision

Every Famiglio project has one set of checks: lint, formatting, spelling,
types and tests. JavaScript and TypeScript projects use ESLint, Prettier,
CSpell and TypeScript with the shared spellbook configurations, and Lefthook
for the Git hooks. People and agents run the checks on their computer, the
hooks run them on the staged files, and CI runs them on every pull request.
`*:fix` scripts change files; `*:check` scripts only report.

## Why

A problem found on the computer costs a minute; the same problem found in CI
costs a push and a wait, and one found in review costs a person's time.
Shared configurations stop every project from debating spaces, quotes and
rules again. Hooks on the staged files stay fast enough that nobody skips
them; the full checks run in CI, where they cannot be skipped. When the checks
differ between a computer and CI, people stop trusting both, and a check said
to pass that did not run is worse than none.

## Requirements

### Scripts

- **QC-1** (must) Have the scripts `lint:check`, `lint:fix`, `fmt:check`,
  `fmt:fix` and `test`, named as the [naming](./naming.md) standard says. A
  `*:check` script never changes files; a `*:fix` script can.
- **QC-2** (must) Keep `lint:check` running every static check, and
  `lint+fmt:check` running it with `fmt:check`, so one command tells whether
  the project is clean.
- **QC-3** (must) Configure ESLint, Prettier and CSpell from the spellbook
  packages, and put the project's changes after the shared configuration.
- **QC-4** (should) Add project words to the CSpell words file of the
  project, instead of turning CSpell off in a file.
- **QC-5** (must not) Use TypeScript 7 for ESLint until `typescript-eslint`
  supports it. Install it next to TypeScript 6 when the project needs it.

### Running them

- **QC-6** (must) Read what a script does in `package.json` before running
  it, and know which scripts change files.
- **QC-7** (must) After a fixer runs, read the diff before committing: fixers
  can change files that were not edited.
- **QC-8** (must) Before each commit, run the checks and the tests that
  apply, fix every failure, and run the check again.
- **QC-9** (should) Fix a failure at its cause. An ignore comment names the
  rule and says why.
- **QC-10** (must not) Report that a check passed when it did not run. Name
  the checks that did not run, and why.

### Hooks and CI

- **QC-11** (must) Fix and check the staged files in a `pre-commit` hook, and
  check the message with Commitlint in a `commit-msg` hook, with one hook
  manager: Lefthook, or Husky when the project already has it.
- **QC-12** (must not) Check the whole repository, or run the full test
  suite, in a `pre-commit` hook.
- **QC-13** (must) Run the same `*:check` scripts and the tests in CI, after
  a frozen install with the pinned runtime. CI runs no check that is not a
  script.

## Adopt it

- Set up ESLint, Prettier, CSpell and the tsconfig files with the
  `spellbook-*` skills.
- Lefthook has no spellbook package: set it up with the `configure-lefthook`
  skill, which holds the hooks of the example below.
- Add the CI jobs as the [continuous integration](./continuous-integration.md)
  standard says.
- Agents run the checks with the `run-quality-checks` skill.

| Script           | Runs                                           | Changes files |
| ---------------- | ---------------------------------------------- | ------------- |
| `lint:fix`       | ESLint `--fix`                                 | Yes           |
| `lint:check`     | ESLint, CSpell, `tsc`, and the project's lints | No            |
| `fmt:fix`        | Prettier `--write`                             | Yes           |
| `fmt:check`      | Prettier `--check`                             | No            |
| `lint+fmt:fix`   | `lint:fix`, then `fmt:fix`                     | Yes           |
| `lint+fmt:check` | `lint:check`, then `fmt:check`                 | No            |
| `test`           | The tests, once, without watching              | No            |

## Examples

`.config/lefthook.yml`:

```yaml
pre-commit:
  piped: true
  jobs:
    - name: 'lint:fix'
      run: 'pnpm exec eslint --no-warn-ignored --fix {staged_files}'
      stage_fixed: true
    - name: 'fmt:fix'
      run: 'pnpm exec prettier --ignore-unknown --write {staged_files}'
      stage_fixed: true
    - name: 'spelling'
      run: 'git diff --cached --name-only --diff-filter=d | pnpm exec cspell --no-progress --no-must-find-files --file-list stdin'
commit-msg:
  jobs:
    - name: 'lint:commit'
      run: 'pnpm exec commitlint --edit {1} --verbose'
```

Breaks the standard: a `lint` script that also fixes files (QC-1), "all
checks pass" when the tests did not run (QC-10), `pnpm test` in `pre-commit`
(QC-12), and `git commit --no-verify` to get past a hook (GC-5).

## Exceptions

- A project without TypeScript skips `lint:types`, and one without tests says
  so in its README.
- Generated or vendored files can be excluded in the tool's ignore file, with
  a comment that says where they come from.

## Related

- [Naming](./naming.md): the names of the scripts.
- [Continuous integration](./continuous-integration.md): where CI runs the
  checks.
- [Git commits](./git-commits.md): never skipping the hooks (GC-5).
- [Commit messages](./commit-messages.md): the Commitlint check (CM-9).
- [Testing](./testing.md): what the tests check, and with which runner.
- [TypeScript](./typescript.md): the type check of `lint:types`.
