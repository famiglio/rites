# Contributing

Thank you for helping improve rites. This guide explains how to propose a change and how to deliver it.

## Ways to Contribute

- **Report a bug:** [open an issue](https://github.com/famiglio/rites/issues/new) with the rites version (`rites --version`), what you did, what you expected, and what happened. Include the smallest configuration that shows the problem.
- **Suggest a feature:** open an issue that describes the problem you want to solve before you write the code, so that we can agree on the approach.
- **Fix or improve something:** plan the change in issues and deliver it in one pull request, as described in [Work in Issues](#work-in-issues).
- **Report a security problem:** do not open a public issue. Follow the [security policy](./SECURITY.md).

## Set Up the Repository

You need Node.js (the version in `.nvmrc`), pnpm (the version in the `packageManager` field of `package.json`), Git, and the [GitHub CLI](https://cli.github.com/) (`gh`), logged in with `gh auth login`. `pnpm validate:configs` also needs the [CodeRabbit CLI](https://docs.coderabbit.ai/cli), with no login.

```bash
git clone https://github.com/YOUR-USERNAME/rites.git
cd rites
pnpm install
pnpm exec lefthook install
pnpm build
pnpm test
```

Replace `YOUR-USERNAME` with your GitHub username if you work on a fork. `pnpm exec lefthook install` installs the Git hooks: you need it only once. `pnpm build` compiles `src/` to `dist/`, where the `rites` binary runs from. `pnpm test` ends without errors when everything works.

[`AGENTS.md`](./AGENTS.md#commands) lists every script, with what it does and whether it changes files.

## Work in Issues

Every change is planned as GitHub issues before any file is edited, and delivered issue by issue on one branch and one pull request, as the [work on an issue standard](./docs/standards/work-on-issue.md) says. The issues hold the plan and the progress, so anyone can resume the work if it stops halfway.

| Where        | What it holds                                                                    |
| ------------ | -------------------------------------------------------------------------------- |
| Plan issue   | The goal, and a task list with one step issue per line, ticked as each is pushed |
| Step issues  | One change each, with its verification                                           |
| Branch       | The commits, pushed after each step                                              |
| Pull request | `Closes #N` for each step it delivers, a link to the plan, and the checks        |

An issue stays open until the pull request that delivers it is merged: `Closes #N` closes it then. Never close an issue by hand while its change is not on `main`.

### 1. Check the State

Before you plan anything, look for work in progress:

```bash
git status --short
gh pr list --state open --json number,title,headRefName,isDraft
gh issue list --state open --json number,title,labels
```

Ignore issues labeled `blocked`, and issues that a tool manages, such as the Renovate dependency dashboard.

If a plan is in progress, finish it first: never start a new plan while one is open. Switch to the branch of its draft pull request, pull it, and continue with the first unticked step at [step 4](#4-deliver-each-issue). Only a maintainer can drop an issue, by closing it or labeling it `blocked`.

### 2. Plan the Request in Issues

1. Split the request into atomic changes: each one can be reviewed and verified on its own. Group changes only when they cannot work apart. If a requirement is unclear, ask in an issue before you start.
2. Create one issue for each change with the **Task** template, in the order you will do them:
   - **Title:** an imperative summary, such as `Add the theme colors`.
   - **Body:** what to change, why, and how to verify it.
   - **Labels:** reuse the existing ones (`gh label list`). Do not create labels or milestones.
3. When the request takes more than one step, create a plan issue with the **Plan** template. Its task list links each step issue, such as `- [ ] #13`, and each step issue names the plan in **Part of**. A request of one step needs no plan: its task issue is enough.

### 3. Create the Branch

Create one branch for the whole plan from an up-to-date `main`. Name it `<type>/<issue>-<slug>`, with a [Conventional Commits](https://www.conventionalcommits.org/) type and the number of the plan issue, or of the task issue when there is no plan:

```bash
git switch main && git pull
git switch -c feat/12-dark-theme
```

If your work depends on a pull request that is not merged yet, ask before you start.

### 4. Deliver Each Issue

Take the steps in the order of the plan, one at a time:

1. Make only the change of that issue. Add or update the tests, and update the guide in [`docs/rites/`](./docs/rites/README.md) when the behavior or the options of a command change. When users of `rites` should know about the change, such as a new command or option, or a fixed bug, add a changeset with `pnpm note:change` (see [`.changeset/README.md`](./.changeset/README.md)). Tests, CI and internal documentation need none.
2. Run the checks:

   ```bash
   pnpm build
   pnpm lint+fmt:check
   pnpm lint:types
   pnpm lint:spelling
   pnpm test
   ```

   `pnpm lint+fmt:fix` fixes most lint problems and formats every file for you.

3. Commit the change with a Conventional Commits message, and push it right away. The interactive prompt writes the message for you:

   ```bash
   pnpm commit
   git push -u origin HEAD
   ```

4. Tick the box of the issue in the plan issue. Leave the issue open: the merge closes it.
5. After the first push, open a draft pull request. Its title becomes the commit message on `main`, so write it in the Conventional Commits format. Fill in the [pull request template](./.github/PULL_REQUEST_TEMPLATE.md): the plan, `Closes #N` for every issue the branch delivers, why, what changed, and the checks you ran. Write it in a file, then pass it to `gh`:

   ```bash
   gh pr create --draft --title "feat: ✨ add a dark theme" --body-file pr.md
   ```

   ```markdown
   Plan: #12

   Closes #13
   Closes #14
   ```

If you find more work, create a new issue for it, link it from the plan, and add `Closes #N` for it to the pull request. Then continue with the next step of the plan.

### 5. Finish the Plan

When every step of the plan is ticked:

1. Run all the checks again, and wait for them on GitHub:

   ```bash
   gh pr checks --watch
   ```

2. Mark the pull request as ready, then watch the checks again, because marking it ready can start more of them:

   ```bash
   gh pr ready
   gh pr checks --watch
   ```

3. Do not merge the pull request: a maintainer reviews it and squash-merges it, and the merge closes its issues.
4. After the merge, update `main` and delete your branch:

   ```bash
   git switch main && git pull
   git branch -D feat/12-dark-theme
   ```

The Git hooks check your work at each step: the staged files are linted, formatted, and spell-checked before each commit, and Commitlint checks the commit message. The full lint and the tests run in CI only, so run them before you push.

## Release

Two workflows make each release, and a person approves it:

1. Every Wednesday at 4:00, Italian time, [`release-packages.yml`](./.github/workflows/release-packages.yml) opens the `chore(release): ♻️ version package` pull request with the new version and `CHANGELOG.md`, if `main` has changesets. You can also start it with `pnpm start:release`, or from the Actions tab: choose **Release Packages**, then **Run workflow**, on `main`. While the pull request is open, each push to `main` updates it. `pnpm bump:version` bumps the version in `package.json` and writes `CHANGELOG.md`.
2. Review the version and the changelog, then merge the pull request.
3. After the merge, the **Tag and release** job creates the `v<version>` tag and the GitHub release. If it fails, run it again.
4. The tag starts [`publish-npm.yml`](./.github/workflows/publish-npm.yml). Its **Check the package** job packs the package and lists the files and checksum of the tarball. Read that list, then approve the **Publish to npm** job. It publishes that same tarball, without another build, with provenance: stable versions to `latest`, and prereleases (such as `1.0.0-alpha.1`) to `next`. If it fails, run only that job again: it publishes only the version npm does not have.

The workflows need, in the repository settings:

- A `release` environment, which only `main` can use. Its jobs get a token of the famiglio-herald GitHub App from [Herald](https://github.com/famiglio/herald), with the [`create-herald-token`](https://github.com/famiglio/cantrips/tree/main/actions/create-herald-token) action, so the repository has no private key. The famiglio-herald app must be installed on the repository. A pull request opened with the default token would not start the required checks.
- An `npm` environment, which only tags with the form `v*` can use, with required reviewers.
- On npm, this repository, the `publish-npm.yml` workflow and the `npm` environment as the trusted publisher of `@famiglio/rites`. No npm token is stored anywhere.

## Pull Request Checklist

- [ ] Each change of the pull request has its own issue, and the body links the plan and has `Closes #N` for each one.
- [ ] `pnpm build`, `pnpm lint+fmt:check`, `pnpm lint:types`, `pnpm lint:spelling`, and `pnpm test` pass.
- [ ] New features and bug fixes have tests.
- [ ] Each commit message and the pull request title follow the Conventional Commits format.
- [ ] New and changed exports have JSDoc comments.
- [ ] The guides in `docs/rites/` describe any change to the commands or their options.
- [ ] A change that users should know about has a changeset.
- [ ] New dependencies are needed, reviewed and locked.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE) of this repository.
