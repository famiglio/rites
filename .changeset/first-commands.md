---
'@famiglio/rites': minor
---

First commands of `rites`, the shared scripts of the Famiglio repositories:

- `rites copyf` copies files or folders, given as paths, glob patterns or `npm:<package>/<path>` sources from installed packages, into one or more target folders, and creates the folders that are missing.
- `rites settings ruleset` shows the GitHub settings of the repository and the default branch ruleset that its workflows call for, with one required check for each job that runs on every pull request. `--write` writes `.github/rulesets/protect-default-branch.json`, and `--apply` applies the settings and the committed ruleset on GitHub. It needs the GitHub CLI and Git, and `--apply` needs admin access.
- `rites configs coderabbit --validate` checks `.coderabbit.yaml` with the CodeRabbit CLI, and `rites configs renovate --validate` checks the Renovate configuration with `renovate-config-validator --strict`.
- In a terminal, `rites` starts with a "Rites" header and colors its output: purple for normal output, green for success, orange for warnings and red for errors. Piped output stays plain, `NO_COLOR` turns the colors off, and `FORCE_COLOR` turns them on.
