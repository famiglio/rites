<!-- The title is the squash commit on main: use Conventional Commits, such as "feat: ✨ add the sync command" (CM-9). -->

Plan: #

Closes #

## Why

<!-- The problem this solves, or the standard it applies. -->

## Changes

<!-- What changed, and anything a reviewer should look at first. -->

## Checks

<!-- The checks you ran and their results. Name the checks you did not run, and why. Never write that a check passed if it did not run (PR-4). -->

- [ ] `pnpm build`
- [ ] `pnpm lint+fmt:check`
- [ ] `pnpm test`

## Before review

- [ ] I read the whole diff against `main`, and removed debug output and temporary files (PR-2).
- [ ] The pull request delivers one plan, or one part of it, in about 400 changed lines or fewer (PR-1).
- [ ] I updated the README when the behavior or the options of the command changed (DOC-17).
