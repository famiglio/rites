# Configurations

| Configuration    | Import                                           | Named export    | Languages                                    |
| ---------------- | ------------------------------------------------ | --------------- | -------------------------------------------- |
| `recommended`    | `@famiglio/cspell-config/configs/recommended`    | `recommended`   | English                                      |
| `recommended-es` | `@famiglio/cspell-config/configs/recommended-es` | `recommendedEs` | English and Spanish                          |
| `recommended-it` | `@famiglio/cspell-config/configs/recommended-it` | `recommendedIt` | English and Italian                          |
| `recommended-fr` | `@famiglio/cspell-config/configs/recommended-fr` | `recommendedFr` | English and French                           |
| `recommended-de` | `@famiglio/cspell-config/configs/recommended-de` | `recommendedDe` | English and German                           |
| `polyglot`       | `@famiglio/cspell-config/configs/polyglot`       | `polyglot`      | English, Spanish, Italian, French and German |

The package root, `@famiglio/cspell-config`, gives `recommended` as its default export, and both `@famiglio/cspell-config` and `@famiglio/cspell-config/configs` export a `configs` dictionary keyed by the configuration name above (such as `configs.recommended`, `configs['recommended-it']`, and `configs.polyglot`). The dictionaries of the other languages are dependencies of the package: install nothing more.

## What Every Configuration Includes

- **Languages:** English, plus the languages of the configuration, with compound words allowed. Case is ignored.
- **Language dictionaries:** `en-gb` and `en_US`, plus `es-es`, `it-it`, `fr-fr` or `de-de`.
- **General dictionaries:** `companies`, `softwareTerms`, `misc`.
- **Programming dictionaries:** `typescript`, `node`, `php`, `go`, `python`, `powershell`, `html`, `css`, `csharp`, `latex`, `bash`, `rust`.
- **Other dictionaries:** `fonts`, `fileTypes`, `npm`.
- **Custom words:** tool names and technical terms that the dictionaries miss.
- **Dotfiles:** files and folders that start with `.` are checked too.
- **Ignores:** the shared ignores of `@famiglio/shared-spells`, and the files that Git ignores (`useGitignore`).
