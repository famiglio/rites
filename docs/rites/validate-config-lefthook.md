# Check Lefthook with rites validate config lefthook

`rites validate config lefthook` checks the configuration of [Lefthook](https://lefthook.dev/), which runs the Git hooks. Run it after you change `lefthook.yml`.

It only checks. You fix the problems by hand, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need Git, and the current folder must be in a Git repository.
- You need `lefthook`. `rites` does not install it: add it to the project with `pnpm add -D lefthook`.

## Usage

```sh
pnpm exec rites validate config lefthook
```

## Options

| Option         | What it does   |
| -------------- | -------------- |
| `-h`, `--help` | Shows the help |

There is no option for the file. Lefthook looks for its usual names, such as `lefthook.yml`, `.lefthook.yml` and `.config/lefthook.yml`.

## Example

```sh
pnpm exec rites validate config lefthook
```

## What it changes

Nothing. It runs `lefthook validate`, and shows its report. It does not install or run the hooks.

## Exit codes

| Code  | Meaning                                                                                              |
| ----- | ---------------------------------------------------------------------------------------------------- |
| `0`   | The configuration is valid                                                                           |
| Not 0 | The configuration is missing or not valid (the code of `lefthook`), or the check could not run (`1`) |

## Errors

| Message                                                         | What to do                                                |
| --------------------------------------------------------------- | --------------------------------------------------------- |
| `Fix the errors above`                                          | Fix the problems that `lefthook` lists above it           |
| `No config files with names`                                    | Create `lefthook.yml`, or go to the folder of the project |
| `The command "lefthook" is not installed`                       | Run `pnpm add -D lefthook`, and use `pnpm exec rites`     |
| `Lefthook can check its configuration only in a Git repository` | Go to the folder of the project, or run `git init`        |
