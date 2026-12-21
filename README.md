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

### `rites sync`

Copies each source file or folder into each target folder. Sources and targets are paths or glob patterns, relative to the current folder. Repeat `--origin` (`-o`) and `--dest` (`-d`) for more of them, or separate several patterns in one option with commas.

```sh
pnpm exec rites sync --origin LICENSE --dest 'packages/*'
pnpm exec rites sync -o .gitattributes,.gitignore -d .,packages/**
pnpm exec rites sync -o .editorconfig -o .gitattributes -d packages/a -d packages/b
```

A source can also come from an installed package: `npm:<package>/<path>`, where the path can be a glob pattern. The package is found the way Node.js finds an import from the current folder, and the path does not need to be in the package's `exports`.

```sh
pnpm exec rites sync -o npm:@famiglio/eslint-plugin/package.json -d tmp/
pnpm exec rites sync -o 'npm:@famiglio/ide-config/vscode/*.json' -d .vscode
```

- A target folder that does not exist is created, and files already in it are replaced.
- A target pattern matches folders only.
- A source path that does not exist is an error; a pattern that matches nothing copies nothing.
- An `npm:` source whose package is not installed, or whose path leaves the package folder, is an error.
- Two sources with the same name in one target folder are an error.
- A folder is never copied into itself.
- A comma inside braces (`{a,b}`) or brackets (`[a,b]`) stays part of the pattern.

### `rites sync version node`

Checks `.nvmrc` and `engines.node` in `package.json` of the current folder against the latest Node.js release, and exits with 1 when they are outdated. Stays in the same major unless `--allow-major` allows a newer one. `--lts` accepts only LTS releases, and `--fix` updates or creates both files.

```sh
pnpm exec rites sync version node
pnpm exec rites sync version node --lts
pnpm exec rites sync version node --lts --fix
pnpm exec rites sync version node --lts --fix --allow-major
```

### `rites sync version pnpm`

Checks `packageManager` in `package.json` against the latest pnpm release and exits with 1 when it is outdated. Stays in the same major unless `--allow-major` allows a newer one. `--fix` runs `pnpm self-update`, which also updates pnpm on the computer and can change `pnpm-lock.yaml`.

```sh
pnpm exec rites sync version pnpm
pnpm exec rites sync version pnpm --fix
pnpm exec rites sync version pnpm --fix --allow-major
```

### `rites validate config coderabbit`

Validates `.coderabbit.yaml` in the current folder, or a configuration file given as an argument, with the CodeRabbit CLI. It needs the `coderabbit` command ([install it](https://docs.coderabbit.ai/cli)).

```sh
pnpm exec rites validate config coderabbit
pnpm exec rites validate config coderabbit config/coderabbit.yml
```

### `rites validate config lefthook`

Checks the [Lefthook](https://lefthook.dev) configuration of the current folder with `lefthook validate`, and exits with 1 when it is not valid. It needs the `lefthook` command, which the project installs as a dependency.

```sh
pnpm exec rites validate config lefthook
```

### `rites validate configs`

Runs every `rites validate config <command>` in parallel, and exits with 1 when any of them fails.

```sh
pnpm exec rites validate configs
```

## Development

You need Node.js (the version in [`.nvmrc`](./.nvmrc)), pnpm (the version in the `packageManager` field of [`package.json`](./package.json)) and Git. `pnpm validate:configs` also needs the [CodeRabbit CLI](https://docs.coderabbit.ai/cli).

```sh
git clone https://github.com/famiglio/rites.git
cd rites
pnpm install               # install the dependencies
pnpm exec lefthook install # install the Git hooks
pnpm build                 # compile src/ to dist/
pnpm lint+fmt:check        # check the lint and the formatting
pnpm lint+fmt:fix          # fix the lint problems and format every file
pnpm test                  # run the tests
pnpm commit                # write a commit with the interactive prompt
```

Git hooks run ESLint, Prettier and CSpell on staged files and Commitlint on commit messages. CI runs the full lint and the tests on every pull request.

The project follows the [Famiglio standards](./docs/standards/), and agents read [`AGENTS.md`](./AGENTS.md).

Read the [contributing guide](./CONTRIBUTING.md) before you open a pull request, and follow the [code of conduct](./CODE_OF_CONDUCT.md). Report vulnerabilities privately, as described in the [security policy](./SECURITY.md).

---

## License

This project is open-source software licensed under the [MIT License](./LICENSE).

- **Author & Creator**: [Davide Di Criscito](https://github.com/dcdavidev)
- **Copyright**: © 2026 Davide Di Criscito and contributors.

For full license details and permissions, see the [LICENSE](./LICENSE) file.
