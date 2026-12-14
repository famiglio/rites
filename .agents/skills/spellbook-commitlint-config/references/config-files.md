# Ways to Write the Configuration

Commitlint reads one configuration file from the project root. Keep only one.

## `commitlint.config.mjs` (recommended)

Re-export the configuration:

```js
export { default } from '@famiglio/commitlint-config';
```

## `extends`

Name the package in `extends`. Commitlint loads it and its own `extends`:

```js
/**
 * Note that `@commitlint/types` must be installed into your devDependencies for this to work.
 *
 * @type {import('@commitlint/types').UserConfig}
 */
export default {
  extends: ['@famiglio/commitlint-config'],
};
```

The same works in `package.json`, with no other file:

```json
{
  "commitlint": {
    "extends": ["@famiglio/commitlint-config"]
  }
}
```

## Change a Rule

Spread the configuration and its rules:

```js
import { config } from '@famiglio/commitlint-config';

/**
 * Note that `@commitlint/types` must be installed into your devDependencies for this to work.
 *
 * @type {import('@commitlint/types').UserConfig}
 */
export default {
  ...config,
  rules: {
    ...config.rules,
    'body-max-line-length': [2, 'always', 120],
  },
};
```

With `extends`, add only the rules you change: Commitlint merges them over the rules of the package.

```js
/**
 * Note that `@commitlint/types` must be installed into your devDependencies for this to work.
 *
 * @type {import('@commitlint/types').UserConfig}
 */
export default {
  extends: ['@famiglio/commitlint-config'],
  rules: {
    'body-max-line-length': [2, 'always', 120],
  },
};
```

## Use the Rules or the Prompt Alone

| Import                               | Export   | Holds                                                                                     |
| ------------------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `@famiglio/commitlint-config`        | `config` | The whole configuration, also the default export.                                         |
| `@famiglio/commitlint-config/rules`  | `rules`  | The rules only.                                                                           |
| `@famiglio/commitlint-config/prompt` | `prompt` | The questions and settings of the commit prompt, the `prompt` field of the configuration. |

## The File Header

The configuration file is a module too, so it needs its own `@file` block:

```js
/**
 * @file Commitlint configuration for this project.
 * @see {@link https://commitlint.js.org/reference/configuration.html | Commitlint configuration documentation}
 */
```
