# rites Agent Skills

[Agent skills](https://agentskills.io) that teach coding agents, such as Claude Code, Codex and Cursor, how to use the commands of `rites`. Each skill runs one command, reads its report, and fixes what it finds.

The steps are in `SKILL.md`, and link to the files in `references/` when the agent needs them: the options before it runs the command, and the errors when it fails. People read the [guides of the commands](../docs/rites/README.md) instead.

## Skills

| Skill                                                                           | Command                                                                           | Use it to                                          |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------- |
| [`rites-release`](rites-release/SKILL.md)                                       | [`rites release`](../docs/rites/release.md)                                       | Check that a release can start, and start it       |
| [`rites-sync`](rites-sync/SKILL.md)                                             | [`rites sync`](../docs/rites/sync.md)                                             | Copy files into several folders                    |
| [`rites-sync-version-node`](rites-sync-version-node/SKILL.md)                   | [`rites sync version node`](../docs/rites/sync-version-node.md)                   | Update the Node.js version of a project            |
| [`rites-sync-version-plugin`](rites-sync-version-plugin/SKILL.md)               | [`rites sync version plugin`](../docs/rites/sync-version-plugin.md)               | Sync the version of an agent plugin                |
| [`rites-sync-version-pnpm`](rites-sync-version-pnpm/SKILL.md)                   | [`rites sync version pnpm`](../docs/rites/sync-version-pnpm.md)                   | Update the pnpm version of a project               |
| [`rites-validate-config-coderabbit`](rites-validate-config-coderabbit/SKILL.md) | [`rites validate config coderabbit`](../docs/rites/validate-config-coderabbit.md) | Check and fix the CodeRabbit configuration         |
| [`rites-validate-config-lefthook`](rites-validate-config-lefthook/SKILL.md)     | [`rites validate config lefthook`](../docs/rites/validate-config-lefthook.md)     | Check and fix the Lefthook configuration           |
| [`rites-validate-config-renovate`](rites-validate-config-renovate/SKILL.md)     | [`rites validate config renovate`](../docs/rites/validate-config-renovate.md)     | Check and fix the Renovate configuration           |
| [`rites-validate-configs`](rites-validate-configs/SKILL.md)                     | [`rites validate configs`](../docs/rites/validate-configs.md)                     | Check all three configurations at once             |
| [`rites-validate-skill-assets`](rites-validate-skill-assets/SKILL.md)           | [`rites validate skill-assets`](../docs/rites/validate-skill-assets.md)           | Check that skills use the assets of their packages |
| [`rites-validate-skills`](rites-validate-skills/SKILL.md)                       | [`rites validate skills`](../docs/rites/validate-skills.md)                       | Check and fix agent skills                         |
| [`rites-validate-standards`](rites-validate-standards/SKILL.md)                 | [`rites validate standards`](../docs/rites/validate-standards.md)                 | Check and fix the standards                        |

## Install

Install them in a project with the [`skills`](https://github.com/vercel-labs/skills) command:

```sh
# Every skill
npx skills add famiglio/rites

# One skill
npx skills add famiglio/rites --skill rites-validate-skills
```

The project also needs the command itself: `pnpm add -D @famiglio/rites`.

## Usage

Agents load a skill when the request matches its description. You can also name it, such as _"Check my skills with `rites-validate-skills`."_
