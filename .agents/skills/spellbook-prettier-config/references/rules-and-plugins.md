# Rules, Plugins and Overrides

## Formatting Rules

| Option            | Value         |
| ----------------- | ------------- |
| `semi`            | `true`        |
| `singleQuote`     | `true`        |
| `trailingComma`   | `'all'`       |
| `printWidth`      | `80`          |
| `tabWidth`        | `2`           |
| `useTabs`         | `false`       |
| `arrowParens`     | `'always'`    |
| `endOfLine`       | `'lf'`        |
| `bracketSpacing`  | `true`        |
| `bracketSameLine` | `false`       |
| `quoteProps`      | `'as-needed'` |
| `proseWrap`       | `'preserve'`  |

`printWidth`, `tabWidth`, `useTabs` and `endOfLine` match the `.editorconfig` and the VS Code settings of `@famiglio/ide-config`. Change them in all three, or in none.

## Built-in Plugins

The recommended configuration loads these plugins, which the package installs as its own dependencies:

| Plugin                        | Formats                              |
| ----------------------------- | ------------------------------------ |
| `prettier-plugin-packagejson` | `package.json`, with its keys sorted |
| `prettier-plugin-sh`          | Shell scripts                        |
| `prettier-plugin-toml`        | TOML files                           |
| `@prettier/plugin-xml`        | XML, SVG, plist and project files    |
| `prettier-plugin-properties`  | `.properties` files                  |
| `prettier-plugin-ini`         | `.editorconfig`                      |

With pnpm, these plugins load only with the `publicHoistPattern` of the skill.

## File Overrides

| Files                                        | Options                                                   |
| -------------------------------------------- | --------------------------------------------------------- |
| `.czrc`                                      | Parsed as JSON.                                           |
| `*.jsonc`                                    | No trailing commas.                                       |
| `*.toml`                                     | `printWidth: 100`.                                        |
| SVG, XML, plist, project files and manifests | Parsed with the XML parser.                               |
| `.editorconfig`                              | Parsed with the INI parser.                               |
| `*.properties`                               | Parsed with the `dot-properties` parser.                  |
| `*.astro`, `*.svelte`                        | Their parser, in the `astro` and `svelte` configurations. |
