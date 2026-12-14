---
id: commit-messages
title: Commit messages
summary: Commit messages follow Conventional Commits, checked by Commitlint and written with czg, so the history is easy to scan and changelogs can be built from it.
prefix: CM
labels: [workflow, git]
skills: []
status: draft
---

# Commit messages

## Decision

Every commit message follows
[Conventional Commits](https://www.conventionalcommits.org/):
`<type>(<scope>): <summary>`. Commitlint checks each message in a `commit-msg`
hook and in CI, and czg writes it for people who do not want to remember the
types. Famiglio projects use `@famiglio/commitlint-config` and
`@famiglio/cz-config`, so the answers to czg always make a message that
Commitlint accepts.

## Why

When every message has the same shape, people scan the history quickly, and
tools such as Changesets and commitizen choose the next version and write the
changelog from it. A check in a hook catches a bad message before it enters
the history, where fixing it means rewriting it. One shared configuration
keeps every Famiglio project the same, so nobody learns a new format for each
repository.

## Requirements

- **CM-1** (must) Read the project's Commitlint and czg configurations, and
  the presets they extend, before writing a message. Their rules win over the
  defaults of this standard.
- **CM-2** (must) Use the format `<type>(<scope>): <summary>`, with a type
  that `type-enum` allows and that matches the change.
- **CM-3** (must) Use a scope only when `scope-enum` allows it. With
  `@famiglio/commitlint-config`, the scopes are `release` and the names of the
  workspace packages, so a project with one package leaves the scope out.
- **CM-4** (must) Write the summary in the imperative, starting with a
  lowercase letter, with no final period.
- **CM-5** (must) Keep the header within 72 characters, and each line of the
  body and footer within 100.
- **CM-6** (must) Add the emoji of the type after the colon only when the czg
  configuration sets `useEmoji: true`.
- **CM-7** (must) Mark a breaking change with `!` before the colon and a
  `BREAKING CHANGE:` footer that says what users must do.
- **CM-8** (should) Add a body, after a blank line, when the reason for the
  change is not obvious.
- **CM-9** (must) Check every message with Commitlint, in a `commit-msg` hook
  and in CI, and check the title of each pull request, which becomes the
  commit on `main`.
- **CM-10** (must) Keep one Commitlint configuration, in
  `commitlint.config.mjs`, and one czg configuration, in `cz.config.mjs`.

## Adopt it

- Set up Commitlint and czg with the `spellbook-commitlint-config` and
  `spellbook-cz-config` skills.
- Run Commitlint in the `commit-msg` hook, and on the pull request title in
  CI.
- Check the commit messages of pull requests in CI too. A valid pull request
  title does not prove that every contributor commit is valid. Define
  `"lint:commits": "commitlint --verbose"` in `package.json` and check the range
  in CI, for example:
  `pnpm lint:commits --from origin/main --to HEAD`.

The types and their emoji:

| Type       | Emoji | Use it for                                      |
| ---------- | ----- | ----------------------------------------------- |
| `feat`     | ✨    | A new feature                                   |
| `fix`      | 🐛    | A bug fix                                       |
| `docs`     | 📖    | Documentation only                              |
| `style`    | 🎨    | Formatting, with no change in meaning           |
| `refactor` | 🧹    | A code change that is not a feature or a fix    |
| `perf`     | 🚀    | A performance improvement                       |
| `test`     | 🧪    | Tests                                           |
| `build`    | 📦    | The build system or dependencies                |
| `ci`       | 🤖    | CI configuration and scripts                    |
| `chore`    | ♻️    | Other changes that do not touch source or tests |
| `revert`   | 🔙    | Undoing an earlier commit                       |

## Examples

```text
feat!: ✨ remove the v1 manifest

Clients must read the v2 manifest, which holds the same fields.

BREAKING CHANGE: the v1 manifest is no longer generated.
Closes #42
```

Breaks the standard:

```text
Added some stuff.
```

It has no type (CM-2), is not in the imperative, and ends with a period
(CM-4). `feat(skills): add a skill` breaks CM-3 when `skills` is not an
allowed scope, and a new feature typed `chore` hides it from the changelog
(CM-2).

## Exceptions

Commits that a tool writes, such as Renovate or a release bot, follow the
tool's own format when Commitlint accepts it.

## Related

- [Git commits](./git-commits.md): what goes in a commit.
- [Issue workflow](./issue-workflow.md): the title of the pull request, which
  becomes the commit on `main`.
- [Releases](./releases.md): the versions and changelogs that tools build
  from the messages.
