# Update pnpm with rites sync version pnpm

`rites sync version pnpm` compares the pnpm version of a project with the latest release. It reads `packageManager` in the `package.json` of the current folder.

It only checks, unless you add `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need [pnpm](https://pnpm.io/installation).
- The current folder must have a `package.json`.
- pnpm must reach its registry, which has the list of releases.

## Usage

```sh
pnpm exec rites sync version pnpm [--allow-major] [--fix] [--json]
```

## Options

| Option          | What it does                                           |
| --------------- | ------------------------------------------------------ |
| `--allow-major` | Accepts a newer major version                          |
| `--fix`         | Updates pnpm. Without it, nothing changes              |
| `--json`        | Prints the result as JSON, for scripts and other tools |
| `-h`, `--help`  | Shows the help                                         |

## Examples

Check the version, for example in CI:

```sh
pnpm exec rites sync version pnpm
```

Update to the latest release of the same major version:

```sh
pnpm exec rites sync version pnpm --fix
```

Move to a newer major version. Read its release notes first:

```sh
pnpm exec rites sync version pnpm --fix --allow-major
```

## How it chooses the version

- It stays in the major version of `packageManager`, unless you use `--allow-major`. If a newer major version exists, it prints a warning.
- Without `packageManager`, it takes the latest release.
- It never moves to an older version.

It also prints the version of pnpm that runs now, and warns you when it is not the one in `packageManager`.

## What it changes

With `--fix`, it runs `pnpm self-update <version>`. This changes:

- `packageManager` in `package.json`
- `pnpm-lock.yaml`, in some projects
- the pnpm of your computer, not only the one of the project

Commit `package.json` and `pnpm-lock.yaml` together.

## Output for tools

With `--json`, the command prints one JSON object on the standard output, and nothing else there:

```sh
pnpm exec rites sync version pnpm --json
```

```json
{
  "tool": "pnpm",
  "current": { "packageManager": "12.29.0" },
  "latest": "12.30.1",
  "newerMajor": null,
  "status": "outdated",
  "fixed": false
}
```

| Field        | Value                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------- |
| `tool`       | Always `pnpm`                                                                                |
| `current`    | The version of `packageManager` before the command ran, or `null` if missing                 |
| `latest`     | The version that `packageManager` should have, with the options that you used                |
| `newerMajor` | A newer major version, such as `13`, that needs `--allow-major`, or `null`                   |
| `status`     | What the command found, before `--fix`: `ok`, or `outdated` if the version is old or missing |
| `fixed`      | `true` if `--fix` updated pnpm                                                               |

The JSON does not say which version of pnpm runs now. With `--fix`, the output of `pnpm self-update` goes to the standard error.

When the exit code is `2` or `3`, there is no JSON: the message is on the standard error.

## Exit codes

| Code | Meaning                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------- |
| `0`  | The version is up to date, or `--fix` updated it                                                                 |
| `1`  | The version is outdated or missing                                                                               |
| `2`  | The command line is wrong, such as an unknown option                                                             |
| `3`  | The command could not check the version, such as without a `package.json` or without an answer from the registry |

A newer major version alone is only a warning, and the code stays `0`.

## Errors

| Message                                             | What to do                                                    |
| --------------------------------------------------- | ------------------------------------------------------------- |
| `Outdated:`                                         | Run the command again with `--fix`                            |
| `The command "pnpm" is not installed`               | [Install pnpm](https://pnpm.io/installation)                  |
| `package.json does not exist in the current folder` | Go to the folder of the project                               |
| `packageManager in package.json must be pnpm`       | Write a value such as `pnpm@12.30.1`. Other tools do not work |
| `packageManager must hold an exact version`         | Write a version such as `12.30.1`, not `12` or `latest`       |
| `pnpm view failed`                                  | Read the message of pnpm below it, and check the connection   |
| `pnpm self-update left ...`                         | Read the output of pnpm above it: the update did not finish   |
