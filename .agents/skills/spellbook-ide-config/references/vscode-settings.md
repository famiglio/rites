# VS Code Settings

| Group                     | What it does                                                                                                                                                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editor                    | 2-space indentation, LF, UTF-8, a final newline, and no trailing whitespace, as in `.editorconfig`. Rulers at 80, 88, and 100.                                                                                                                       |
| Prettier                  | The default formatter, on save, only when the project has a Prettier configuration (`prettier.requireConfig`). Also formats `.editorconfig`, `.gitconfig*`, `.properties`, `.json5`, shell, TOML, XML, and SVG files.                                |
| ESLint                    | Fixes on save, for JavaScript, TypeScript, JSON, JSONC, JSON5, Markdown, CSS, and shell files, with the `eslint.config.*` of each package of a monorepo. TypeScript does not organize imports, so it does not undo the import order of ESLint.       |
| TypeScript                | Uses `node_modules/@typescript/native` (TypeScript 7 with `typescriptteam.native-preview`). Projects on TypeScript 6 only should point `js/ts.tsdk.path` to `node_modules/typescript/lib`. Auto-imports use `.js`, single quotes, and `import type`. |
| CSpell                    | Loads `.config/cspell.yaml`, the configuration of the `cspell` command.                                                                                                                                                                              |
| Package manager           | pnpm.                                                                                                                                                                                                                                                |
| Git                       | The commit message box warns past 72 characters in the subject and 100 in a line, the limits of Commitlint.                                                                                                                                          |
| Markdown                  | Word wrap. Trailing spaces are kept: two of them make a line break.                                                                                                                                                                                  |
| Rust, Python, Go, TOML    | `rustfmt` with Clippy, Ruff with Pylance in `standard` mode, `golang.go` (`gofmt` and organize imports on save), and Prettier for TOML at 100 characters.                                                                                            |
| Tab labels & associations | Shows package/skill names for `packages/*` and `skills/*`, routes for Next.js App Router files, and maps `.czrc`, `.editorconfig`, `.gitconfig*`, and `.prettierignore`.                                                                             |
| Search, watcher, excludes | Hides Python bytecode caches and leaves out `node_modules`, `.turbo`, `dist`, `coverage`, `.vitest`, `.next`, `.vercel`, `target`, virtual environments, caches, and lock files.                                                                     |

## Adapt to the Project

| When                                                       | Change                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------- |
| The CSpell configuration is not `.config/cspell.yaml`      | `cSpell.import`                                                     |
| The project uses TypeScript 6 without `@typescript/native` | `js/ts.tsdk.path` (`node_modules/typescript/lib`)                   |
| The project uses npm, Yarn or Bun                          | `npm.packageManager`                                                |
| The project has no Prettier configuration                  | Nothing: `prettier.requireConfig` turns the formatter off.          |
| The project uses another line length                       | `editor.rulers`, with the Prettier `printWidth` and `.editorconfig` |

## Merge by Hand

The files are JSONC: they can hold comments and trailing commas. When the script lists missing settings, copy each one from `node_modules/@famiglio/ide-config/vscode/settings.json` with its comment, into the group of the same name.
