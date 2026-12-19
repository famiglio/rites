# rites

Shared CLI scripts and automation utilities for Famiglio repositories. Reusable rituals to standardize builds, maintenance, and common workflows across projects.

> **Status:** early development. More commands come next.

## Install

`rites` needs Node.js 26 or later.

```sh
pnpm add -D @famiglio/rites
```

## Usage

```sh
pnpm exec rites --help    # show the help
pnpm exec rites --version # show the version
```

In a terminal, `rites` starts with a "Rites" header and colors its output: purple for normal output, green for success, orange for warnings and red for errors. Piped or redirected output has no header and no color. `NO_COLOR` turns the colors off, and `FORCE_COLOR` turns them on. [`.env.example`](./.env.example) lists every environment variable that `rites` reads.

### `rites configs`

Checks a configuration file in the current folder with its own validator, shows its report, and exits with 1 when the file is invalid or missing:

```sh
pnpm exec rites configs coderabbit --validate # .coderabbit.yaml
pnpm exec rites configs renovate --validate   # the Renovate configuration
```

- `coderabbit` runs `coderabbit config validate`. It needs the [CodeRabbit CLI](https://docs.coderabbit.ai/cli), with no login.
- `renovate` runs `renovate-config-validator --strict` with `pnpm dlx`, which downloads Renovate, and allows the install scripts of `core-js-pure`, `dtrace-provider`, `protobufjs` and `re2`. It needs pnpm.
- It stops with an error when the program it needs is not installed.

`--create` writes a basic `.coderabbit.yaml` in the current folder, for `coderabbit` only:

```sh
pnpm exec rites configs coderabbit --create
```

- The file uses the v3 schema and `inheritance: true`, reviews drafts, and skips lock files and build and test output.
- Its review guidelines are `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `docs/standards/*.md` and `docs/adr/*.md`.
- It never replaces a `.coderabbit.yaml` that exists: it exits with 1 and leaves the file unchanged.

### `rites fcp`

Copies each source file or folder into each target folder. Sources and targets are paths or glob patterns, relative to the current folder. Repeat `--from` (`-f`) and `--to` (`-t`) for more of them.

```sh
pnpm exec rites fcp --from LICENSE --to 'packages/*'
pnpm exec rites fcp -f .editorconfig -f .gitattributes -t packages/a -t packages/b
```

A source can also come from an installed package: `npm:<package>/<path>`, where the path can be a glob pattern. The package is found the way Node.js finds an import from the current folder, and the path does not need to be in the package's `exports`.

```sh
pnpm exec rites fcp -f npm:@famiglio/eslint-plugin/package.json -t tmp/
pnpm exec rites fcp -f 'npm:@famiglio/ide-config/vscode/*.json' -t .vscode
```

- A target folder that does not exist is created, and files already in it are replaced.
- A target pattern matches folders only.
- A source path that does not exist is an error; a pattern that matches nothing copies nothing.
- An `npm:` source whose package is not installed, or whose path leaves the package folder, is an error.
- Two sources with the same name in one target folder are an error.
- A folder is never copied into itself.
- `rites copyf`, the old name of the command, still works with the same options.

### `rites review`

Reviews the repository with the [CodeRabbit CLI](https://docs.coderabbit.ai/cli), in the current folder. The options after `--` go to `coderabbit review`:

```sh
pnpm exec rites review               # committed and uncommitted changes of tracked files
pnpm exec rites review --committed   # committed changes only
pnpm exec rites review --uncommitted # uncommitted changes of tracked files only
pnpm exec rites review --untracked   # uncommitted changes, and the files not added to Git
pnpm exec rites review --workspace   # every tracked file, changed or not
pnpm exec rites review --workspace -- --agent
```

- It shows the output of CodeRabbit, and exits with its exit code. Only one scope can be used at a time.
- It stops with an error when `git` or `coderabbit` is not installed.
- `--workspace` compares an empty commit with the tracked files, uncommitted edits included, so that CodeRabbit reads each file as a new one. It does this in a temporary Git worktree, which it removes at the end, and changes no branch, index or file. Files not added to Git are left out.
- With `--workspace`, CodeRabbit still skips the files that the `path_filters` of `.coderabbit.yaml` exclude, and the limits of your plan apply. CodeRabbit exits with 1 when it does not review every file. In a large repository, review one folder at a time, such as `rites review --workspace -- --dir src`.
- With `--workspace`, the relative paths after `--` start at the root of the repository.

### `rites settings ruleset`

Shows `.github/rulesets/protect-default-branch.json` as the workflows of the current folder call for it, and the GitHub settings that the repository does not hold in its files. `--write` writes the ruleset file, and `--apply` applies the settings on GitHub:

- Squash merges only, titled with the pull request title, and deleted branches after a merge.
- Private vulnerability reporting and Dependabot alerts.
- Secret scanning with push protection, and the CodeQL default setup, on a public repository.
- The `dependencies` and `blocked` labels.
- The ruleset in the ruleset file, which updates the ruleset that already protects the default branch, or creates it.

Run it at the root of the repository:

```sh
pnpm exec rites settings ruleset         # show the ruleset file and the settings, and change nothing
pnpm exec rites settings ruleset --write # write the ruleset file
pnpm exec rites settings ruleset --apply # apply the settings and the committed ruleset on GitHub
```

The ruleset file:

- The fixed rules protect the default branch: no deletion or force-push, pull requests merged with squash only, and a linear history. Organization and repository administrators can bypass them.
- It requires one check for each job of a workflow that runs on every pull request, with the job's `name`, or its ID when it has none. A matrix job gives one check for each combination, such as `Tests (ubuntu, 22)`, and a job that calls a workflow of `.github/workflows/` gives `caller / callee` checks.
- It leaves out, with a warning, the workflows that run only on some pull requests (filtered by `paths`, `paths-ignore`, `branches`, `branches-ignore` or `types`), and the jobs with an `if`, because a required check that does not run blocks the pull request.
- It also warns about the checks it cannot name, such as a matrix with `include` or a job that calls a workflow of another repository: add those by hand.
- `--write` keeps the order of the checks of the current file, and puts new checks last. It formats the file with the Prettier of the repository, when it has one.
- The ruleset file must match the schema: an unknown or malformed field is an error that names the field.

The settings:

- The command needs the GitHub CLI (`gh`) and Git, except with `--write`, and stops with an error when one of them is not installed.
- Without `--write` or `--apply`, it changes nothing, and warns about what would stop a real run.
- `--apply` needs admin access to the repository, a ruleset file up to date with the workflows, and a checkout on the default branch, with no change to the ruleset file and up to date with GitHub. It reads the ruleset from that commit, so administrators see each ruleset in a pull request before it is applied. Write the file with `--write`, merge it, then apply it.
- `--write` and `--apply` cannot run together.
- It refuses to overwrite a ruleset that also targets other branches, or to choose between two matching rulesets. A matching ruleset that targets every branch (`~ALL`, `refs/heads/*` or `refs/heads/**`) is the exception: it warns, and narrows that ruleset to the default branch.

### `rites skills`

Checks each `SKILL.md` against the [Agent Skills specification](https://agentskills.io/specification), and its links and references. It prints each problem as `file:line message`, and exits with 1 when a skill is invalid or no `SKILL.md` is found:

```sh
pnpm exec rites skills --validate # every skill under the current folder
pnpm exec rites skills --validate skills/ '.claude/skills/*'
pnpm exec rites skills --validate --ignore-pattern fixtures
```

- A path is a file, a folder or a glob pattern, `.` by default. Folders are searched for `SKILL.md` files, without `node_modules` and `.git`.
- The frontmatter holds only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`.
- `name` has lowercase letters, digits and single hyphens, at most 64 characters, and equals the name of its folder. `description` is not empty, and has at most 1024 characters.
- `license` and `allowed-tools` are strings, `compatibility` has 1 to 500 characters, and `metadata` maps names to strings.
- The body has at most 500 lines, and the file at most 1 MiB.
- Each relative link points to a file or folder that exists, in `SKILL.md` and in the Markdown files that it links directly. Links in code blocks and inline code, URLs, anchors and absolute paths are not checked, nor are the links of templates (`*template*.md`), which point to where the template is copied.
- Each file in the skill's `references/` folder is named in `SKILL.md`.
- `--ignore-pattern <text>` skips the files whose path contains the text.
- `--license <id>` and `--author <name>` require that every skill declares this `license` and `metadata.author`.

With `--standards <folder>`, it also checks the rules of the Famiglio documentation standard, against the standards of the folder (each `.md` file but `README.md`), as famiglio/rede's `lint-skills.ts` does:

```sh
pnpm exec rites skills --validate skills/ --standards standards --license MIT --author famiglio
```

- `description` says "Use when", and the body has a `#` title and a `## Steps` section, and a `## References` section when the skill has a `references/` folder.
- `metadata.standard` names a standard of the folder, whose `skills:` lists the skill. Each skill that a standard lists exists next to the checked skills, and names that standard.
- The block between `<!-- famiglio:requirements:start <id> -->` and `<!-- famiglio:requirements:end -->` holds the requirements of the standard, each on one line.
- Each requirement ID that the skill, or a Markdown file it links, cites, such as `RL-15`, exists when its prefix is the `prefix` of a standard.

`--sync` writes the requirement blocks instead of checking them, as rede's `sync-skills.ts` does:

```sh
pnpm exec rites skills --sync skills/ --standards standards
```

- In each skill whose `metadata.standard` names a standard of the folder, it replaces a block whose requirements differ, keeping its comment line, or adds a missing block before the first `##` heading of the body.
- It changes no other file or line, leaves up-to-date skills alone, and prints the files it changed.
- It stops when a block has a start marker and no end marker: fix that block by hand.

#### In place of rede's scripts

famiglio/rede checks its skills with `lint-skills.ts` and `sync-skills.ts`, which its `check-skills` skill ships. With `@famiglio/rites` installed, these commands do the same, and report the same problems:

| rede                                                          | rites                                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `node scripts/lint-skills.ts --license MIT --author famiglio` | `pnpm exec rites skills --validate skills/ --standards standards --license MIT --author famiglio` |
| `node scripts/sync-skills.ts`                                 | `pnpm exec rites skills --sync skills/ --standards standards`                                     |

`rites` also checks the Agent Skills specification and the links of every skill, and prints the line of each field. It writes "Copied … by `rites skills --sync`" in the blocks it adds, and keeps the comment of the blocks it replaces.

## Development

You need Node.js (the version in [`.nvmrc`](./.nvmrc)), pnpm (the version in the `packageManager` field of [`package.json`](./package.json)) and Git. `pnpm validate:configs` also needs the [CodeRabbit CLI](https://docs.coderabbit.ai/cli).

```sh
git clone https://github.com/famiglio/rites.git
cd rites
pnpm install        # install dependencies and the Git hooks
pnpm build          # compile src/ to dist/
pnpm lint+fmt:check # check the code, the types, the spelling and the formatting
pnpm lint+fmt:fix   # fix the lint problems and format every file
pnpm test           # run the tests
pnpm commit         # write a commit with the interactive prompt
```

Git hooks run ESLint, Prettier and CSpell on staged files and Commitlint on commit messages. CI runs the full lint and the tests on every pull request.

The project follows the [Famiglio standards](./docs/standards/README.md), and agents read [`AGENTS.md`](./AGENTS.md).

Read the [contributing guide](./CONTRIBUTING.md) before you open a pull request, and follow the [code of conduct](./CODE_OF_CONDUCT.md). Report vulnerabilities privately, as described in the [security policy](./SECURITY.md).

---

## License

This project is open-source software licensed under the [MIT License](./LICENSE).

- **Author & Creator**: [Davide Di Criscito](https://github.com/dcdavidev)
- **Copyright**: © 2026 Davide Di Criscito and contributors.

For full license details and permissions, see the [LICENSE](./LICENSE) file.
