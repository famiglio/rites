# Check the assets of skills with rites validate skill-assets

`rites validate skill-assets` checks that the skill of a package agrees with the files that the package publishes in `assets/`. Run it after you change one of the two, or in CI.

Some packages have a skill that teaches agents to copy a configuration file from the package. When the skill repeats the text of the file, or names a file that is gone, agents write old configurations.

It only checks. The text of a skill needs a person, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- Each package must keep its files in `assets/` and its skills in `skills/`.

## Usage

```sh
pnpm exec rites validate skill-assets [path ...]
```

## Arguments and options

| Name           | What it does                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `path`         | The folder of a package, or a glob pattern, inside the current folder. The default is `packages/*`, or the current folder without a `packages/` |
| `-h`, `--help` | Shows the help                                                                                                                                  |

Put glob patterns in quotes, so that your shell does not change them.

## Examples

Check every package in `packages/`:

```sh
pnpm exec rites validate skill-assets
```

Check one package:

```sh
pnpm exec rites validate skill-assets packages/theme
```

## What it checks

- `files` in `package.json` has `assets/**`, so that npm publishes the files.
- Each asset that the skill names exists. The skill names it by its path in the installed package, such as `node_modules/@acme/theme/assets/theme.json`, or `$PKG_ROOT/theme.json`.
- The skill uses each file in `assets/`.
- No code block of the skill repeats three lines in a row of an asset, or the whole text of a shorter one.

It skips a package without a `SKILL.md`, because `assets/` can then hold other files, such as images.

## What it changes

Nothing. It only reads files inside the current folder.

## Exit codes

| Code | Meaning                                                        |
| ---- | -------------------------------------------------------------- |
| `0`  | Each skill agrees with its package, or no package has a skill  |
| `1`  | A skill and its package disagree, or the command could not run |

## Errors

| Message                               | What to do                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| `does not publish assets/**`          | Add `assets/**` to `files` in the `package.json` of the package                 |
| `which does not exist`                | Correct the path in the skill, or add the file                                  |
| `The skill does not use`              | Tell the agent in the skill to copy the file, or remove the file                |
| `The skill repeats the text of`       | Remove the code block, and tell the agent to copy the file                      |
| `No package found in`                 | Go to the main folder of the project, or correct the path                       |
| `must stay inside the current folder` | The path, or a link, leads outside the folder. Run the command from that folder |
