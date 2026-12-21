---
name: rites-sync
description: Copies files or folders into one or more folders with the rites sync command, such as the same LICENSE or .editorconfig into every package of a monorepo, or a file out of an installed npm package. Use when the user asks to copy, share or keep the same file in several packages or folders. Not for the versions of Node.js or pnpm.
license: MIT
compatibility: Needs Node.js 26 or later, and pnpm.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Copy files into folders

1. Check that the project has the command:

   ```sh
   pnpm exec rites sync --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/sync.md) has every option, exit code and error.

2. Look at what the copy can replace. The command replaces files with the same name without asking, and has no preview:

   ```sh
   git status --short
   ls -d packages/*
   ```

   - If a target has changes that are not committed, ask the user to commit them first, or to agree to lose them.
   - If a target has a file of the same name with other content, show the difference, and ask before you replace it.

3. Copy the files. Put the patterns in quotes:

   ```sh
   pnpm exec rites sync --origin LICENSE --dest 'packages/*'
   ```

   - Repeat `--origin` or `--dest` for more than one value.
   - For a file of an installed package, use `--origin npm:<package>/<path>`.
   - Use `packages/*`, and not `**`, which also matches the folders in `node_modules`.

4. Read the result with `git status --short` and `git diff`. A pattern that matches nothing gives only a warning and the exit code 0, so check that each target has the file. If a wrong file was replaced, tell the user before you restore it.

5. For the version of Node.js or pnpm, use the skill `rites-sync-version-node` or `rites-sync-version-pnpm` instead.
