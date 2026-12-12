---
id: github-workflows
name: GitHub Workflows & Rulesets Reviews
paths:
  - '.github/workflows/**'
  - '.github/rulesets/**'
---

Changes to `.github/workflows/` and `.github/rulesets/` run in CI with repository permissions.

## Rules

- **Pin actions to full SHA**: Every `uses:` must reference a 40-character commit SHA with the version in a comment (CI-9).
- **Permissions**: Use `permissions: { contents: read }` or `{}` at the top level. Grant write permissions only to jobs that need them (CI-8).
- **Checkout**: Use `persist-credentials: false` unless a later step pushes (CI-10).
- **Secrets**: Never put `${{ github.event.* }}` or `${{ github.head_ref }}` directly in `run:`. Pass through `env:` and quote (CI-11).
- **No PR code in `pull_request_target`**: Never check out or run PR code in `pull_request_target` workflows (CI-12).
- **OIDC**: Use short-lived OIDC credentials with `id-token: write` on deploying jobs only (CI-13).
- **Environments**: Production credentials in GitHub Environments with branch rules and required reviewers (CI-14).

## Rulesets (`.github/rulesets/`)

- **One ruleset per target**: Protect the default branch with one ruleset that targets it (BP-1).
- **Forbid deletion & force-push**: `BP-2`.
- **Squash merge only**: `BP-3`.
- **Required checks by job name**: `BP-4`. Job names must match the ruleset.
- **No `paths`-limited checks**: `BP-5`. All PRs must wait for the same checks.
- **No classic protection alongside rulesets**: `BP-7`.
- **Show to admins first**: `BP-8`.

## Workflow Names

- Name files after what they do, starting with a verb, in kebab-case: `lint-standards.yml`, `publish-npm.yml` (NM-16).
- No generic names like `ci.yml`, `main.yml`, `workflow.yml` (NM-17).
- Keep job names when renaming: branch ruleset requires checks by job name (NM-19).
