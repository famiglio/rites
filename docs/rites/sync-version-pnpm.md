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
pnpm exec rites sync version pnpm [--allow-major] [--fix]
```

## Options

| Option          | What it does                              |
| --------------- | ----------------------------------------- |
| `--allow-major` | Accepts a newer major version             |
| `--fix`         | Updates pnpm. Without it, nothing changes |
| `-h`, `--help`  | Shows the help                            |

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

## Exit codes

| Code | Meaning                                                               |
| ---- | --------------------------------------------------------------------- |
| `0`  | The version is up to date, or `--fix` updated it                      |
| `1`  | The version is outdated or missing, or the command could not check it |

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
