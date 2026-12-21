# Start a release with rites release

`rites release` checks that a release can start on GitHub. With `--start`, it starts the release workflow, waits for it, and shows the version pull request. Use it when a release cannot wait for the schedule of the workflow.

It never merges, tags or publishes: a person merges the version pull request.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need the [GitHub CLI](https://cli.github.com/) (`gh`), signed in with `gh auth login`. For `--start`, your account must be able to run the workflows of the repository.
- The repository must follow the convention below.

## The release convention

| What                 | Rule                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------- |
| Main branch          | It is `main`                                                                                |
| Changesets           | They are in `.changeset/`, from [Changesets](https://github.com/changesets/changesets)      |
| Release workflow     | It is `.github/workflows/release-packages.yml`, or you pass its name with `--workflow`      |
| Start by hand        | The workflow has the `workflow_dispatch` trigger. Each required input has a default         |
| Version pull request | The workflow opens it from the `changeset-release/main` branch, as `changesets/action` does |
| Release              | The merge of that pull request makes it                                                     |

The smallest trigger that works is:

```yaml
on:
  workflow_dispatch:
```

The command checks the first four rules before it starts anything. It checks for the version pull request after the workflow ends. It cannot check the last rule.

## Usage

```sh
pnpm exec rites release [options]
```

## Options

| Option              | What it does                                                            |
| ------------------- | ----------------------------------------------------------------------- |
| `--start`           | Starts the release. Without it, the command only checks                 |
| `--workflow <file>` | The name of the release workflow. The default is `release-packages.yml` |
| `-h`, `--help`      | Shows the help                                                          |

## Examples

Check that a release can start:

```sh
pnpm exec rites release
```

Start it:

```sh
pnpm exec rites release --start
```

Check a repository whose workflow has another name:

```sh
pnpm exec rites release --workflow release-plugin.yml
```

## What it changes

No files. It reads `main` on GitHub, so your branch and your local files do not matter. With `--start`, it runs the workflow on `main`, which opens or updates the version pull request.

## Exit codes

| Code | Meaning                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------- |
| `0`  | A release can start, or with `--start`, the version pull request is ready                         |
| `1`  | There is nothing to release, the repository does not follow the convention, or the release failed |

## Errors

| Message                                       | What to do                                                                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `Nothing to release`                          | Merge a pull request with a changeset first                                                                                 |
| `main has no .github/workflows/...`           | Add the workflow, or pass its name with `--workflow`                                                                        |
| `it has no "workflow_dispatch" trigger`       | Add the trigger to the workflow, on `main`                                                                                  |
| `it needs the inputs`                         | Give each required input a default                                                                                          |
| `The command "gh" is not installed`           | [Install the GitHub CLI](https://cli.github.com/)                                                                           |
| `"gh ..." failed`                             | Read the message of `gh` above it. `HTTP 404` means that the folder is not on `main`, or that you cannot see the repository |
| `started, but gh did not say which run it is` | Do not start it again. Follow the run in the Actions tab, and update `gh`                                                   |
| `Run ... failed, or gh could not follow it`   | Read the run with the command in the message                                                                                |
| `no version pull request is open`             | Read the log of the run with the command in the message                                                                     |
