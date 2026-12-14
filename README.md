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

### `rites copyf`

Copies each source file or folder into each target folder. Sources and targets are paths or glob patterns, relative to the current folder. Repeat `--from` (`-f`) and `--to` (`-t`) for more of them.

```sh
pnpm exec rites copyf --from LICENSE --to 'packages/*'
pnpm exec rites copyf -f .editorconfig -f .gitattributes -t packages/a -t packages/b
```

A source can also come from an installed package: `npm:<package>/<path>`, where the path can be a glob pattern. The package is found the way Node.js finds an import from the current folder, and the path does not need to be in the package's `exports`.

```sh
pnpm exec rites copyf -f npm:@famiglio/eslint-plugin/package.json -t tmp/
pnpm exec rites copyf -f 'npm:@famiglio/ide-config/vscode/*.json' -t .vscode
```

- A target folder that does not exist is created, and files already in it are replaced.
- A target pattern matches folders only.
- A source path that does not exist is an error; a pattern that matches nothing copies nothing.
- An `npm:` source whose package is not installed, or whose path leaves the package folder, is an error.
- Two sources with the same name in one target folder are an error.
- A folder is never copied into itself.

### `rites settings repo`

Shows the GitHub settings that the repository in the current folder does not hold in its files, and applies them with `--apply`:

- Squash merges only, titled with the pull request title, and deleted branches after a merge.
- Private vulnerability reporting and Dependabot alerts.
- Secret scanning with push protection, and the CodeQL default setup, on a public repository.
- The `dependencies` and `blocked` labels.
- The ruleset in `.github/rulesets/protect-default-branch.json`, which updates the ruleset that already protects the default branch, or creates it.

```sh
pnpm exec rites settings repo         # show the changes, and change nothing
pnpm exec rites settings repo --apply # apply them
```

- It needs the GitHub CLI (`gh`) and Git, and stops with an error when one of them is not installed.
- Without `--apply`, it changes nothing, and warns about what would stop a real run.
- `--apply` needs admin access to the repository, and a checkout on the default branch, with no change to the ruleset file and up to date with GitHub. It reads the ruleset from that commit.
- The ruleset file must match the schema: an unknown or malformed field is an error that names the field.
- It refuses to overwrite a ruleset that also targets other branches, or to choose between two matching rulesets. A matching ruleset that targets every branch (`~ALL`, `refs/heads/*` or `refs/heads/**`) is the exception: it warns, and narrows that ruleset to the default branch.

## Development

You need Node.js (the version in [`.nvmrc`](./.nvmrc)), pnpm (the version in the `packageManager` field of [`package.json`](./package.json)) and Git.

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
