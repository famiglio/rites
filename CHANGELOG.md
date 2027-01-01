# @famiglio/rites

## 0.12.0

### Minor Changes

- [#137](https://github.com/famiglio/rites/pull/137) [`0927a7b`](https://github.com/famiglio/rites/commit/0927a7b8b1cc514206192eea9e94e298fa3abb08) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `--dry-run` to `rites sync`. It shows which files the copy would create or replace, and copies nothing.

## 0.11.0

### Minor Changes

- [#130](https://github.com/famiglio/rites/pull/130) [`1ae8a5f`](https://github.com/famiglio/rites/commit/1ae8a5fdb7eb18f7739f27fc0c05ec10f208c622) Thanks [@dcdavidev](https://github.com/dcdavidev)! - `rites` prints one short sentence about a magic rite instead of the large header, and only in a terminal. Messages start with an emoji: ✅ for success, ⚠️ for a warning, ❌ for an error and 💡 for what to do next. Normal output is no longer purple. `--json` and the exit codes are the same.

- [#132](https://github.com/famiglio/rites/pull/132) [`9df032c`](https://github.com/famiglio/rites/commit/9df032c6f95d14145a46d0c76ba998bb52b03cb2) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites validate skill-assets`. It checks that the skill of each package copies the files that the package publishes in `assets/`, and does not repeat their text.

### Patch Changes

- [#133](https://github.com/famiglio/rites/pull/133) [`2a0fdb3`](https://github.com/famiglio/rites/commit/2a0fdb3a2d26e09f1202bec4f387ce65dbc8dae1) Thanks [@dcdavidev](https://github.com/dcdavidev)! - The package is lighter: it no longer has source maps and comments in its code. The command does the same.

## 0.10.1

### Patch Changes

- [#123](https://github.com/famiglio/rites/pull/123) [`d5da768`](https://github.com/famiglio/rites/commit/d5da768e531f91559a74357718791dd1db4f057d) Thanks [@dcdavidev](https://github.com/dcdavidev)! - On Windows, `rites` accepts paths with spaces and other special characters, such as `rites validate config coderabbit "my config.yaml"`. It starts the other programs with [`cross-spawn`](https://www.npmjs.com/package/cross-spawn), a new dependency, and not through a shell.

## 0.10.0

### Minor Changes

- [#111](https://github.com/famiglio/rites/pull/111) [`a80a65f`](https://github.com/famiglio/rites/commit/a80a65ff6d2fb10cd31182be799aa78af2d5d684) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `--json` to `rites sync version node` and `rites sync version pnpm`, which prints the result as one JSON object for scripts and other tools. The two commands now have separate exit codes: `1` only for a version that is outdated, missing or different, `2` for a wrong use, such as an unknown option, and `3` when the check could not run, such as without a `package.json` or a connection. Before, all of these gave `1`.

### Patch Changes

- [#112](https://github.com/famiglio/rites/pull/112) [`b46978c`](https://github.com/famiglio/rites/commit/b46978c437c48aedf3949d863b9554bd2711c1d1) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Show a new header in a terminal, with a candle at the left of the name.

- [#113](https://github.com/famiglio/rites/pull/113) [`fa5782e`](https://github.com/famiglio/rites/commit/fa5782eb489d2b3ca26b587d605430bc7e7e2c1e) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Print the header on the standard error, so that the standard output has only the results, and remove the `figlet` dependency, which makes the install 20 MB smaller.

## 0.9.0

### Minor Changes

- [#99](https://github.com/famiglio/rites/pull/99) [`1777dc8`](https://github.com/famiglio/rites/commit/1777dc8dc213ce534322e59e0e31721845bc047b) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites sync version plugin`, which checks or updates the version of the agent plugin manifests, and `rites validate standards`, which checks the standards in `standards/` and the rules that the documents name. Each has a guide and an agent skill.

## 0.8.0

### Minor Changes

- [#90](https://github.com/famiglio/rites/pull/90) [`202cf3e`](https://github.com/famiglio/rites/commit/202cf3e5112f864d3e6aa48f6ccf764dd55f0786) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites release`, which checks that `main` has changesets on GitHub and a release workflow that you can start. `--start` starts it, waits for it, and shows the version pull request. `--workflow` names another workflow than `release-packages.yml`.

- [#87](https://github.com/famiglio/rites/pull/87) [`6fb107d`](https://github.com/famiglio/rites/commit/6fb107d8c00f322bfb5d9a502a1b7a73510caaae) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites validate skills [path ...]`, which checks each `SKILL.md` against the Agent Skills specification and the skills standard of Famiglio. It looks in `skills/` by default. `--ignore` skips a path or a regular expression, and `--include-gitignore` skips what Git ignores.

- [#74](https://github.com/famiglio/rites/pull/74) [`cd22874`](https://github.com/famiglio/rites/commit/cd22874fd81f224afc8419064bf3e8db052d3dbd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** remove the `rites configs` command. Check the CodeRabbit configuration with `rites validate config coderabbit`, and the Renovate configuration with `rites validate config renovate`.

- [#74](https://github.com/famiglio/rites/pull/74) [`cd22874`](https://github.com/famiglio/rites/commit/cd22874fd81f224afc8419064bf3e8db052d3dbd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** remove the `rites review` command. Run `coderabbit review` directly instead.

- [#74](https://github.com/famiglio/rites/pull/74) [`cd22874`](https://github.com/famiglio/rites/commit/cd22874fd81f224afc8419064bf3e8db052d3dbd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** remove the `rites settings ruleset` command. It has no replacement: write the ruleset file by hand, and apply it in the settings of the repository on GitHub.

- [#74](https://github.com/famiglio/rites/pull/74) [`cd22874`](https://github.com/famiglio/rites/commit/cd22874fd81f224afc8419064bf3e8db052d3dbd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** remove the `rites skills` command. Check the skills with `rites validate skills` instead. Its `--sync`, `--standards`, `--license` and `--author` options have no replacement.

- [#74](https://github.com/famiglio/rites/pull/74) [`cd22874`](https://github.com/famiglio/rites/commit/cd22874fd81f224afc8419064bf3e8db052d3dbd) Thanks [@dcdavidev](https://github.com/dcdavidev)! - **Breaking:** rename `rites fcp` to `rites sync`, and replace `--from`/`-f` with `--origin`/`-o` and `--to`/`-t` with `--dest`/`-d`. The old `fcp` and `copyf` command names no longer work. Each option accepts several patterns separated by commas, such as `rites sync -o .gitattributes,.gitignore -d .,packages/**`; commas inside braces (`{a,b}`) or brackets (`[a,b]`) stay part of the pattern.

- [#77](https://github.com/famiglio/rites/pull/77) [`70c45fb`](https://github.com/famiglio/rites/commit/70c45fb0442ffbd693f24e3d9e597215d3670024) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites sync version node` and `rites sync version pnpm` to check or update the Node.js and pnpm versions of the current project.

- [#78](https://github.com/famiglio/rites/pull/78) [`9c4001c`](https://github.com/famiglio/rites/commit/9c4001c384d20c73927abfb94ef3dd40f1a59cdf) Thanks [@dcdavidev](https://github.com/dcdavidev)! - Add `rites validate config coderabbit`, `rites validate config lefthook`, `rites validate config renovate` and `rites validate configs`, which runs every configuration check in parallel.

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
