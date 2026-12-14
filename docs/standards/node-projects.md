---
id: node-projects
title: Node.js projects
summary: Every Node.js project pins Node.js and pnpm, uses the spellbook configurations and strict TypeScript, and has the same scripts, so anyone can move between projects.
prefix: NP
labels: [code, typescript, tooling]
skills: [bootstrap-node-project]
status: draft
---

# Node.js projects

## Decision

Every Famiglio Node.js project pins its Node.js version in `.nvmrc` and its
pnpm version in `packageManager`, is an ES module, and is written in strict
TypeScript from the `@famiglio/typescript-config` presets. The spellbook
configurations give it ESLint, Prettier, CSpell, EditorConfig, Commitlint,
czg and VS Code settings, and Lefthook runs the Git hooks. Tests run with
Vitest, and the scripts have the same names in every project.

## Why

When every project uses the same tools and script names, people and agents
move between projects without learning a new setup, and CI runs the same
commands everywhere. Shared configurations get their updates from one
package, where copied files drift. Strict TypeScript and checks from the
first commit catch problems while they are cheap. Separate TypeScript
configurations for the source, the build and the tests keep test types out
of the source and test files out of the build.

## Requirements

- **NP-1** (must) Pin Node.js in `.nvmrc` and `engines`, and pnpm in
  `packageManager` (RB-4).
- **NP-2** (must) Set `"type": "module"`; mark an app `"private": true`; and
  mark a command-line tool `"private": true` unless it is intended for
  publication.
- **NP-3** (must) Set up the shared configurations from the spellbook
  packages, instead of copying configuration files from another project
  (QC-3).
- **NP-4** (must) Extend a `@famiglio/typescript-config` preset: a `check/`
  preset in `tsconfig.json`, a `build/` preset in `tsconfig.build.json` for a
  project that compiles, and a `check/` preset followed by one `test/` preset
  in `tests/tsconfig.json` (TS-1).
- **NP-5** (must) Have the scripts of the quality checks (QC-1), `lint:types`,
  and `build` when the project builds, named as the [naming](./naming.md)
  standard says.
- **NP-6** (must) Test with Vitest, in `tests/` (TT-6, TT-7).
- **NP-7** (should) For a library, declare `exports`, `files`, `license` and
  `repository` in `package.json` from the start.

## Adopt it

- Set up the tools with the `spellbook-*` skills, and the Git hooks with
  Lefthook, as the [quality checks](./quality-checks.md) standard says.
- A project with several packages also follows the
  [monorepos](./monorepos.md) standard.
- Agents follow the same steps as people, with the `bootstrap-node-project`
  skill.

| Script           | Runs                               |
| ---------------- | ---------------------------------- |
| `lint:check`     | ESLint, CSpell and `lint:types`    |
| `lint:fix`       | ESLint fixes                       |
| `lint:types`     | `tsc`                              |
| `fmt:check`      | Prettier `--check`                 |
| `fmt:fix`        | Prettier `--write`                 |
| `lint+fmt:check` | `lint:check`, then `fmt:check`     |
| `test`           | `vitest run`                       |
| `build`          | The build, for a library or an app |

## Examples

`package.json` of a library:

```json
{
  "name": "@scope/my-package",
  "version": "0.0.0",
  "description": "One sentence about what it does.",
  "type": "module",
  "license": "MIT",
  "engines": { "node": ">=24" },
  "packageManager": "pnpm@12.26.0",
  "exports": "./dist/index.js",
  "files": ["dist"]
}
```

`tests/tsconfig.json`:

```json
{
  "extends": [
    "@famiglio/typescript-config/check/node-library.json",
    "@famiglio/typescript-config/test/vitest.json"
  ]
}
```

Breaks the standard: a `check`, `verify` or `ci` script for the same checks
(NP-5), `.eslintrc` copied from another project (NP-3), and a `test/` preset
used alone, without the strict settings (NP-4).

## Exceptions

A project that cannot use ES modules, such as a plugin for a CommonJS host,
says so in its README (JS-1).

## Related

- [JavaScript](./javascript.md) and [TypeScript](./typescript.md): how the
  code is written.
- [Quality checks](./quality-checks.md): the checks and the hooks.
- [Dependencies](./dependencies.md): pnpm and the lock file.
- [Monorepos](./monorepos.md): a workspace of several packages.
