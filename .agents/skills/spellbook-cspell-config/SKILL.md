---
name: spellbook-cspell-config
description: Set up CSpell with @famiglio/cspell-config and fix spelling problems - the English, Spanish, Italian, French and German configurations, the dictionaries, the project words file, ignored paths, cspell:ignore comments, and the VS Code Code Spell Checker. Use when the user creates or changes .config/cspell.yaml or cspell.config.*, adds a word, or fixes an "Unknown word" error in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/cspell-config'
---

# spellbook CSpell

`@famiglio/cspell-config` checks the spelling of code and documentation. Its configurations check English, and optionally Spanish, Italian, French and German, with dictionaries for the common programming languages and tools.

## Steps

1. **Install** the package and CSpell as dev dependencies:

   ```sh
   pnpm add -D @famiglio/cspell-config cspell
   ```

   The peer dependency is `cspell` 10.

2. **Write the configuration.** Copy [assets/cspell.yaml](assets/cspell.yaml) to `.config/cspell.yaml`, and the empty [assets/cspell/project-words.txt](assets/cspell/project-words.txt) to `.config/cspell/project-words.txt`. CSpell finds `.config/cspell.yaml` on its own.
3. **Choose the languages.** The template checks English. For another language, change the import: see [references/configurations.md](references/configurations.md). For a JavaScript configuration file instead of YAML, read [references/config-files.md](references/config-files.md).
4. **Check** the project:

   ```sh
   pnpm exec cspell --no-progress .
   ```

   The summary line says how many files were checked. Fix each unknown word as [references/fix-words.md](references/fix-words.md) explains.

## Rules

- **Fix real misspellings.** Never add a misspelled word to a dictionary.
- **Add project vocabulary** to `.config/cspell/project-words.txt`, one word per line: product names and identifiers used in several files.
- **Ignore a one-off word in its file** with a `cspell:ignore` comment, not in the dictionary.
- **Never change the spelling in test fixtures or snapshots**, and never add a word only to make the check pass.

## References

| File                                                | Read it to                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| [config-files.md](references/config-files.md)       | Write the configuration as YAML, JSON or JavaScript, and add ignored paths. |
| [configurations.md](references/configurations.md)   | Choose the languages, and see the dictionaries of each configuration.       |
| [fix-words.md](references/fix-words.md)             | Decide how to fix an unknown word, and use the CSpell commands.             |
| [troubleshooting.md](references/troubleshooting.md) | Fix files that are not checked, Git hook errors and editor differences.     |
