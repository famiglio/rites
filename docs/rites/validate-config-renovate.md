# Check Renovate with rites validate config renovate

`rites validate config renovate` checks the configuration of [Renovate](https://docs.renovatebot.com/) with its own validator. Run it after you change the configuration, before you push.

It only checks. You fix the problems by hand, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need one of these:
  - `renovate-config-validator`, from the `renovate` package, in the project or in `PATH`. The check then uses that version, and warns when a newer major exists.
  - [pnpm](https://pnpm.io/installation), or `npx`, which comes with npm, and a connection to the npm registry. The rite then downloads Renovate, with `npx` only when pnpm is not installed, so the first run is slower.

## Usage

```sh
pnpm exec rites validate config renovate [file]
```

## Arguments and options

| Name           | What it does                                                                               |
| -------------- | ------------------------------------------------------------------------------------------ |
| `file`         | The file to check, inside the current folder. Without it, the rite finds the configuration |
| `-h`, `--help` | Shows the help                                                                             |

Without `file`, the rite looks in the [places that Renovate documents](https://docs.renovatebot.com/configuration-options/#locations-for-configuration-filenames), such as `renovate.json`, `.github/renovate.json5` and `.renovaterc`. It checks only the first one, as Renovate does. After the files, it looks for the `renovate` and `renovate-config` fields of `package.json`.

A shared preset, such as `default.json`, is not in that list: pass its path. With `package.json` as the file, the rite checks only those two fields.

## Examples

Check the configuration of the current folder:

```sh
pnpm exec rites validate config renovate
```

Check another file:

```sh
pnpm exec rites validate config renovate default.json
```

## What it changes

Nothing in the project. It runs `renovate-config-validator --strict --no-global`, and shows its report. `--strict` also refuses a configuration that Renovate would have to migrate, and `--no-global` reads the file as the configuration of a repository.

A download stays in the cache of pnpm or npm, and can run the install scripts of four dependencies: `core-js-pure`, `dtrace-provider`, `protobufjs` and `re2`.

## Exit codes

| Code  | Meaning                                                                                |
| ----- | -------------------------------------------------------------------------------------- |
| `0`   | The configuration is valid, or there is none                                           |
| Not 0 | The configuration is not valid (the code of the validator), or the check could not run |

## Errors

| Message                                                      | What to do                                                                                                                           |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `The Renovate configuration is not valid`                    | Fix the problems above it. If the download of Renovate failed, try again                                                             |
| `No Renovate configuration found`                            | Nothing, if you do not use Renovate. If you do, correct the name of the file, or pass its path                                       |
| `The command "npx" is not installed`                         | [Install pnpm](https://pnpm.io/installation) or [Node.js with npm](https://nodejs.org/en/download), or add `renovate` to the project |
| `The installed Renovate is outdated`                         | Update the `renovate` package. The check still runs                                                                                  |
| `Could not check whether the installed Renovate is outdated` | Nothing: the check still runs. Check the connection to the npm registry if it stays                                                  |
| `package.json has no "renovate" or "renovate-config" field`  | Pass the file that has the configuration                                                                                             |
| `Could not read package.json`                                | Correct the JSON of the file                                                                                                         |
| `is not a file that exists`                                  | Correct the path, or go to the folder that has the file                                                                              |
| `must stay inside the current folder`                        | Go to a folder that contains the file, and use a path inside it                                                                      |
| `is not safe in a shell`                                     | Rename the file: its path can have only letters, numbers and `. _ : = @ / -`                                                         |
| `Pass at most one configuration file`                        | Check one file at a time                                                                                                             |
