# The rites command

`rites` runs the shared checks and updates of the Famiglio repositories. Each command has its own guide, which you can read alone.

## Commands

| Command                                                             | What it does                                        | Changes files       |
| ------------------------------------------------------------------- | --------------------------------------------------- | ------------------- |
| [`rites release`](release.md)                                       | Checks that a release can start, or starts it       | No                  |
| [`rites sync`](sync.md)                                             | Copies files and folders into target folders        | Without `--dry-run` |
| [`rites sync version node`](sync-version-node.md)                   | Checks the Node.js version of a project             | With `--fix`        |
| [`rites sync version plugin`](sync-version-plugin.md)               | Checks the version of the agent plugin manifests    | With `--fix`        |
| [`rites sync version pnpm`](sync-version-pnpm.md)                   | Checks the pnpm version of a project                | With `--fix`        |
| [`rites validate config coderabbit`](validate-config-coderabbit.md) | Checks the CodeRabbit configuration                 | No                  |
| [`rites validate config lefthook`](validate-config-lefthook.md)     | Checks the Lefthook configuration                   | No                  |
| [`rites validate config renovate`](validate-config-renovate.md)     | Checks the Renovate configuration                   | No                  |
| [`rites validate configs`](validate-configs.md)                     | Runs every configuration check                      | No                  |
| [`rites validate skill-assets`](validate-skill-assets.md)           | Checks that skills use the assets of their packages | No                  |
| [`rites validate skills`](validate-skills.md)                       | Checks the agent skills                             | No                  |
| [`rites validate standards`](validate-standards.md)                 | Checks the standards                                | No                  |

`rites sync version`, `rites validate` and `rites validate config` are groups. Without a command, they print their help.

## Install

You need Node.js 26 or later.

```sh
pnpm add -D @famiglio/rites
```

Then run a command from the main folder of your project:

```sh
pnpm exec rites --help
```

## Options of rites

| Option            | What it does      |
| ----------------- | ----------------- |
| `-h`, `--help`    | Shows the help    |
| `-v`, `--version` | Shows the version |

Every command has `--help` too, such as `pnpm exec rites sync --help`.

## Exit codes

| Code  | Meaning                                                 |
| ----- | ------------------------------------------------------- |
| `0`   | The command worked, or the check found no problem       |
| Not 0 | The check found a problem, or the command could not run |

`rites sync version node` and `rites sync version pnpm` tell the two apart, so that other tools can call them:

| Code | Meaning                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `0`  | There is no problem, or `--fix` solved it                                                                                             |
| `1`  | The check found a problem, such as an old version                                                                                     |
| `2`  | The command line is wrong, such as an unknown option                                                                                  |
| `3`  | The check could not run, such as without a `package.json` or without an answer from the network. The message is on the standard error |

They also have `--json`, which prints the result for tools. Each guide explains its fields.

Errors and warnings go to the standard error, and the rest goes to the standard output.

## Output

Messages start with an emoji:

| Emoji | Meaning         | Color in a terminal |
| ----- | --------------- | ------------------- |
| ✅    | Success         | Green               |
| ⚠️    | Warning         | Orange              |
| ❌    | Error           | Red                 |
| 💡    | What to do next | None                |

In a terminal, `rites` first prints one sentence about how to do a magic rite. The sentence goes to the standard error, so the standard output has only the results. When you pipe or redirect a stream, it has the emoji, but no sentence and no colors. `--json` and `--version` print only their result.

`NO_COLOR` turns the colors off, and `FORCE_COLOR` turns them on. [`.env.example`](../../.env.example) describes every environment variable that `rites` reads.
