---
id: continuous-integration
title: Continuous integration
summary: GitHub Actions workflows check every pull request quickly and repeatably, and hold no more power than they need.
prefix: CI
labels: [ci, github, security]
skills: [create-github-workflow, audit-github-actions]
status: draft
---

# Continuous integration

## Decision

Every Famiglio repository checks each pull request and each push to `main`
with GitHub Actions. Workflows install the same way as a computer, with a
frozen lock file, and run each check as its own named job or step, with a time
limit. They start with read-only permissions, pin every action to a commit
SHA, and never put untrusted text into a script. Publishing and deploying run
in their own workflows, behind GitHub Environments.

## Why

A workflow can read the code and the secrets of the repository, so a mistake
in it can expose both: a moved tag runs someone else's code, a pull request
title can hold shell commands, and `pull_request_target` gives code from a
fork write access. Read-only defaults and pinned actions limit the damage.
Precise triggers and canceled stale runs keep CI fast, and one step per check
tells people what failed without reading the log. The job name is the check
that the branch ruleset requires, so it must stay stable.

## Requirements

### Checks

- **CI-1** (must) Trigger the checks on pull requests and on pushes to `main`
  only, and cancel stale runs of a pull request, never of `main`.
- **CI-2** (must) Give each job a stable `name` and a `timeout-minutes`.
- **CI-3** (must) Install with the lock file frozen, and with the runtime
  version that the project pins.
- **CI-4** (must) Run each check, such as lint, types, build and tests, as its
  own step, with the project's scripts. Never invent a command.
- **CI-5** (should) Upload diagnostics only on failure, with a short
  retention.
- **CI-6** (must) Check the pull request title with Commitlint when pull
  requests are squash-merged (CM-9).
- **CI-7** (must) Keep publishing and deploying in their own workflows, with
  environments and approvals.

### Security

- **CI-8** (must) Set `permissions: { contents: read }`, or `permissions: {}`,
  at the top of every workflow, and grant write permissions only to the job
  that needs them.
- **CI-9** (must) Pin every external action and reusable workflow to a full
  40-character commit SHA, with the version in a comment.
- **CI-10** (must) Set `persist-credentials: false` on `actions/checkout`,
  unless a later step must push.
- **CI-11** (must not) Put `${{ github.event.* }}` or `${{ github.head_ref }}`
  directly in a `run:` script. Pass the value through `env:`, and quote it.
- **CI-12** (must not) Check out or run pull request code in a
  `pull_request_target` workflow.
- **CI-13** (must) Prefer short-lived OIDC credentials, with
  `id-token: write` on the deploying job only, to stored keys.
- **CI-14** (must) Keep production credentials in GitHub Environments, with
  branch rules and required reviewers.
- **CI-15** (should) Turn on the CodeQL default setup, which scans every
  language that GitHub finds in the repository. It is free on a public
  repository.

## Adopt it

- Name each workflow after what it does, as the [naming](./naming.md)
  standard says, such as `lint-standards.yml`.
- Let Renovate update the pinned SHAs and their comments, as the
  [dependencies](./dependencies.md) standard says.
- Require the jobs by name in the branch ruleset (BP-4), and never require a
  job that runs only on some pull requests (BP-5).
- Run `actionlint` and `zizmor` on the workflows. Agents follow the same
  steps as people, with the `create-github-workflow` and
  `audit-github-actions` skills.

## Examples

```yaml
name: Check Code Quality

on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

permissions:
  contents: read

jobs:
  lint:
    name: Lint
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm run lint:check
```

Breaks the standard: `uses: actions/checkout@v7` (CI-9),
`run: echo "${{ github.event.pull_request.title }}"` (CI-11), and no
`permissions` at the top (CI-8).

## Exceptions

Actions from the same repository, such as `./.github/actions/setup`, are not
pinned (CI-9).

## Related

- [Quality checks](./quality-checks.md): the checks that CI runs (QC-13).
- [Branch protection](./branch-protection.md): the jobs that the ruleset
  requires.
- [Releases](./releases.md): the publishing workflow (RL-11).
- [Dependencies](./dependencies.md): the frozen install and the pinned
  actions.
