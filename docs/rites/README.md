# The rites command

`rites` runs the shared checks and updates of the Famiglio repositories. Each command has its own guide, which you can read alone.

## Commands

| Command                                                             | What it does                                     | Changes files |
| ------------------------------------------------------------------- | ------------------------------------------------ | ------------- |
| [`rites release`](release.md)                                       | Checks that a release can start, or starts it    | No            |
| [`rites sync`](sync.md)                                             | Copies files and folders into target folders     | Yes           |
| [`rites sync version node`](sync-version-node.md)                   | Checks the Node.js version of a project          | With `--fix`  |
| [`rites sync version plugin`](sync-version-plugin.md)               | Checks the version of the agent plugin manifests | With `--fix`  |
| [`rites sync version pnpm`](sync-version-pnpm.md)                   | Checks the pnpm version of a project             | With `--fix`  |
| [`rites validate config coderabbit`](validate-config-coderabbit.md) | Checks the CodeRabbit configuration              | No            |
| [`rites validate config lefthook`](validate-config-lefthook.md)     | Checks the Lefthook configuration                | No            |
| [`rites validate config renovate`](validate-config-renovate.md)     | Checks the Renovate configuration                | No            |
| [`rites validate configs`](validate-configs.md)                     | Runs every configuration check                   | No            |
| [`rites validate skills`](validate-skills.md)                       | Checks the agent skills                          | No            |
| [`rites validate standards`](validate-standards.md)                 | Checks the standards                             | No            |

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

Errors and warnings go to the standard error, and the rest goes to the standard output.

## Output

In a terminal, `rites` prints a "Rites" header and uses colors: purple for normal output, green for success, orange for warnings and red for errors. When you pipe or redirect the output, it has no header and no colors.

`NO_COLOR` turns the colors off, and `FORCE_COLOR` turns them on. [`.env.example`](../../.env.example) describes every environment variable that `rites` reads.
