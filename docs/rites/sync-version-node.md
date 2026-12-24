# Update Node.js with rites sync version node

`rites sync version node` compares the Node.js version of a project with the latest release. It reads two places in the current folder: `.nvmrc`, and `engines.node` in `package.json`.

It only checks, unless you add `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- The current folder must have a `package.json`.
- The computer must reach `https://nodejs.org`, which has the list of releases.

## Usage

```sh
pnpm exec rites sync version node [--lts] [--allow-major] [--fix] [--json]
```

## Options

| Option          | What it does                                            |
| --------------- | ------------------------------------------------------- |
| `--lts`         | Accepts only LTS releases, which get support for longer |
| `--allow-major` | Accepts a newer major version                           |
| `--fix`         | Writes the new versions. Without it, nothing changes    |
| `--json`        | Prints the result as JSON, for scripts and other tools  |
| `-h`, `--help`  | Shows the help                                          |

## Examples

Check the version, for example in CI:

```sh
pnpm exec rites sync version node --lts
```

Update to the latest LTS release of the same major version:

```sh
pnpm exec rites sync version node --lts --fix
```

Move to a newer major version. Read its release notes first:

```sh
pnpm exec rites sync version node --lts --fix --allow-major
```

## How it chooses the version

- It stays in the major version of `.nvmrc`, unless you use `--allow-major`. If a newer major version exists, it prints a warning.
- Without a `.nvmrc`, it takes the latest release of all.
- It expects the exact version in `.nvmrc`, such as `26.15.1`, and the major version in `engines.node`, such as `>=26`.

## What it changes

With `--fix`, when a version is outdated or missing:

- It writes `.nvmrc`, and creates it if it is missing.
- It writes `engines.node` in `package.json`, and keeps the other fields. The file gets an indentation of two spaces.

It does not install Node.js on your computer.

## Output for tools

With `--json`, the command prints one JSON object on the standard output, and nothing else there:

```sh
pnpm exec rites sync version node --lts --json
```

```json
{
  "tool": "node",
  "current": { ".nvmrc": "26.15.1", "engines.node": ">=26" },
  "latest": "26.16.0",
  "newerMajor": null,
  "status": "outdated",
  "fixed": false
}
```

| Field        | Value                                                                             |
| ------------ | --------------------------------------------------------------------------------- |
| `tool`       | Always `node`                                                                     |
| `current`    | What `.nvmrc` and `engines.node` had before the command ran, or `null` if missing |
| `latest`     | The version that `.nvmrc` should have, with the options that you used             |
| `newerMajor` | A newer major version, such as `28`, that needs `--allow-major`, or `null`        |
| `status`     | What the command found, before `--fix`: see below                                 |
| `fixed`      | `true` if `--fix` updated the files                                               |

The `status` is one of these:

- `ok`: both versions are right.
- `outdated`: a version is old or missing.
- `mismatch`: `engines.node` is not for the major version of `.nvmrc`, such as `>=24` with `26.15.1`. The versions can be old too.

When the exit code is `2` or `3`, there is no JSON: the message is on the standard error.

## Exit codes

| Code | Meaning                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------- |
| `0`  | The versions are up to date, or `--fix` updated them                                                           |
| `1`  | A version is outdated or missing, or the files disagree                                                        |
| `2`  | The command line is wrong, such as an unknown option                                                           |
| `3`  | The command could not check the version, such as without a `package.json` or without an answer from nodejs.org |

A newer major version alone is only a warning, and the code stays `0`.

## Errors

| Message                                             | What to do                                                   |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `Outdated:`                                         | Run the command again with `--fix`                           |
| `package.json does not exist in the current folder` | Go to the folder of the project                              |
| `.nvmrc must hold an exact version`                 | Write a version such as `26.15.1`, not `lts/*` or `26`       |
| `Node.js <major> has no LTS release`                | Remove `--lts`, or add `--allow-major` if a newer LTS exists |
| `https://nodejs.org/dist/index.json did not answer` | Check the connection, and try again                          |
| `https://nodejs.org/dist/index.json answered ...`   | Try again later: the website did not send the list           |
