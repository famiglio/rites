---
id: issue-workflow
title: Issue workflow
summary: Every request becomes a plan of GitHub issues, delivered on one branch and closed when a person merges the pull request.
prefix: IW
labels: [workflow, github]
skills: [plan-work-in-issues]
status: draft
---

# Issue workflow

## Decision

The plan and the progress of every request live on GitHub, not in one
session's memory. A request becomes a plan issue that lists its steps, with
one issue for each step or topic. The steps are delivered as pushed commits on
one branch for the plan, and a pull request closes their issues when a person
merges it.

## Why

A session can stop at any moment: an agent runs out of credits, a laptop
closes, a person goes on leave. When the plan is an issue with a task list and
every finished step is a pushed commit, another person or agent can read the
state and continue. A plan kept in a chat is lost with the chat. An issue that
closes only when its change reaches `main` tells everyone what is really done.

## Requirements

### Before the work

- **IW-1** (must) Before editing files, read the Git state, the open issues
  and the open pull requests.
- **IW-2** (must) Continue the open plan before planning a new request. Only a
  person drops an issue, by closing it or labeling it `blocked`.
- **IW-3** (must) Plan a request before editing files: one plan issue with a
  task list of its steps, and one issue for each step or topic, linked from
  the plan.
- **IW-4** (must) Give each issue an imperative title, and a body that says
  what to change, why, and how to verify it.

### During the work

- **IW-5** (must) Work on one branch for the plan, created from an up-to-date
  `main` and named `<type>/<issue>-<slug>` after the plan issue, such as
  `docs/43-workflow-standards`. Never commit to `main`.
- **IW-6** (may) Split a large plan into a few branches, each with its own pull
  request, when their steps can be reviewed apart. Each branch is named after
  the plan issue or the first issue it delivers.
- **IW-7** (must) Work on one issue at a time. Commit and push when it is
  done, and tick its box in the plan issue.
- **IW-8** (must) After the first push, open a draft pull request with a
  Conventional Commits title, `Closes #N` for each issue it delivers, and a
  link to the plan issue.
- **IW-9** (should) Reuse the existing labels. Work found along the way
  becomes a new issue, linked from the plan.

### After the work

- **IW-10** (must) An issue closes when the pull request that delivers it is
  merged, through `Closes #N`. Never close by hand an issue whose change is not
  on `main`.
- **IW-11** (must) When every issue of the branch is done and the checks pass,
  mark the pull request as ready.
- **IW-12** (must) Only a person merges a pull request, with a squash merge.
  An agent never merges.

## Adopt it

- Protect `main` so that it accepts only pull requests, merged with squash.
- Sign in to the GitHub CLI wherever agents work, and check it with
  `gh auth status`.
- Agents follow the same steps as people, with the `plan-work-in-issues`
  skill.

## Examples

A request for a dark theme becomes two step issues, #12 and #13, and the plan
issue #14 that lists them. They are delivered on one branch:

```sh
gh issue create --title "Add the theme colors" --body-file colors.md
gh issue create --title "Add the theme switch to the settings" --body-file switch.md
gh issue create --title "Plan: add a dark theme" --body $'- [ ] #12\n- [ ] #13'
git switch -c feat/14-dark-theme

git commit -m "feat: add the theme colors"
git push -u origin HEAD
gh pr create --draft --title "feat: add a dark theme" \
  --body $'Closes #12\nCloses #13\nCloses #14'
```

Breaks the standard: one issue called "Improve the app" (IW-3, IW-4), commits
that stay on one computer (IW-7), and issues closed by hand before the merge
(IW-10).

## Exceptions

- A request with a single step needs no plan issue: its issue is the plan,
  and the branch is named after it.
- Issues and pull requests that a tool manages, such as the Renovate
  dependency dashboard and its updates, are not part of a plan. IW-2 and IW-3
  ignore them.

## Related

- [Git commits](./git-commits.md): what goes in each commit of a plan.
- [Commit messages](./commit-messages.md): the format of the commits and of
  the pull request title.
- [Pull requests](./pull-requests.md): how a pull request is opened and
  reviewed.
