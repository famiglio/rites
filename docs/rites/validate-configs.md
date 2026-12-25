# Check every configuration with rites validate configs

`rites validate configs` runs every `rites validate config` command at the same time, and fails when one of them fails. Use it as a single check in CI, or before you push.

It runs these checks:

- [`rites validate config coderabbit`](validate-config-coderabbit.md)
- [`rites validate config lefthook`](validate-config-lefthook.md)
- [`rites validate config renovate`](validate-config-renovate.md)

You cannot leave one out. If your project does not use CodeRabbit or Lefthook, run their commands one by one.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need the tools of every check: the [CodeRabbit CLI](https://docs.coderabbit.ai/cli), Git, `lefthook` (`pnpm add -D lefthook`), and [what the Renovate check needs](validate-config-renovate.md#before-you-start), if the project uses Renovate.
- The current folder must be in a Git repository, and have `.coderabbit.yaml` and the configuration of Lefthook. Without a Renovate configuration, that check only warns.

## Usage

```sh
pnpm exec rites validate configs
```

## Options

| Option         | What it does   |
| -------------- | -------------- |
| `-h`, `--help` | Shows the help |

## Example

```sh
pnpm exec rites validate configs
```

When everything is valid, the last line is:

```text
✅ All 3 configuration checks passed.
```

## What it changes

Nothing in the project. Every check only reads the files.

## Exit codes

| Code | Meaning                                     |
| ---- | ------------------------------------------- |
| `0`  | Every check passed                          |
| `1`  | At least one check failed, or could not run |

One failed check does not stop the others.

## Errors

| Message                                        | What to do                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| `1 of 3 configuration checks failed: lefthook` | Read the report above it, then run the command of that tool alone |
| `coderabbit: The command ... is not installed` | Install the tool, or run only the check of the tool that you use  |
