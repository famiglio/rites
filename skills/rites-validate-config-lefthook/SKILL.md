---
name: rites-validate-config-lefthook
description: Checks the Lefthook configuration with the rites validate config lefthook command, and fixes what Lefthook reports. Use when the user asks to check or validate lefthook.yml, after a change to the Git hooks of Lefthook, or when this check fails in CI. Not for a commit that a hook refuses, or for adding hooks.
license: MIT
compatibility: Needs Node.js 26 or later, pnpm, Git, and Lefthook.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Check the Lefthook configuration

1. Check that the project has the command:

   ```sh
   pnpm exec rites validate config lefthook --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.
   - If `lefthook` is missing, ask the user before you add it with `pnpm add -D lefthook`.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/validate-config-lefthook.md) has every option, exit code and error.

2. Check the configuration, inside the Git repository. Lefthook finds the file, so there is no path to give:

   ```sh
   pnpm exec rites validate config lefthook
   ```

3. If it fails, read the report of `lefthook`, and correct each key that it names. Look up the right name in the [Lefthook documentation](https://lefthook.dev/configuration/), and do not guess it. If the report says that there is no configuration, ask the user if the project should have one.

4. Run the check again until it exits with 0, then show the user the difference. The check does not run the hooks, so it does not prove that their commands work.

5. To check the other tools too, use the skill `rites-validate-configs`.
