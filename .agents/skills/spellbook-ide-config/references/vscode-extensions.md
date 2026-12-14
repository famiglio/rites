# VS Code Extensions

## Recommended

| Extension                                                           | Used for                                               |
| ------------------------------------------------------------------- | ------------------------------------------------------ |
| `dbaeumer.vscode-eslint`                                            | ESLint problems and fixes.                             |
| `editorconfig.editorconfig`                                         | The `.editorconfig` settings.                          |
| `esbenp.prettier-vscode`                                            | Formatting with Prettier.                              |
| `streetsidesoftware.code-spell-checker`                             | Spell checking with CSpell.                            |
| `streetsidesoftware.code-spell-checker-cspell-bundled-dictionaries` | Bundled multi-language dictionaries for CSpell.        |
| `vitest.explorer`                                                   | Running, debugging, and watching Vitest tests.         |
| `typescriptteam.native-preview`                                     | TypeScript 7 (`@typescript/native`) language service.  |
| `yoavbls.pretty-ts-errors`                                          | Formatted, readable TypeScript diagnostics.            |
| `usernamehw.errorlens`                                              | Inline diagnostic messages on each line.               |
| `eamodio.gitlens`                                                   | Git blame, history, and repository inspection.         |
| `github.vscode-github-actions`                                      | GitHub Actions workflows.                              |
| `github.vscode-pull-request-github`                                 | GitHub pull requests and issues in VS Code.            |
| `vivaxy.vscode-conventional-commits`                                | Conventional Commits authoring prompt.                 |
| `joshbolduc.commitlint`                                             | Commit message checks in Source Control.               |
| `bierner.markdown-mermaid`                                          | Mermaid diagram rendering in Markdown previews.        |
| `tamasfe.even-better-toml`                                          | TOML files, such as `Cargo.toml` and `pyproject.toml`. |
| `timonwong.shellcheck`                                              | Shell scripts.                                         |
| `mrmlnc.vscode-json5`                                               | JSON5 files, such as `renovate.json5`.                 |
| `redhat.vscode-yaml`                                                | YAML files and their schemas.                          |

## Commented

`extensions.json` lists these optional language extensions as comments. Uncomment the ones the project needs:

| Extension                      | Uncomment it for                              |
| ------------------------------ | --------------------------------------------- |
| `vercel.turbo`                 | Turborepo: tasks and `turbo.json` completion. |
| `coderabbit.coderabbit-vscode` | CodeRabbit: AI code reviews in the editor.    |
| `charliermarsh.ruff`           | Python: linting and formatting with Ruff.     |
| `ms-python.python`             | Python: language support.                     |
| `ms-python.vscode-pylance`     | Python: type checking and IntelliSense.       |
| `ms-python.debugpy`            | Python: debugging.                            |
| `ms-python.vscode-python-envs` | Python: virtual environment management.       |
| `rust-lang.rust-analyzer`      | Rust: language support, rustfmt, and Clippy.  |
| `golang.go`                    | Go: language support, `gofmt`, and debugging. |

## Unwanted

| Extension                        | Why it is unwanted                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `biomejs.biome`                  | Code is linted by ESLint.                                                                         |
| `DavidAnson.vscode-markdownlint` | Markdown is linted by ESLint and formatted by Prettier.                                           |
| `foxundermoon.shell-format`      | Shell scripts are linted by ESLint + ShellCheck and formatted by Prettier (`prettier-plugin-sh`). |

<!-- cspell:ignore bierner charliermarsh coderabbit dbaeumer debugpy eamodio errorlens esbenp foxundermoon gitlens joshbolduc markdownlint mrmlnc pylance tamasfe timonwong typescriptteam usernamehw vivaxy yoavbls -->
