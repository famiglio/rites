---
id: releases
title: Releases
summary: Released packages use SemVer versions that show the risk of an update, keep a changelog for their users, and are published only from CI with provenance.
prefix: RL
labels: [release, npm, python]
skills: [prepare-release, publish-package]
status: draft
---

# Releases

## Decision

Packages that publish releases follow
[Semantic Versioning](https://semver.org/) and keep a `CHANGELOG.md` written
for their users. The version and the changelog change in a pull request, with
Changesets in pnpm workspaces, or with commitizen when the Conventional
Commits decide the version. After the merge, the release commit on `main` is
tagged, and CI publishes it to npm, JSR or PyPI with trusted publishing,
without long-lived tokens.

## Why

The version tells users how risky an update is, and the changelog tells them
what they gain and what they must change. A release cannot be fully undone:
npm and PyPI never accept the same version twice, so problems must be found
before it is public. Publishing from CI with trusted publishing leaves no
token on a computer to leak, and provenance lets users check where a package
was built. A pull request for the version keeps a protected `main` protected.

## Requirements

### Versions

- **RL-1** (must) From `1.0.0`, release a breaking change as `major`, a
  compatible feature or a deprecation as `minor`, and a compatible fix as
  `patch`.
- **RL-2** (must) Before `1.0.0`, release a breaking change or a feature as
  `minor`, and a fix as `patch`. Never reach `1.0.0` by mistake: no `major`
  changeset on `0.x`, and `major_version_zero = true` with commitizen.
- **RL-3** (must) Treat as breaking: removing or renaming an option, an
  export or a command, changing a schema or an output that tools read, and
  raising the minimum runtime version.
- **RL-4** (should) Deprecate before removing, and give the migration steps.
- **RL-5** (must) Change the version and the changelog in a pull request,
  with Changesets or commitizen, never by hand in one file.

### Changelog

- **RL-6** (must) Keep `CHANGELOG.md` newest first, with ISO dates, and say
  what changes for the reader and how to migrate.
- **RL-7** (must not) Paste raw commit messages, such as "fix tests" or
  "wip", into the changelog.
- **RL-8** (must) Add a changeset only when a published package changes for
  its users, not for tests, CI or internal documentation.
- **RL-16** (should) With Changesets, install the changeset-bot app, which
  comments on a pull request that has no changeset. Ignore its comment on a
  change that RL-8 leaves out.

### Publishing

- **RL-9** (must) Tag the release commit on `main` after the merge, with a
  `v` prefix, as in `v1.4.0`. Never move or delete a published tag.
- **RL-10** (must) Read the contents of the package before publishing it: no
  secrets, coverage reports, build leftovers or internal documents.
- **RL-11** (must) Publish from CI with trusted publishing and provenance,
  except for a registry's first release where trusted publishing cannot be
  configured before the package exists. Never keep a registry token in a
  repository secret or on a computer.
- **RL-12** (must) Publish a prerelease, such as `1.5.0-alpha.1`, under its
  own tag, never `latest`.
- **RL-13** (must) Publish a pnpm workspace with `pnpm publish`, which
  replaces the `workspace:` and `catalog:` versions.
- **RL-14** (should) Upload a new Python package, or a new publishing
  workflow, to TestPyPI first.
- **RL-15** (must not) Let an agent tag, publish or push a release without a
  person's approval.

## Adopt it

- Choose the release tool: Changesets for pnpm workspaces, or commitizen when
  the commit messages decide the version. With Changesets, install the
  [changeset-bot](https://github.com/apps/changeset-bot) app.
- Set up a trusted publisher on the registry, and a GitHub Actions
  environment with required reviewers that publishes on a tag.
- Agents follow the same steps as people, with the `prepare-release` and
  `publish-package` skills.

| Change                            | From `1.4.2` | From `0.4.2` |
| --------------------------------- | ------------ | ------------ |
| A breaking change                 | `2.0.0`      | `0.5.0`      |
| A new feature that breaks nothing | `1.5.0`      | `0.5.0`      |
| A bug fix                         | `1.4.3`      | `0.4.3`      |

## Examples

```markdown
## 2.0.0 - 2026-03-14

### Removed

- The `--legacy` flag. Use `--format=v1` instead.

### Added

- A `--dry-run` flag that shows the result without changing files.
```

A changeset, `.changeset/add-dry-run.md`:

```markdown
---
'my-package': minor
---

Add a `--dry-run` flag that shows the result without changing files.
```

Breaks the standard: removing an option in a minor release (RL-1, RL-3),
`npm publish` in a pnpm workspace (RL-13), and an npm token in a repository
secret (RL-11).

## Exceptions

- A private package without releases has no version or changelog to keep: this
  standard does not apply.
- Registries such as crates.io cannot configure trusted publishing before the
  package exists, so a first release may use a person-approved controlled
  publication and every later release uses trusted publishing (RL-11).

## Related

- [Commit messages](./commit-messages.md): commitizen reads them, and
  breaking changes are marked there (CM-7).
- [Branch protection](./branch-protection.md): why the version changes in a
  pull request.
- [Issue workflow](./issue-workflow.md): who merges the release pull request
  (IW-12).
- [Continuous integration](./continuous-integration.md): the publishing
  workflow (CI-7).
