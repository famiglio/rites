---
name: spellbook-eslint-plugin
description: Set up, extend and troubleshoot ESLint flat configs with @famiglio/eslint-plugin - the recommended and nextjs configurations, the json, markdown, css and shell-bash configurations, rule overrides, ignores, monorepos, and the rules that code must follow (kebab-case file names, an @file header in every module, JSDoc, sorted imports). Use when the user creates or changes eslint.config.*, adds a rule override, or fixes ESLint errors in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/eslint-plugin'
---

# spellbook ESLint

`@famiglio/eslint-plugin` ships ESLint flat configurations for JavaScript, TypeScript, JSON, Markdown, CSS, shell scripts and Next.js. They also run Prettier as a rule.

## Steps

1. **Install** the plugin and its peer dependencies as dev dependencies:

   ```sh
   pnpm add -D @famiglio/eslint-plugin eslint typescript
   ```

   The peer dependencies are `eslint` 10 and `typescript` `>=4.8.4 <6.1.0`.

2. **Choose one configuration:** `recommended` for any project, or `nextjs` for a Next.js application. `nextjs` already holds everything in `recommended`, so never use both. See [references/configurations.md](references/configurations.md).
3. **Write the configuration.** Copy [assets/eslint.config.mjs](assets/eslint.config.mjs) to the project root. For TypeScript, subpath imports or several configurations, read [references/config-files.md](references/config-files.md).
4. **Customize it**, if the project needs it: ignores, rule overrides for some files, or a second configuration in a monorepo package. See [references/customize.md](references/customize.md).
5. **Check** the project, then fix what can be fixed:

   ```sh
   pnpm exec eslint --no-warn-ignored .
   pnpm exec eslint --no-warn-ignored --fix .
   ```

   `--no-warn-ignored` keeps ESLint quiet about ignored files passed on the command line, for example by a Git hook. If ESLint fails to load or reports problems you do not expect, read [references/troubleshooting.md](references/troubleshooting.md).

## Rules for the Code You Write

The configurations report code that does not follow these rules. Follow them when you write or change code; the full list is in [references/rules.md](references/rules.md).

- Start every JavaScript and TypeScript module with a JSDoc block that has one `@file` tag.
- Name files and folders in kebab-case.
- Write a JSDoc comment with a description on each function, method and class.
- Start unused variables and arguments with `_`.
- Let `eslint --fix` sort the imports: do not sort them by hand.

## References

| File                                                | Read it to                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| [config-files.md](references/config-files.md)       | Write the configuration as `.mjs` or `.ts`, with the plugin or a subpath. |
| [configurations.md](references/configurations.md)   | Choose between the six configurations and see the files each one lints.   |
| [customize.md](references/customize.md)             | Add ignores, override rules for some files, and set up a monorepo.        |
| [rules.md](references/rules.md)                     | Look up what the configurations enforce, and why.                         |
| [troubleshooting.md](references/troubleshooting.md) | Fix a configuration that does not load, peer warnings and editor issues.  |
