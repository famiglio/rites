---
id: repository-baseline
title: Repository baseline
summary: Every repository has the same baseline files, pinned runtimes and a tidy root, so anyone can clone it, set it up and understand it.
prefix: RB
labels: [workflow, git, editor]
skills: [audit-repository, bootstrap-repository]
status: draft
---

# Repository baseline

## Decision

Every Famiglio repository has the same baseline at its root: a README that
sets the project up from a fresh clone, a license, `.gitignore`,
`.gitattributes` and `.editorconfig`. It pins its runtime and package
manager, keeps tool configuration in `.config/` when the tool reads it from
there, and never tracks dependencies, build output or local secrets.

## Why

A person or an agent joining a project should be able to clone it, install
it and run its checks from the README alone. Pinned versions make computers
and CI agree. Line endings and indentation committed to the repository stop
the whitespace diffs that come from each person's settings. A short root
shows what people look for first. Tracked build output and secrets bloat the
history and leak, and removing them later means rewriting it.

## Requirements

### Files

- **RB-1** (must) Keep `README.md` at the root, with the purpose, the
  prerequisites, the setup from a fresh clone, and the checks. Take its
  commands from the manifests and workflows.
- **RB-2** (must) Keep `LICENSE` at the root, or a notice for a private
  repository.
- **RB-3** (should) Give public or shared repositories `CONTRIBUTING.md` and
  `SECURITY.md`, and `.github/CODEOWNERS` when teams own parts of the code.
- **RB-4** (must) Pin the runtime and the package manager: `.nvmrc`,
  `engines` and `packageManager` for Node.js, or `.python-version` for
  Python.

### Git

- **RB-5** (must) Ignore dependencies, build output, caches, logs and local
  secrets in `.gitignore`, and track an `.env.example` when the project reads
  environment variables.
- **RB-6** (must not) Ignore lock files, such as `pnpm-lock.yaml` or
  `uv.lock`.
- **RB-7** (must not) Track generated files, such as `node_modules/`,
  `dist/`, `coverage/`, `*.tsbuildinfo`, `*.log` or `.DS_Store`.
- **RB-8** (must) Commit a `.gitattributes` that stores text files with LF
  line endings and marks binary files as `binary`.

### Configuration

- **RB-9** (must) Commit an `.editorconfig` with `root = true`, from
  `@famiglio/editorconfig` when the project uses the spellbook tools.
- **RB-10** (should) Put tool configuration in `.config/` when the tool reads
  it from there by itself, and leave at the root what a tool requires there.
  Never move a file only to load it again with a `--config` flag.
- **RB-11** (should) Share editor settings and recommended extensions in
  `.vscode/` when the team uses VS Code.
- **RB-12** (must not) Create, move or delete files outside the task. Report
  missing baseline files instead.

### GitHub

- **RB-13** (should) List the GitHub apps that the repository relies on in
  its documentation, with what each app does and the requirement it serves,
  so a new maintainer knows what to install.

## Adopt it

- Set up EditorConfig, VS Code, ESLint, Prettier, CSpell, Commitlint, czg and
  the tsconfig files with the `spellbook-*` skills.
- Set up Git once on each computer: an identity, `init.defaultBranch = main`,
  `pull.rebase = true` and `fetch.prune = true`. That is a personal setup,
  not part of the repository.
- Install the GitHub apps that the adopted standards ask for, on the
  repository or the organization: CodeRabbit (PR-13), Renovate (DP-9),
  Socket Security (DP-15) and, with Changesets, changeset-bot (RL-16). A
  person installs them: an agent checks them and asks (AG-10).
- Agents follow the same steps as people, with the `audit-repository` and
  `bootstrap-repository` skills.

## Examples

Check the baseline:

```sh
for f in README.md LICENSE .gitignore .gitattributes .editorconfig; do
  test -f "$f" || echo "Missing: $f"
done
git ls-files --cached --ignored --exclude-standard
git ls-files --eol | grep -E 'i/crlf|i/mixed'
```

A `.gitignore` for a Node.js project:

```gitignore
node_modules/
dist/
coverage/
*.tsbuildinfo
*.log
.env
.env.*
!.env.example
```

Breaks the standard: a README that says only "run the app" (RB-1), a tracked
`dist/` folder (RB-7), and `.cspell.json`, `.lefthook.yml` and ten other
dotfiles at the root (RB-10).

## Exceptions

- A tool that reads its configuration only from the root keeps it there
  (RB-10).
- A repository without code, such as a documentation site, skips RB-4.

## Related

- [Naming](./naming.md): the names of the files and scripts.
- [Quality checks](./quality-checks.md): the checks that the README lists.
- [Dependencies](./dependencies.md): the lock file and the package manager.
- [Node.js projects](./node-projects.md) and
  [Python projects](./python-projects.md): the pinned runtimes.
