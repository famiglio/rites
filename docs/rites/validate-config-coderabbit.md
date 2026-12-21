# Check CodeRabbit with rites validate config coderabbit

`rites validate config coderabbit` checks the configuration of [CodeRabbit](https://www.coderabbit.ai/) with its own command-line tool. Run it after you change `.coderabbit.yaml`, before you push.

It only checks. You fix the problems by hand, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need the [CodeRabbit CLI](https://docs.coderabbit.ai/cli), with no login. `rites` does not install it.

## Usage

```sh
pnpm exec rites validate config coderabbit [file]
```

## Arguments and options

| Name           | What it does                                                                    |
| -------------- | ------------------------------------------------------------------------------- |
| `file`         | The file to check, inside the current folder. The default is `.coderabbit.yaml` |
| `-h`, `--help` | Shows the help                                                                  |

## Examples

Check `.coderabbit.yaml` in the current folder:

```sh
pnpm exec rites validate config coderabbit
```

Check another file:

```sh
pnpm exec rites validate config coderabbit config/coderabbit.yml
```

## What it changes

Nothing. It runs `coderabbit config validate` with the path of the file, and shows its report.

## Exit codes

| Code  | Meaning                                                                                     |
| ----- | ------------------------------------------------------------------------------------------- |
| `0`   | The configuration is valid                                                                  |
| Not 0 | The configuration is not valid (the code of `coderabbit`), or the check could not run (`1`) |

## Errors

| Message                                     | What to do                                                      |
| ------------------------------------------- | --------------------------------------------------------------- |
| `The CodeRabbit configuration is not valid` | Fix the problems that `coderabbit` lists above it               |
| `The command "coderabbit" is not installed` | [Install the CodeRabbit CLI](https://docs.coderabbit.ai/cli)    |
| `is not a file that exists`                 | Correct the path, or go to the folder that has the file         |
| `must stay inside the current folder`       | Go to a folder that contains the file, and use a path inside it |
| `Pass at most one configuration file`       | Check one file at a time                                        |
