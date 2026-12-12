---
name: spellbook-prettier-config
description: Set up, extend and troubleshoot Prettier with @famiglio/prettier-config - the formatting rules, the plugins for package.json, shell, TOML, XML, .properties and .editorconfig files, the astro, svelte, tailwind, sql, nginx and multiline-arrays configurations, mergeConfigs, the pnpm publicHoistPattern, and .prettierignore. Use when the user creates or changes prettier.config.*, adds a Prettier plugin, or asks why a file is not formatted in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/prettier-config'
---

# spellbook Prettier

`@famiglio/prettier-config` sets the Prettier formatting rules and installs plugins for `package.json`, shell scripts, TOML, XML, `.properties` and `.editorconfig` files. It also has configurations for Astro, Svelte, Tailwind CSS, SQL and nginx.

## Steps

1. **Install** the package and Prettier as dev dependencies:

   ```sh
   pnpm add -D @famiglio/prettier-config prettier
   ```

2. **With pnpm, hoist the plugins.** pnpm does not hoist the dependencies of a package, so Prettier cannot find the plugins that this package installs. Add the `publicHoistPattern` of [assets/pnpm-workspace.yaml](assets/pnpm-workspace.yaml) to the `pnpm-workspace.yaml` of the project root, then run `pnpm install`. npm, Yarn and Bun need no change.
3. **Write the configuration.** Copy [assets/prettier.config.mjs](assets/prettier.config.mjs) to the project root. For the other ways to write it, such as TypeScript, the `prettier` field of `package.json`, or changed options, read [references/config-files.md](references/config-files.md).
4. **Add a framework or tool**, if the project uses Astro, Svelte, Tailwind CSS, SQL or nginx: read [references/configurations.md](references/configurations.md). Combine several with `mergeConfigs`, never by spreading `plugins` arrays.
5. **Write `.prettierignore`** with the shared ignore patterns: run [scripts/write-prettierignore.mjs](scripts/write-prettierignore.mjs) from the project root, then add the project paths before the lines that start with `!`. See [references/prettierignore.md](references/prettierignore.md).
6. **Check** that Prettier loads the configuration and formats the project:

   ```sh
   pnpm exec prettier --ignore-unknown --check .
   ```

   `--ignore-unknown` skips the files that no parser or plugin supports. If the command fails to load a plugin, or a file is not formatted as expected, read [references/troubleshooting.md](references/troubleshooting.md).

## Rules

- Keep `printWidth`, `tabWidth` and `endOfLine` unless the user asks: the `.editorconfig` and the VS Code settings of `@famiglio/ide-config` use the same values. The values are listed in [references/rules-and-plugins.md](references/rules-and-plugins.md).
- Never add a plugin after `prettier-plugin-tailwindcss`: it must be the last one, and `mergeConfigs` puts it there.
- Format Prisma schemas with `prisma format`, not with a Prettier plugin.
- In a project that also uses `@famiglio/eslint-plugin`, ESLint runs Prettier as a rule, so `eslint --fix` formats the files that ESLint lints.

## References

| File                                                    | Read it to                                                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------- |
| [config-files.md](references/config-files.md)           | Write the configuration as `.mjs`, `.ts`, `package.json` or `.prettierrc`.  |
| [configurations.md](references/configurations.md)       | Use and combine the astro, svelte, tailwind, sql, nginx and arrays configs. |
| [rules-and-plugins.md](references/rules-and-plugins.md) | Look up the formatting options, the plugins and the file overrides.         |
| [prettierignore.md](references/prettierignore.md)       | Write and update `.prettierignore` with the shared patterns.                |
| [troubleshooting.md](references/troubleshooting.md)     | Fix plugins that do not load, unsorted classes, and editor differences.     |
