---
name: rites-validate-skills
description: Checks SKILL.md files against the Agent Skills specification and the Famiglio skills standard with the rites validate skills command, and fixes what it reports. Use when the user asks to check, lint or validate agent skills, after a change to a SKILL.md, or when this check fails in CI. Not for writing a new skill, or for testing what a skill does.
license: MIT
compatibility: Needs Node.js 26 or later, and pnpm.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Check agent skills

1. Check that the project has the command:

   ```sh
   pnpm exec rites validate skills --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/validate-skills.md) has every option, exit code and error.

2. Find where the skills are, and check them. The default folder is `skills`. For another one, add its path:

   ```sh
   git ls-files | grep 'SKILL.md$'
   pnpm exec rites validate skills .claude/skills
   ```

   Zero skills gives only a warning and the exit code 0, so read how many it checked. Skip the skills that a tool installed from another project, with `--ignore <path>`: their next update would undo your changes.

3. Each problem starts with the rule that it breaks. The [table of the rules](https://github.com/famiglio/rites/blob/main/docs/rites/validate-skills.md#rules) explains them. Correct the skill, and keep what its steps do.
   - Before you rename a skill, ask the user: people call it by that name. Rename its folder too, and correct every place that names it.
   - A `description` decides when an agent loads the skill. Write what the skill really does, and not only what the rule accepts.

4. Run the check again until it exits with 0, then show the user the difference.
