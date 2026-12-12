# Import Groups

`imports` holds patterns that sort imports into groups. `@famiglio/eslint-plugin` turns them into the groups of `eslint-plugin-simple-import-sort`.

| Key                                                                       | Matches                                               |
| ------------------------------------------------------------------------- | ----------------------------------------------------- |
| `sideEffects`                                                             | Side-effect imports, such as `import './setup.js'`.   |
| `dotenv`, `env`                                                           | Environment loaders and the `@env` alias.             |
| `builtinModules`                                                          | Node.js modules, such as `node:fs`.                   |
| `backendFrameworks`, `backendMiddlewares`                                 | Server frameworks and their middlewares.              |
| `uiFrameworks`, `reactPackages`, `fullstackFrameworks`, `reactNativeExpo` | UI and full-stack frameworks.                         |
| `stateManagement`, `dataFetching`                                         | State and data libraries.                             |
| `uiLibraries`, `cssInJs`, `icons`                                         | Component, styling and icon libraries.                |
| `testing`                                                                 | Test runners and testing libraries.                   |
| `thirdParty`                                                              | Every other package.                                  |
| `monorepo`, `internalAliases`                                             | Workspace packages and aliases such as `@/` and `~/`. |
| `assets`, `json`, `styles`                                                | Images and fonts, JSON files, and stylesheets.        |
| `relative`                                                                | Relative imports.                                     |
| `separator` (also `newline` and `nl`)                                     | An empty string: a blank line between groups.         |

## Ways to Import

```js
import { imports } from '@famiglio/shared-spells';
import { builtinModules, relative } from '@famiglio/shared-spells/imports';
```

## eslint-plugin-simple-import-sort

Each group of the rule is a list of patterns:

```js
import { imports } from '@famiglio/shared-spells';

const groups = [
  [...imports.sideEffects],
  [...imports.builtinModules],
  [...imports.thirdParty],
  [...imports.monorepo, ...imports.internalAliases],
  [...imports.relative],
];

export default [
  {
    rules: {
      'simple-import-sort/imports': ['error', { groups }],
    },
  },
];
```
