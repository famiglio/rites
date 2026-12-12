# Ways to Write the Configuration

ESLint reads one flat configuration file from the project root: `eslint.config.mjs`, `eslint.config.js`, `eslint.config.cjs` or `eslint.config.ts`. Keep only one.

## `eslint.config.mjs` (recommended)

Import the plugin and use one of its configurations:

```js
import { defineConfig } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([famiglio.configs.recommended]);
```

`defineConfig` flattens the nested arrays of the configurations, and checks the shape of the objects you add.

## Import a Configuration From Its Subpath

`recommended` and `nextjs` have their own entry points:

```js
import { defineConfig } from 'eslint/config';
import recommended from '@famiglio/eslint-plugin/configs/recommended';

/**
 * @type {import('eslint').Linter.Config[]}
 */
export default defineConfig([recommended]);
```

Every configuration is also exported by `@famiglio/eslint-plugin/configs`, as the `configs` object:

```js
import { configs } from '@famiglio/eslint-plugin/configs';

/**
 * @type {import('eslint').Linter.Config[]}
 */
export default defineConfig([configs.recommended]);
```

The three forms give the same objects. Use the plugin import when you also need `famiglio.meta`, and a subpath when you want the shortest import.

## `eslint.config.ts`

ESLint needs `jiti` to load a TypeScript configuration. Install it as a dev dependency:

```sh
pnpm add -D jiti
```

```ts
import { defineConfig } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([famiglio.configs.recommended]);
```

Without `jiti`, use `eslint.config.mjs`: the content is the same.

## The File Header

The configuration file is a module too, so it needs its own `@file` block:

```js
/**
 * @file ESLint flat configuration for this project.
 * @see {@link https://eslint.org/docs/latest/use/configure/ | ESLint documentation}
 */
```
