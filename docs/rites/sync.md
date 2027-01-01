# Copy files with rites sync

`rites sync` copies files and folders into one or more target folders. Use it to give the same `LICENSE` or `.editorconfig` to every package, or to copy a file out of an installed package.

To check the versions of Node.js, pnpm or an agent plugin, use [`rites sync version node`](sync-version-node.md), [`rites sync version pnpm`](sync-version-pnpm.md) or [`rites sync version plugin`](sync-version-plugin.md).

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- Commit your work. The command replaces files without asking. Run it with `--dry-run` first to see which ones.

## Usage

```sh
pnpm exec rites sync --origin <source> --dest <folder>
```

## Options

| Option                    | Required | What it does                                                     |
| ------------------------- | -------- | ---------------------------------------------------------------- |
| `-o`, `--origin <source>` | Yes      | A file, a folder, a glob pattern or an `npm:` path to copy       |
| `-d`, `--dest <folder>`   | Yes      | A folder, or a glob pattern that matches folders                 |
| `--dry-run`               | No       | Shows which files it would create or replace, and copies nothing |
| `-h`, `--help`            | No       | Shows the help                                                   |

Paths start from the current folder. To give more than one value, repeat the option or separate the values with commas. A comma inside `{a,b}` or `[a,b]` is part of the pattern.

Put glob patterns in quotes. Without them, your shell can expand the pattern before `rites` reads it.

## Examples

Copy one file into every package:

```sh
pnpm exec rites sync --origin LICENSE --dest 'packages/*'
```

See what a copy would do, without copying:

```sh
pnpm exec rites sync --origin LICENSE --dest 'packages/*' --dry-run
```

Each line starts with `Would create:` or `Would replace:`. A folder gives one line for each file in it. `Would replace:` means that the file exists, even if its content is the same.

Copy two files into two folders:

```sh
pnpm exec rites sync -o .editorconfig,.gitattributes -d packages/a,packages/b
```

Copy a file from an installed package:

```sh
pnpm exec rites sync -o npm:@famiglio/eslint-plugin/package.json -d tmp
```

An `npm:` path has the form `npm:<package>/<path>`, and the path can be a glob pattern. `rites` looks for the package from the current folder, as a Node.js import does. The file does not need to be in the `exports` of the package.

## What it changes

- It copies each source into each target folder, with the same name. A folder is copied with everything in it.
- It creates a target folder that does not exist, if you gave a path. A pattern matches only folders that exist.
- It replaces files that have the same name. It never deletes other files.
- It skips a copy of a file onto itself, or of a folder into itself.

A pattern with `**` matches every folder below, `node_modules` included. Use `packages/*` to reach only the packages.

## Exit codes

| Code | Meaning                                                                                             |
| ---- | --------------------------------------------------------------------------------------------------- |
| `0`  | It copied the files, `--dry-run` showed them, or a pattern matched nothing and it printed a warning |
| `1`  | An option is missing or wrong, or a copy failed                                                     |

## Errors

| Message                                                          | What to do                                                                    |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `--origin and --dest are required`                               | Give both options                                                             |
| `Source path does not exist`                                     | Correct the path. It starts from the current folder                           |
| `no source or target folder matched`                             | Correct the pattern, or create the target folders                             |
| `Package is not installed`                                       | Install the package, or correct its name                                      |
| `Invalid package name`                                           | Write the source as `npm:<package>/<path>`                                    |
| `Source path leaves its package`                                 | Remove the `..` that goes out of the package                                  |
| `Cannot replace a folder with a file`, or `a file with a folder` | `--dry-run` found a target of the other kind. Rename or remove one of the two |
| `Sources ... both copy to ...`                                   | Two sources have the same name. Copy them into different folders              |
