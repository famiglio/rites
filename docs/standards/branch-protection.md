---
id: branch-protection
title: Branch protection
summary: The default branch is protected by one GitHub ruleset, so every change reaches it through a pull request with passing checks.
prefix: BP
labels: [workflow, github]
skills: [configure-branch-ruleset]
status: draft
---

# Branch protection

## Decision

Every Famiglio repository protects its default branch with one GitHub
ruleset. The branch cannot be deleted or force-pushed, it accepts changes only
through pull requests merged with squash, and it requires the checks that run
on every pull request.

## Why

Without protection, anyone with write access can push to the default branch,
delete it or rewrite its history, and skip every check. One mistaken
`git push --force` changes the history of everyone. Rulesets replace classic
branch protection: they can be read and applied through the API, layered
across an organization, and copied between repositories. Squash merges keep
one commit per pull request, whose title is a checked Conventional Commits
message.

## Requirements

- **BP-1** (must) Protect the default branch with one ruleset that targets
  it.
- **BP-2** (must) Forbid deleting the default branch and force-pushing to it.
- **BP-3** (must) Accept changes only through pull requests, merged with
  squash.
- **BP-4** (must) Require the CI checks that run on every pull request, by
  job name, reported by GitHub Actions.
- **BP-5** (must not) Require a check that runs only on some pull requests,
  such as a job limited by `paths`: the other pull requests wait for it
  forever.
- **BP-6** (should) Require an approving review when the team has more than
  one person.
- **BP-7** (must not) Keep classic branch protection next to the ruleset.
  Move its rules into the ruleset, then remove it.
- **BP-8** (must) Show a new or changed ruleset to the repository's
  administrators before it is applied.

## Adopt it

- Run the CI checks on every pull request, with no path filter, so that they
  can be required.
- Keep the ruleset in `.github/rulesets/protect-default-branch.json`, so it
  can be reviewed. A repository administrator applies it with a script that
  shows it first, such as `pnpm apply:repository-settings --dry-run` in rede.
- On a private repository, check that the GitHub plan supports rulesets.
- To remove or rename a required job, first remove it from the ruleset and
  apply the ruleset, then change the workflow. A pull request that deletes a
  required job waits for it forever.
- Agents follow the same steps as people, with the `configure-branch-ruleset`
  skill, which ships the script.

## Examples

The rules that apply to `main`:

```sh
gh api repos/{owner}/{repo}/rules/branches/main --jq '.[].type'
```

```text
deletion
non_fast_forward
pull_request
required_status_checks
```

Breaks the standard: a default branch with no rules (BP-1), or a ruleset that
requires a `docs` job that runs only when Markdown changes (BP-5).

## Exceptions

A ruleset may let the repository administrators bypass it, for emergencies.
The ruleset's name or the repository's documentation says so.

## Related

- [Pull requests](./pull-requests.md): what a pull request holds before it
  is merged.
- [Issue workflow](./issue-workflow.md): who merges a pull request (IW-12).
- [Commit messages](./commit-messages.md): the title that becomes the squash
  commit (CM-9).
- [Continuous integration](./continuous-integration.md): the jobs that the
  ruleset requires.
