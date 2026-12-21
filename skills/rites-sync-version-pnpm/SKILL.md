---
name: rites-sync-version-pnpm
description: Checks the pnpm version of a project, in packageManager of package.json, against the latest release, and updates it with the rites sync version pnpm command. Use when the user asks to update, bump or check pnpm in a project, when packageManager is missing or old, or when rites sync version pnpm fails. Not for updating the dependencies of the project.
license: MIT
compatibility: Needs Node.js 26 or later, and pnpm.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Update pnpm in a project

1. Check that the project has the command:

   ```sh
   pnpm exec rites sync version pnpm --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/sync-version-pnpm.md) has every option, exit code and error.

2. Check the version. This changes nothing:

   ```sh
   pnpm exec rites sync version pnpm
   ```

   If it says that the version is up to date, tell the user, and stop. If it warns about a newer major version, tell the user, but do not move to it without a yes.

3. If the user asked for the update, tell them that it also updates the pnpm of their computer, and not only the one of the project. Then run:

   ```sh
   pnpm exec rites sync version pnpm --fix
   ```

   For a newer major version, read its release notes, tell the user what breaks, and add `--allow-major` only after a yes.

4. Check that the project still installs, and read what changed:

   ```sh
   pnpm install --frozen-lockfile
   git diff --stat
   ```

   `package.json` and `pnpm-lock.yaml` belong in the same commit.

5. If the user wants to update Node.js too, use the skill `rites-sync-version-node`.
