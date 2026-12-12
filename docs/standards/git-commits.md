---
id: git-commits
title: Git commits
summary: Each commit holds one logical change, staged on purpose, checked by the hooks, and never rewritten once shared.
prefix: GC
labels: [workflow, git]
skills: [commit-change]
status: draft
---

# Git commits

## Decision

Each commit holds one logical change, staged by explicit paths and read
before it is made. The Git hooks always run. Shared history is never
rewritten: a mistake on `main` is fixed with a new commit.

## Why

A commit with one change is quick to understand, and it can be reverted
without losing anything else. Staging by path keeps secrets, build output and
debug files out of the history, where removing them later means rewriting it.
The hooks are the cheapest place to catch a problem. Rewriting commits that
others already have breaks their branches.

## Requirements

- **GC-1** (must) A commit holds one logical change. Unrelated refactors,
  formatting sweeps and features go in separate commits.
- **GC-2** (must) Stage explicit paths or hunks, with `git add <path>` or
  `git add -p`. Run `git add -A` or `git add .` only after reading every path
  in `git status --short`.
- **GC-3** (must not) Stage plaintext `.env*` files, credentials, private keys,
  generated output such as `dist/`, or temporary debug files. The secret-free
  `.env.example` file is allowed.
- **GC-4** (must) Read the staged diff, with `git diff --cached`, before
  committing.
- **GC-5** (must not) Skip the hooks with `--no-verify` or `LEFTHOOK=0`
  without a maintainer's approval.
- **GC-6** (must not) Amend or force-push commits that are already on `main`
  or a `release/*` branch without a maintainer's approval. Fix them with a new
  commit or `git revert`.
- **GC-7** (must) Write the message as the
  [commit messages](./commit-messages.md) standard says.

## Adopt it

- Install the Git hooks of the project, such as Lefthook, so that every
  commit runs them.
- Ignore secrets and build output in `.gitignore`.
- Agents follow the same steps as people, with the `commit-change` skill.

## Examples

```sh
git status --short
git add src/empty-state.ts tests/empty-state.test.ts
git diff --cached
git commit -m "fix: correct the empty state"
git log -1 --stat
```

Breaks the standard:

```sh
git add .
git commit --no-verify -m "various fixes"
```

It can commit secrets and build output (GC-2, GC-3), skips the hooks (GC-5),
mixes unrelated changes (GC-1), and has no type (GC-7).

## Exceptions

A force-push to a branch that only its author uses, such as a pull request
branch before review, is not shared history: GC-6 does not apply.

## Related

- [Commit messages](./commit-messages.md): the format of the message.
- [Issue workflow](./issue-workflow.md): when to commit and push during a
  plan.
- [Quality checks](./quality-checks.md): what the Git hooks run.
