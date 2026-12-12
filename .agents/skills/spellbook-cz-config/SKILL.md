---
name: spellbook-cz-config
description: Set up and customize the czg interactive commit prompt with @famiglio/cz-config - the config file, the commit types and workspace scopes, emoji, aliases, AI subjects and the commit script. Use when the user creates or changes cz.config.*, adds a commit alias or turns on emoji in commit messages in a project that uses the spellbook configs. Pair it with spellbook-commitlint-config, which checks the messages.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/cz-config'
---

# spellbook cz

`@famiglio/cz-config` configures [czg](https://cz-git.qbb.sh/cli/), an interactive prompt that writes Conventional Commits messages. It uses the same types and scopes as `@famiglio/commitlint-config`, so every message it writes passes Commitlint.

## Steps

1. **Install** the package and czg as dev dependencies:

   ```sh
   pnpm add -D @famiglio/cz-config czg
   ```

   The peer dependency is `czg` 1. czg needs no other prompt package, such as Commitizen.

2. **Write the configuration.** Copy [assets/cz.config.mjs](assets/cz.config.mjs) to the project root: czg finds it without flags. To change options, read [references/config-files.md](references/config-files.md) and [references/customize.md](references/customize.md).
3. **Add the script** to `package.json`:

   ```json
   {
     "scripts": {
       "commit": "czg"
     }
   }
   ```

4. **Try it:** the user runs `pnpm commit` and answers the questions.

## Rules

- **Never run the prompt from an agent:** it waits for answers. To commit from an agent, write the message yourself, following the `spellbook-commitlint-config` skill, and run `git commit -m`.
- **Keep `types`, `scopes` and `maxHeaderLength` of the package:** Commitlint rejects the types, scopes and headers that do not match them.

## References

| File                                          | Read it to                                                            |
| --------------------------------------------- | --------------------------------------------------------------------- |
| [config-files.md](references/config-files.md) | Write the configuration, change options, or import the prompt alone.  |
| [prompt.md](references/prompt.md)             | See the types, scopes, questions, alias and theme of the prompt.      |
| [customize.md](references/customize.md)       | Turn on emoji or AI, restrict scopes, skip questions and add aliases. |
