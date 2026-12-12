# Troubleshooting

| Problem                                             | Cause                                                                       | Fix                                                                                                     |
| --------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Cannot find package 'prettier-plugin-…'` with pnpm | pnpm does not hoist the plugins of the package.                             | Add the `publicHoistPattern` of `assets/pnpm-workspace.yaml`, then run `pnpm install`.                  |
| The keys of `package.json` are not sorted           | The plugins did not load.                                                   | Check the `publicHoistPattern`, then run `pnpm install`.                                                |
| `Cannot find package 'prettier-plugin-astro'`       | A configuration other than `recommended` needs its optional plugin.         | Install the plugin of the configuration: see `configurations.md`.                                       |
| Tailwind CSS classes are not sorted                 | `prettier-plugin-tailwindcss` is not the last plugin.                       | Combine the configurations with `mergeConfigs`, which puts it last.                                     |
| Classes are not sorted in `.astro` files            | A known limit of `prettier-plugin-tailwindcss` 0.8.1 with Astro plugin 1.x. | Nothing to do until the fix is released; the files are still formatted.                                 |
| A file is not formatted at all                      | `.prettierignore` lists it, or no parser supports it.                       | Run `pnpm exec prettier --file-info path/to/file`: it shows whether the file is ignored and its parser. |
| Two configurations seem to apply                    | The project has more than one configuration file.                           | Keep one: `prettier.config.mjs`, `prettier.config.ts`, `.prettierrc` or `package.json`.                 |
| ESLint reports Prettier problems                    | `@famiglio/eslint-plugin` runs Prettier as a rule.                          | Run `pnpm exec prettier --write <files>` or `pnpm exec eslint --fix <files>`.                           |
| VS Code formats differently from the command line   | Another formatter is the default, or the dependencies are not installed.    | Set `esbenp.prettier-vscode` as the default formatter, and run `pnpm install`.                          |

To see which configuration Prettier uses for a file:

```sh
pnpm exec prettier --find-config-path src/index.ts
```

<!-- cspell:ignore esbenp -->
