---
id: dependencies
title: Dependencies
summary: Projects add few dependencies, install them from a lock file, and update them in small, reviewed, delayed steps.
prefix: DP
labels: [dependencies, security]
skills: [configure-renovate, update-dependencies]
status: draft
---

# Dependencies

## Decision

Node.js projects manage dependencies with pnpm, and Python projects with uv.
Every install in CI uses the frozen lock file, install scripts run only for
packages someone reviewed, and new releases wait a few days before anyone
installs them. Renovate opens update pull requests once a week, and a person
reviews and merges them.

## Why

Every dependency runs with the project's permissions, and a compromised
release is usually found and yanked within days. A lock file makes every
install the same, a release delay leaves time for the yank, and reviewed
install scripts stop the most common attack. Small, regular updates are easy
to check and to revert; a year of updates at once is neither. Fewer
dependencies mean fewer of all these problems.

## Requirements

### Adding

- **DP-1** (must) Add a dependency only when the platform or an existing
  dependency cannot do the job, after checking who publishes it and what it
  brings. Remove the unused ones.
- **DP-2** (must) Commit the lock file with every change to a manifest, and
  install in CI with `pnpm install --frozen-lockfile` or `uv sync --locked`.
- **DP-3** (must) Allow install scripts only for reviewed packages, in
  `allowBuilds` of `pnpm-workspace.yaml`.
- **DP-4** (must) In a workspace, add a dependency to the package that uses
  it, keep shared versions in the catalog with `catalog:`, and reference
  workspace packages with `workspace:*`.
- **DP-5** (should) Use `peerDependencies` for packages that the host
  provides, such as `eslint` for an ESLint plugin.
- **DP-6** (must not) Commit binaries or build output, except intended
  assets.

### Updating

- **DP-7** (must) Wait before installing new versions: keep pnpm's
  `minimumReleaseAge` or uv's `exclude-newer`, and set Renovate's
  `minimumReleaseAge` longer.
- **DP-8** (must) Audit in CI with `pnpm audit --audit-level=high` or
  `uv audit --locked`, and fix high and critical advisories, or write down
  why they do not apply.
- **DP-9** (must) Configure Renovate in one file, `.github/renovate.json5`,
  with a weekly schedule, pinned action digests, and commit messages that
  pass Commitlint.
- **DP-10** (must) Merge a verified high or critical security fix at once,
  review minor and patch updates grouped, and each major update on its own,
  after reading its migration guide.
- **DP-11** (must) Read the lock file diff of an update, not only the CI
  result, and look for unexpected packages and install scripts.
- **DP-12** (must not) Merge major updates automatically.
- **DP-13** (must) Write down every version held back, or let in before the
  release delay, with the reason and when to remove it.
- **DP-14** (should) Turn on Dependabot alerts, and keep Renovate the only
  tool that opens updates: no Dependabot version or security updates.
- **DP-15** (should) Review each dependency change with the Socket Security
  app, which flags malware, new install scripts, typosquats and new
  maintainers in pull requests (DP-1, DP-11). A malware alert blocks the
  merge.

## Adopt it

- Pin pnpm in `packageManager`, and keep its settings, and the catalog of a
  workspace, in `pnpm-workspace.yaml`.
- Install the Renovate app on the repository, and add
  `.github/renovate.json5`.
- Install the [Socket Security](https://github.com/apps/socket-security)
  app on the repository or the organization.
- Add `pnpm audit` or `uv audit` to CI, as the
  [continuous integration](./continuous-integration.md) standard says.
- pnpm 12 can also install Python packages, but the feature is experimental
  and applies no release delay to them. Prefer uv for Python.
- Agents follow the same steps as people, with the `update-dependencies` and
  `configure-renovate` skills.

## Examples

`pnpm-workspace.yaml`:

```yaml
allowBuilds:
  lefthook: true
minimumReleaseAge: 1440
```

`.github/renovate.json5`:

```json5
{
  $schema: 'https://docs.renovatebot.com/renovate-schema.json',
  extends: ['config:recommended', 'helpers:pinGitHubActionDigests'],
  schedule: ['before 6am on monday'],
  minimumReleaseAge: '3 days',
  prCreation: 'not-pending',
  rangeStrategy: 'bump',
  semanticCommitType: 'build',
  semanticCommitScope: null,
}
```

Breaks the standard: `pnpm install` without `--frozen-lockfile` in CI (DP-2),
a package added to `allowBuilds` only because the install failed (DP-3), and
a Renovate rule that merges majors automatically (DP-12).

## Exceptions

A security fix, or a release of a package that the same team publishes, may
skip the delay of DP-7 after a person checks it, with an entry in
`minimumReleaseAgeExclude` (DP-13).

## Related

- [Continuous integration](./continuous-integration.md): the frozen install
  and the audit in CI.
- [Commit messages](./commit-messages.md): the format of the Renovate
  commits.
- [Repository baseline](./repository-baseline.md): the tracked lock file
  (RB-6).
- [Python projects](./python-projects.md): uv, its lock file and its
  release delay.
