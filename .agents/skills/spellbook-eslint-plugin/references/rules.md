# What the Configurations Enforce

## JavaScript and TypeScript

| Area         | Rule                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Base rules   | The recommended rules of `@eslint/js`, `typescript-eslint` and `eslint-plugin-unicorn`.                        |
| Unused code  | Unused variables and arguments are errors, unless their name starts with `_`.                                  |
| File header  | Every module starts with a JSDoc block that has exactly one `@file` tag (`jsdoc/require-file-overview`).       |
| JSDoc        | Functions, methods and classes need a JSDoc comment with a description (warnings).                             |
| Imports      | Sorted and grouped by `eslint-plugin-simple-import-sort`, with the import groups of `@famiglio/shared-spells`. |
| File names   | kebab-case (`unicorn/filename-case`); `__tests__` folders are allowed.                                         |
| Dependencies | `eslint-plugin-node-dependencies` checks the dependencies against the supported Node.js versions.              |
| CommonJS     | `.cjs` and `.cts` files may use `require()` and `module.exports`.                                              |
| Formatting   | `eslint-plugin-prettier` runs Prettier as a rule, and turns off the rules that conflict with it.               |

Some `unicorn` rules are off because they are too strict for most projects: `null` is allowed, short names such as `props` and `e` are allowed, modules may run code when they load, and command-line tools may call `process.exit()`.

## A Module That Passes

```ts
/**
 * @file Reads the settings of the application.
 */

import { readFileSync } from 'node:fs';

/**
 * Reads a JSON settings file.
 *
 * @param file - Path of the file.
 * @returns The parsed settings.
 */
export function readSettings(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}
```

## Import Groups

`eslint --fix` sorts the imports into groups, separated by a blank line, in this order:

1. Side-effect imports and environment files
2. Node.js built-in modules (`node:fs`)
3. Frameworks and their packages (backend, UI, React, full-stack, React Native)
4. State management, data fetching, UI libraries, CSS-in-JS and icons
5. Testing libraries
6. Other third-party packages
7. Packages of the monorepo
8. Assets, JSON and styles
9. Relative imports

## Next.js

`nextjs` adds the React, React Hooks and Next.js Core Web Vitals rules, and allows camelCase dynamic route segments in file names, such as `[productId].ts`.
