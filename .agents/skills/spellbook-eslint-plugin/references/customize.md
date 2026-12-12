# Customize the Configuration

Put your changes after the configuration: a later object wins for the same files.

## Ignore Files

The configurations already skip build outputs, caches, lock files and tool folders, from the shared ignores of `@famiglio/shared-spells`. Add the paths of the project with `globalIgnores`:

```js
import { defineConfig, globalIgnores } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([
  globalIgnores(['generated/**', 'fixtures/**']),
  famiglio.configs.recommended,
]);
```

## Override Rules for Some Files

Limit an override with `files`, so it does not turn a rule off everywhere:

```js
export default defineConfig([
  famiglio.configs.recommended,
  {
    files: ['scripts/**/*.ts'],
    rules: {
      'jsdoc/require-jsdoc': 'off',
    },
  },
]);
```

Turn a rule off only when the code cannot follow it, and write a comment that says why.

## Parse Other Files as JSON With Comments

```js
export default defineConfig([
  famiglio.configs.recommended,
  {
    files: ['config/*.json'],
    language: 'json/jsonc',
  },
]);
```

## Monorepo

Put one `eslint.config.*` in the workspace root, with `recommended`: it lints every package. Add a configuration file in a package only when that package needs another configuration, for example a Next.js application in `apps/web`:

```js
// apps/web/eslint.config.mjs
import { defineConfig } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([famiglio.configs.nextjs]);
```

ESLint uses the configuration file closest to each linted file. In VS Code, `"eslint.workingDirectories": [{ "mode": "auto" }]` finds it for each package.
