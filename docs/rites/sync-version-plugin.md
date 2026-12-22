# Sync a plugin version with rites sync version plugin

`rites sync version plugin` checks that each agent plugin manifest of a project has the version of its `package.json`. Run it after the release tool changes the version in `package.json`, or in CI.

It only checks, unless you add `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- The current folder must have a `package.json` with a `version`, and at least one of these manifests:
  - `.antigravity-plugin/plugin.json`
  - `.claude-plugin/plugin.json`
  - `plugin.json`

## Usage

```sh
pnpm exec rites sync version plugin [--fix]
```

## Options

| Option         | What it does                                       |
| -------------- | -------------------------------------------------- |
| `--fix`        | Updates the manifests. Without it, nothing changes |
| `-h`, `--help` | Shows the help                                     |

## Examples

Check the manifests, for example in CI:

```sh
pnpm exec rites sync version plugin
```

Write the version of `package.json` in the manifests, after `changeset version`:

```sh
pnpm exec changeset version && pnpm exec rites sync version plugin --fix
```

## What it changes

With `--fix`, it writes `version` in each manifest that has another one. It puts `version` after `$schema` and `name`, keeps the order of the other fields, and writes the file again with two spaces of indent.

It never creates a manifest that does not exist: it prints a warning for it.

## Exit codes

| Code | Meaning                                                              |
| ---- | -------------------------------------------------------------------- |
| `0`  | Every manifest has the version, or `--fix` updated them              |
| `1`  | A manifest has another version or none, or the command could not run |

## Errors

| Message                                             | What to do                                                        |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| `Different from package.json:`                      | Run the command again with `--fix`                                |
| `package.json does not exist in the current folder` | Go to the folder of the project                                   |
| `package.json must have a version`                  | Add a `version`, such as `"1.4.0"`, to `package.json`             |
| `No plugin manifest found in the current folder`    | Go to the folder of the plugin, or add one of the manifests above |
| `Could not read <file>`                             | Correct the JSON of that file                                     |
| `<file> must hold a JSON object`                    | The file must start with `{`, and not be a list or `null`         |
