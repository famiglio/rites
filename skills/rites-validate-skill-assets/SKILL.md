---
name: rites-validate-skill-assets
description: Checks that the skill of each package copies the files that the package publishes in assets/, and does not repeat their text, with the rites validate skill-assets command, and fixes what it reports. Use when the user asks to check if a skill and the assets of its package agree, after a change to a file in assets/ or to the skill of a package, or when this check fails in CI. Not for checking the format of a skill, or for writing a new one.
license: MIT
compatibility: Needs Node.js 26 or later, and pnpm.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Check the assets of the skills

1. Check that the project has the command:

   ```sh
   pnpm exec rites validate skill-assets --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.

2. Read [the options](references/options.md) before you run the command: they say which packages it checks.

3. Check the packages from the main folder of the project:

   ```sh
   pnpm exec rites validate skill-assets
   ```

   Each problem starts with the folder of the package.

4. Correct each problem with [the errors](references/errors.md).
   - The file in `assets/` is the source. Before you change one, ask the user: other projects copy it.
   - Do not remove an asset only to pass the check. Ask the user if you do not know who needs it.

5. Run the check again until it exits with 0, then show the user the difference.
