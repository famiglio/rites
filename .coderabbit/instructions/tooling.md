---
id: tooling
name: Tooling Config Reviews
paths:
  - 'eslint.config.mjs'
  - 'prettier.config.mjs'
  - '.config/cspell.yaml'
  - 'commitlint.config.mjs'
  - 'cz.config.mjs'
  - '.config/lefthook.yml'
  - 'pnpm-workspace.yaml'
  - '.github/renovate.json5'
  - 'tsconfig*.json'
  - 'tests/tsconfig.json'
---

Changes to tooling configuration affect every commit.

## Files

- `eslint.config.mjs` — ESLint flat config, from `@famiglio/eslint-plugin`
- `prettier.config.mjs` — Prettier config, from `@famiglio/prettier-config`
- `.config/cspell.yaml` — CSpell config, from `@famiglio/cspell-config`
- `commitlint.config.mjs` — Commitlint config, from `@famiglio/commitlint-config`
- `cz.config.mjs` — czg config, from `@famiglio/cz-config`
- `.config/lefthook.yml` — Lefthook hooks
- `pnpm-workspace.yaml` — pnpm settings
- `.github/renovate.json5` — Renovate config
- `tsconfig.json`, `tsconfig.build.json`, `tests/tsconfig.json` — `@famiglio/typescript-config` presets

## Rules

- **Shared configs first**: Extend `@famiglio/prettier-config`, `@famiglio/cspell-config`, `@famiglio/typescript-config` presets. Put project changes after (QC-3).
- **No TypeScript 7 for ESLint**: Use TypeScript 6 until `typescript-eslint` supports TS 7 (QC-5). Here `typescript` is the `@typescript/typescript6` alias, held below 6.1 in Renovate, and `@typescript/native` is TypeScript 7, which provides `tsc`.
- **Lock file with every manifest change**: `DP-2`. Run `pnpm install --frozen-lockfile` in CI.
- **Release delay**: Renovate waits longer than pnpm's `minimumReleaseAge`, and every exception says why and when to remove it (DP-7, DP-13).
- **Script naming**: `action[:target][:modifier]`, lowercase, `:` between parts, `-` inside (NM-7).
  - `check` reads only, fails on errors
  - `fix` changes files
  - `watch` keeps running (NM-8)
- **Lint grouping**: `lint:` for static checks, `fmt:` for formatting, `lint+fmt:check` runs both (NM-9, NM-10).
- **Hooks**: Lefthook fixes and checks only the staged files, and never skips a check (QC-11, QC-12).

## High-Risk Changes

- Adding/removing ESLint rules that change error/warning levels.
- Changing Prettier options that reformat the entire codebase.
- Modifying commitlint `type-enum` or `scope-enum`.
- Changing `allowBuilds`, `minimumReleaseAge` or `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.
- Modifying Lefthook hook stages or commands.
