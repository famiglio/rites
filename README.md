# rites

![famiglio/rites: an orange phoenix inside a rune circle, next to the name rites and the words "Reusable rituals for builds, maintenance, and workflows."](./assets/banner.png)

Shared CLI scripts and automation utilities for Famiglio repositories. Reusable rituals to standardize builds, maintenance, and common workflows across projects.

> **Status:** early development. More commands come next.

## Contents

- [Install](#install)
- [Usage](#usage)
- [Agent skills](#agent-skills)
- [Development](#development)
- [License](#license)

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

| Command                                                                          | What it does                                               |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [`rites release`](./docs/rites/release.md)                                       | Checks that a release can start, or starts it              |
| [`rites sync`](./docs/rites/sync.md)                                             | Copies files and folders into target folders               |
| [`rites sync version node`](./docs/rites/sync-version-node.md)                   | Checks or updates the Node.js version                      |
| [`rites sync version plugin`](./docs/rites/sync-version-plugin.md)               | Checks or updates the version of the agent plugin          |
| [`rites sync version pnpm`](./docs/rites/sync-version-pnpm.md)                   | Checks or updates the pnpm version                         |
| [`rites validate config coderabbit`](./docs/rites/validate-config-coderabbit.md) | Checks the CodeRabbit configuration                        |
| [`rites validate config lefthook`](./docs/rites/validate-config-lefthook.md)     | Checks the Lefthook configuration                          |
| [`rites validate config renovate`](./docs/rites/validate-config-renovate.md)     | Checks the Renovate configuration                          |
| [`rites validate configs`](./docs/rites/validate-configs.md)                     | Runs every configuration check                             |
| [`rites validate skill-assets`](./docs/rites/validate-skill-assets.md)           | Checks that skills use the assets of their packages        |
| [`rites validate skills`](./docs/rites/validate-skills.md)                       | Checks the agent skills                                    |
| [`rites validate standards`](./docs/rites/validate-standards.md)                 | Checks the standards and the rules that the documents name |

Each command has its own guide. [The rites command](./docs/rites/README.md) explains the exit codes, the colors and the environment variables.

## Agent skills

Coding agents can learn to use these commands with the [rites agent skills](./skills/README.md):

```sh
npx skills add famiglio/rites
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
- **Copyright**: © 2026 Famiglio.

For full license details and permissions, see the [LICENSE](./LICENSE) file.
