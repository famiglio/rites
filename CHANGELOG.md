# @famiglio/rites

## 0.7.0

### Minor Changes

- [#58](https://github.com/famiglio/rites/pull/58) [`b04a419`](https://github.com/famiglio/rites/commit/b04a4197cb53d8e56f1a227626d7c95ad73fb8ee) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** replace `rites workspace review` with `rites review`, which runs `coderabbit review`. `--committed`, `--uncommitted` and `--untracked` choose the changes to review, and `--workspace` reviews every tracked file, also the files that did not change since the root commit, which `rites workspace review` skipped. To migrate, run `rites review --workspace` instead of `rites workspace review`.

## 0.6.0

### Minor Changes

- [#55](https://github.com/famiglio/rites/pull/55) [`95d8683`](https://github.com/famiglio/rites/commit/95d86834cd2c14bb63ad5b2ce9a8d24ee5926759) Thanks [@dcdavidev](https://github.com/dcdavidev)! - `rites configs coderabbit --create` writes a basic `.coderabbit.yaml` in the current folder, with the project's standards as review guidelines. It never replaces an existing file.

## 0.5.0

### Minor Changes

- [#52](https://github.com/famiglio/rites/pull/52) [`9d0f31c`](https://github.com/famiglio/rites/commit/9d0f31cb54983001794e50658685326133be77fd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - `rites copyf` is now `rites fcp`, with the same options. `rites copyf` still works as an alias, so scripts that call it need no change.

## 0.4.0

### Minor Changes

- [#49](https://github.com/famiglio/rites/pull/49) [`55e1d91`](https://github.com/famiglio/rites/commit/55e1d91b85b9a0e5afc2693f3637b6d37337a81a) Thanks [@dcdavidev](https://github.com/dcdavidev)! - New `rites workspace review [-- <options>]`: reviews the whole repository with the CodeRabbit CLI, as famiglio/spellbook's `review-workspace.ts` does. It finds the root commit of `HEAD`, runs `coderabbit review --base-commit <root>` with the options after `--`, and exits with the exit code of `coderabbit`.

## 0.3.0

### Minor Changes

- [#46](https://github.com/famiglio/rites/pull/46) [`95c7236`](https://github.com/famiglio/rites/commit/95c723682987eaaac75ccb91941074e122383368) Thanks [@dcdavidev](https://github.com/dcdavidev)! - `rites skills --validate` also checks the links of each skill: every relative link in `SKILL.md`, and in the Markdown files it links directly, must point to a file that exists, and every file in `references/` must be named in `SKILL.md`. Links in code, URLs, anchors, absolute paths and templates (`*template*.md`) are not checked. Problems now print as `file:line message`, with the line of the field or the link, so that editors can jump to them.

- [#46](https://github.com/famiglio/rites/pull/46) [`95c7236`](https://github.com/famiglio/rites/commit/95c723682987eaaac75ccb91941074e122383368) Thanks [@dcdavidev](https://github.com/dcdavidev)! - `rites skills --validate` has three new options. `--license <id>` and `--author <name>` require that every skill declares this `license` and `metadata.author`. `--standards <folder>` also checks the rules of the Famiglio documentation standard against the standards of the folder, as famiglio/rede's `lint-skills.ts` does: a description that says "Use when", a `#` title, `## Steps` and `## References` sections, a `metadata.standard` whose standard lists the skill back, the requirement block of that standard, and the requirement IDs that the skill and its linked files cite.

- [#46](https://github.com/famiglio/rites/pull/46) [`95c7236`](https://github.com/famiglio/rites/commit/95c723682987eaaac75ccb91941074e122383368) Thanks [@dcdavidev](https://github.com/dcdavidev)! - New `rites skills --sync --standards <folder> [path ...]`: writes into each skill whose `metadata.standard` names a standard of the folder the requirement block of that standard, when it is missing or differs, as famiglio/rede's `sync-skills.ts` does. It changes only those blocks, and prints the files it changed. `rites skills --validate --standards` now names this command to fix a block.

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
