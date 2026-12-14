---
id: naming
title: Naming
summary: Files, folders, scripts and workflows are named in one predictable way, so the names work on every system and anyone can guess them.
prefix: NM
labels: [naming, code]
skills: []
status: draft
---

# Naming

## Decision

Files and folders are named in lowercase kebab-case, except the standard
uppercase names and the names that tools or frameworks require.
`package.json` scripts follow `action[:target][:modifier]`, so
`pnpm lint:check` only reads and `pnpm lint:fix` writes. GitHub Actions
workflows are named after what they do, starting with a verb.

## Why

Mixed case breaks on systems that ignore it: macOS and Windows see `Foo.ts`
and `foo.ts` as one file, Linux and CI as two. Spaces and accents break
scripts and URLs. One pattern for scripts lets anyone guess the command
without reading `package.json`, and tells them whether it changes files. A
workflow named `ci.yml` says nothing; `lint-standards.yml` says what fails
when it is red.

## Requirements

### Files and folders

- **NM-1** (must) Name new files and folders in lowercase ASCII kebab-case,
  such as `parse-config.ts`: no spaces, uppercase letters, underscores or
  accented letters.
- **NM-2** (must) Use lowercase extensions, and `.yml` rather than `.yaml`
  unless a tool requires `.yaml`.
- **NM-3** (must) Keep the standard uppercase names, such as `README.md`,
  `LICENSE`, `CHANGELOG.md`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, `SECURITY.md`, `Dockerfile` and `Makefile`.
- **NM-4** (must) Keep the names that tools and frameworks require, such as
  `SKILL.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `app/[id]/page.tsx` or
  PascalCase components, and list the project's exceptions in its
  documentation.
- **NM-5** (should) Add a role with a dot: `parse-config.test.ts`,
  `rede.schema.json`.
- **NM-6** (must) Rename with `git mv`, only the files in the task, and
  update every import and link. Change the case of a name in two steps.

### Scripts

- **NM-7** (must) Name `package.json` scripts `action[:target][:modifier]`,
  in lowercase, with `:` between parts and `-` inside a part: `lint:fix`,
  `build:registry:check`.
- **NM-8** (must) End with the modifier: `check` only reads and fails on
  errors, `fix` changes files, `watch` keeps running.
- **NM-9** (must) Group the static checks under `lint:`, with full words,
  such as `lint:spelling` and `lint:types`, and keep `lint:check` running all
  of them. Formatting is separate, under `fmt:check` and `fmt:fix`.
- **NM-10** (must) Join two actions that run together with `+`, in the order
  they run: `lint+fmt:check` runs `lint:check`, then `fmt:check`.
- **NM-11** (must) Keep the usual names `build`, `dev`, `start` and `test`,
  and lifecycle scripts such as `prepare`. Never name a script like a command
  of the package manager, such as `install`, `publish` or `version`.
- **NM-12** (should) Start a helper script that people do not run with a dot,
  such as `.eslint`, so it sorts first and reads as internal.
- **NM-13** (should) Keep the `scripts` object sorted alphabetically.
- **NM-14** (must) Name the files in `scripts/` in lowercase kebab-case, such
  as `scripts/apply-repository-settings.ts`.
- **NM-15** (must not) Change what a script does only to rename it. Update the
  workflows, hooks and documentation that call it.
- **NM-20** (must) Name a target after what the script checks or builds,
  never after the tool: `lint:spelling`, not `lint:cspell`. When one tool
  checks many kinds of files, run it from a helper script or a CI step
  instead of naming a script after it.

### Workflows

- **NM-16** (must) Name a workflow file after what it does, starting with a
  verb, in kebab-case with `.yml`: `lint-standards.yml`, `publish-npm.yml`.
- **NM-17** (must not) Use a generic workflow name, such as `ci.yml`,
  `main.yml`, `workflow.yml`, `pipeline.yml` or `actions.yml`.
- **NM-18** (should) Write the `name:` of a workflow in title case, for
  people: `Lint Standards`.
- **NM-19** (must) Keep the job names when renaming a workflow: the branch
  ruleset requires the checks by job name (BP-4).

## Adopt it

- New files follow the standard from now on. Rename existing ones only in a
  change made for that, with `git mv`.
- List the project's exceptions, such as PascalCase components, in its
  documentation.
- No skill applies this standard alone: every skill that creates a file, a
  script or a workflow follows it.

| Script           | What it does                                  |
| ---------------- | --------------------------------------------- |
| `build`          | Builds the project                            |
| `fmt:check`      | Checks the formatting, without changing files |
| `fmt:fix`        | Formats the files                             |
| `lint:check`     | Runs every static check, without changes      |
| `lint:fix`       | Fixes what the static checks can fix          |
| `lint:spelling`  | Checks the spelling                           |
| `lint:types`     | Runs the type check                           |
| `lint+fmt:check` | Runs `lint:check`, then `fmt:check`           |
| `lint+fmt:fix`   | Runs `lint:fix`, then `fmt:fix`               |
| `test`           | Runs the tests once                           |

## Examples

Find names that break NM-1 and NM-17:

```sh
git ls-files | grep -E '[A-Z_ ]' \
  | grep -vE '(^|/)(README|LICENSE|CHANGELOG|AGENTS|CLAUDE|CONTRIBUTING|CODE_OF_CONDUCT|SECURITY|SKILL)(\.md)?$|(^|/)(Dockerfile|Makefile)$|^\.github/(ISSUE_TEMPLATE|PULL_REQUEST_TEMPLATE)' \
  || echo "No unexpected names."
ls .github/workflows | grep -E '[A-Z_ ]|\.yaml$|^(ci|main|workflow|pipeline|actions)\.yml$' \
  || echo "The workflow names are fine."
```

A change of case in two steps (NM-6):

```sh
git mv Foo.ts foo.tmp.ts
git mv foo.tmp.ts foo.ts
```

Breaks the standard: `My Notes.MD` (NM-1, NM-2), a `typecheck` script
(NM-9), a `lint:eslint` script (NM-20), a `format` script that writes files
(NM-8, NM-9), and `.github/workflows/ci.yml` (NM-17).

## Exceptions

Names that a tool, a framework or a registry requires (NM-4).

## Related

- [Quality checks](./quality-checks.md): what the `lint:` and `fmt:`
  scripts run.
- [Continuous integration](./continuous-integration.md): the workflows.
- [Branch protection](./branch-protection.md): the checks required by job
  name.
- [ESLint package.json conventions](https://eslint.org/docs/latest/contribute/package-json-conventions):
  the model of the script names.
