# @famiglio/rites

## 0.2.0

### Minor Changes

- [#39](https://github.com/famiglio/rites/pull/39) [`c3ec55f`](https://github.com/famiglio/rites/commit/c3ec55faaf46b080a99a2f99d1edf1d834a71058) Thanks [@dcdavidev](https://github.com/dcdavidev)! - New `rites skills --validate [path ...]` command: checks each `SKILL.md` against the Agent Skills specification — the frontmatter fields, a `name` that matches its folder, a `description` of at most 1024 characters, and a body of at most 500 lines — and exits with 1 when a skill is invalid or none is found. Paths are files, folders or glob patterns, `.` by default; folders are searched without `node_modules` and `.git`, and `--ignore-pattern <text>` skips the matching files.

## 0.1.0

### Minor Changes

- [#34](https://github.com/famiglio/rites/pull/34) [`5598144`](https://github.com/famiglio/rites/commit/559814491d57c9396a7d7c76b0709c2ab40c9654) Thanks [@dcdavidev](https://github.com/dcdavidev)! - First commands of `rites`, the shared scripts of the Famiglio repositories:
  
  - `rites copyf` copies files or folders, given as paths, glob patterns or `npm:<package>/<path>` sources from installed packages, into one or more target folders, and creates the folders that are missing.
  - `rites settings ruleset` shows the GitHub settings of the repository and the default branch ruleset that its workflows call for, with one required check for each job that runs on every pull request. `--write` writes `.github/rulesets/protect-default-branch.json`, and `--apply` applies the settings and the committed ruleset on GitHub. It needs the GitHub CLI and Git, and `--apply` needs admin access.
  - `rites configs coderabbit --validate` checks `.coderabbit.yaml` with the CodeRabbit CLI, and `rites configs renovate --validate` checks the Renovate configuration with `renovate-config-validator --strict`.
  - In a terminal, `rites` starts with a "Rites" header and colors its output: purple for normal output, green for success, orange for warnings and red for errors. Piped output stays plain, `NO_COLOR` turns the colors off, and `FORCE_COLOR` turns them on.
