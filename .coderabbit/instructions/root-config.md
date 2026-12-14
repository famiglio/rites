---
id: root-config
name: Root Config Reviews
paths:
  - 'package.json'
  - 'pnpm-workspace.yaml'
  - '.nvmrc'
  - '.gitignore'
  - '.gitattributes'
  - '.editorconfig'
  - 'README.md'
  - 'LICENSE'
  - 'AGENTS.md'
  - 'CLAUDE.md'
  - 'GEMINI.md'
  - 'CONTRIBUTING.md'
  - 'CODE_OF_CONDUCT.md'
  - 'SECURITY.md'
---

Root configuration files set up the package and affect every change.

## Files

- `package.json` — The published package: `bin`, `files`, scripts, devDependencies, packageManager
- `pnpm-workspace.yaml` — pnpm settings: release delay, allowed builds, hoisting
- `.nvmrc` / `engines` / `packageManager` — Runtime pins (RB-4)
- `.gitignore` / `.gitattributes` — Git baseline (RB-5, RB-6, RB-7, RB-8)
- `.editorconfig` — Editor config (RB-9)
- `README.md` — Project documentation (RB-1)
- `LICENSE` — License (RB-2)
- `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` — Agent instructions (AG-1, AG-5)
- `CONTRIBUTING.md` / `CODE_OF_CONDUCT.md` / `SECURITY.md` — Community files (DOC-17)

## Rules

- **ES module CLI**: `"type": "module"`, the `rites` binary in `bin`, and only `dist/` in `files`, without `*.tsbuildinfo` (NP-2, NP-7).
- **Same scripts as every project**: the quality-check scripts, `lint:types`, `build` and `test`, named as the naming standard says (NP-5, QC-1, NM-7 to NM-13).
- **pnpm pin**: `packageManager` only, without `devEngines`, so that `npx` keeps working (famiglio/rede#234).
- **Runtime pins**: `.nvmrc` (the full Node.js version, famiglio/rede#235), `engines.node`, `packageManager` must match (RB-4, NP-1).
- **Lock files tracked**: Never ignore `pnpm-lock.yaml` (RB-6).
- **No generated files**: Never track `node_modules/`, `dist/`, `coverage/`, `*.tsbuildinfo`, `*.log`, `.DS_Store` (RB-7).
- **LF line endings**: `.gitattributes` stores text with LF, marks binary (RB-8).
- **EditorConfig**: `root = true`, from `@famiglio/ide-config` (RB-9, see `docs/standards/repository-baseline.local.md`).

## High-Risk Changes

- Changing `bin`, `files`, `engines` or `publishConfig` in `package.json`.
- Adding entries to `allowBuilds` or `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` (DP-3, DP-13).
- Changing Node.js or pnpm version pins.
- Editing `AGENTS.md` requirements or commands.
