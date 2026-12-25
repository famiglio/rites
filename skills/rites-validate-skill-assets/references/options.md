# Options of rites validate skill-assets

| Name           | What it does                                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `path`         | The folder of a package, or a glob pattern in quotes. The default is `packages/*`, or the current folder without a `packages/`. Repeat it for more |
| `-h`, `--help` | Shows the help                                                                                                                                     |

There is no `--fix`. It changes nothing.

It reads `package.json`, `assets/` and every `SKILL.md` in `skills/` of each package. It skips a package without a `SKILL.md`.
