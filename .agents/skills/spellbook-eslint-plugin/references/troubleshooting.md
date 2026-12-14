# Troubleshooting

| Problem                                           | Cause                                                       | Fix                                                                            |
| ------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `eslint.config.ts` fails to load                  | ESLint needs `jiti` to load TypeScript.                     | Install `jiti`, or rename the file to `eslint.config.mjs`.                     |
| `jsdoc/require-file-overview` on every file       | The modules have no `@file` block.                          | Add a JSDoc block with one `@file` tag at the top of each module.              |
| `simple-import-sort/imports`                      | The imports are not in the order of the groups.             | Run `pnpm exec eslint --fix <file>`.                                           |
| `prettier/prettier`                               | The file is not formatted as Prettier formats it.           | Run `pnpm exec eslint --fix <file>` or `pnpm exec prettier --write <file>`.    |
| `unicorn/filename-case`                           | The file name is not kebab-case.                            | Rename the file with `git mv`, and update the imports.                         |
| A `typescript` peer dependency warning            | The installed version is outside `>=4.8.4 <6.1.0`.          | Install a `typescript` version in that range.                                  |
| Rules apply twice                                 | The configuration uses both `recommended` and `nextjs`.     | Keep only `nextjs`.                                                            |
| VS Code lints only JavaScript and TypeScript      | `eslint.validate` lists only those languages.               | Add `json`, `jsonc`, `markdown`, `css` and `shellscript` to `eslint.validate`. |
| VS Code uses the wrong configuration in a package | ESLint looks for the configuration from the workspace root. | Set `"eslint.workingDirectories": [{ "mode": "auto" }]`.                       |

To see the configuration that ESLint applies to a file:

```sh
pnpm exec eslint --print-config src/index.ts
```
