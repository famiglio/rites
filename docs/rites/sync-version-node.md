# Update Node.js with rites sync version node

`rites sync version node` compares the Node.js version of a project with the latest release. It reads two places in the current folder: `.nvmrc`, and `engines.node` in `package.json`.

It only checks, unless you add `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- The current folder must have a `package.json`.
- The computer must reach `https://nodejs.org`, which has the list of releases.

## Usage

```sh
pnpm exec rites sync version node [--lts] [--allow-major] [--fix]
```

## Options

| Option          | What it does                                            |
| --------------- | ------------------------------------------------------- |
| `--lts`         | Accepts only LTS releases, which get support for longer |
| `--allow-major` | Accepts a newer major version                           |
| `--fix`         | Writes the new versions. Without it, nothing changes    |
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

## Exit codes

| Code | Meaning                                                             |
| ---- | ------------------------------------------------------------------- |
| `0`  | The versions are up to date, or `--fix` updated them                |
| `1`  | A version is outdated or missing, or the command could not check it |

A newer major version alone is only a warning, and the code stays `0`.

## Errors

| Message                                             | What to do                                                   |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `Outdated:`                                         | Run the command again with `--fix`                           |
| `package.json does not exist in the current folder` | Go to the folder of the project                              |
| `.nvmrc must hold an exact version`                 | Write a version such as `26.15.1`, not `lts/*` or `26`       |
| `Node.js <major> has no LTS release`                | Remove `--lts`, or add `--allow-major` if a newer LTS exists |
| `https://nodejs.org/dist/index.json answered ...`   | Try again later: the website did not send the list           |
