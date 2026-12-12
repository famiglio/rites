# Ways to Write the Configuration

Prettier finds its configuration in the project root. Choose one of these files; never keep two, because Prettier uses only the first it finds.

## `prettier.config.mjs` (recommended)

Re-export the recommended configuration from its own entry point:

```js
export { default } from '@famiglio/prettier-config/configs/recommended';
```

To use another configuration, change the last part of the path, for example `configs/astro`. The package root gives the same recommended configuration, in a shorter form:

```js
export { default } from '@famiglio/prettier-config';
```

## `prettier.config.ts`

Prettier loads TypeScript configurations on Node.js versions that strip types (22.6 and later). Type the object with `Config`:

```ts
import type { Config } from 'prettier';
import recommended from '@famiglio/prettier-config/configs/recommended';

const config: Config = {
  ...recommended,
};

export default config;
```

## The `prettier` Field of `package.json`

Name the package as a string, with no other file:

```json
{
  "prettier": "@famiglio/prettier-config"
}
```

A string can only name the configuration: it cannot change an option. To change one, use `prettier.config.mjs`.

## `.prettierrc`

A `.prettierrc` file can also hold the package name, as a JSON string:

```json
"@famiglio/prettier-config"
```

Prefer `prettier.config.mjs`: it can import, merge and change the configuration, and editors resolve it the same way.

## Change Some Options

Spread the configuration and set the options after it:

```js
import recommended from '@famiglio/prettier-config/configs/recommended';

/**
 * @type {import('prettier').Config}
 */
export default {
  ...recommended,
  printWidth: 100,
};
```

To change the options of a configuration that has plugins, such as `tailwind`, use `mergeConfigs` instead of a spread: it keeps the plugins in the right order. See [configurations.md](configurations.md).

## Add an Override for Some Files

Keep the overrides of the package, and add yours after them:

```js
import recommended from '@famiglio/prettier-config/configs/recommended';

/**
 * @type {import('prettier').Config}
 */
export default {
  ...recommended,
  overrides: [
    ...(recommended.overrides ?? []),
    { files: '*.md', options: { proseWrap: 'always' } },
  ],
};
```

## Use the `mergeConfigs` utility function

You can easily merge configs with the convenient utility function `mergeConfigs exported from the `@famiglio/prettier-config` package.

```javascript
import spellbook, {
  mergeConfigs,
  overrides,
  plugins,
} from '@famiglio/prettier-config';

/**
 * @type {import('prettier').Config}
 */
export default mergeConfigs(spellbook, {
  plugins: [plugins.astro],
  overrides: [overrides.astro],
});
```

## The File Header

The configuration file is a module too, so it needs its own `@file` block:

```js
/**
 * @file Prettier configuration for this project.
 * @see {@link https://prettier.io/docs/configuration | Prettier config documentation}
 */
```
