# EditorConfig

The file sets `root=true`, so editors do not look for other `.editorconfig` files in the parent folders.

| Files                                         | Indentation | Max line length | Other rules                                                         |
| --------------------------------------------- | ----------- | --------------- | ------------------------------------------------------------------- |
| All files                                     | 2 spaces    |                 | UTF-8, LF, final newline, no trailing whitespace                    |
| JavaScript and TypeScript                     | 2 spaces    | 80              |                                                                     |
| Astro, Svelte and Vue                         | 2 spaces    |                 |                                                                     |
| JSON, JSON5 and JSONC                         | 2 spaces    |                 |                                                                     |
| `.*rc` files                                  | 2 spaces    |                 |                                                                     |
| YAML                                          | 2 spaces    |                 |                                                                     |
| Markdown                                      |             |                 | Trailing whitespace is kept: two trailing spaces make a line break. |
| TOML                                          | 2 spaces    | 100             |                                                                     |
| XML and SVG                                   | 2 spaces    |                 |                                                                     |
| Shell scripts (`.sh`, `.bash`, `.zsh`)        | 2 spaces    |                 |                                                                     |
| Rust                                          | 4 spaces    | 100             | rustfmt defaults.                                                   |
| Python                                        | 4 spaces    | 88              | PEP 8 and Ruff defaults.                                            |
| Go (`*.go`)                                   | Tabs (4)    |                 | `gofmt` requires hard tabs.                                         |
| `Makefile`, `GNUmakefile`, `makefile`, `*.mk` | Tabs (4)    |                 | Make requires hard tabs.                                            |

## Matching Prettier Options

| EditorConfig      | Prettier     | Value                |
| ----------------- | ------------ | -------------------- |
| `indent_size`     | `tabWidth`   | 2                    |
| `indent_style`    | `useTabs`    | spaces, `false`      |
| `max_line_length` | `printWidth` | 80, and 100 for TOML |
| `end_of_line`     | `endOfLine`  | `lf`                 |
