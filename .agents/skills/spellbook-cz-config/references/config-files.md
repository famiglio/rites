# Ways to Write the Configuration

czg reads `cz.config.mjs` (or `.js`, `.cjs`, `.ts`) from the project root. Keep only one configuration file.

## `cz.config.mjs` (recommended)

Re-export the configuration:

```js
export { default } from '@famiglio/cz-config';
```

## Change Some Options

Spread the configuration into `definePrompt`, which checks the options:

```js
import { definePrompt } from 'czg';
import { config } from '@famiglio/cz-config';

/**
 * @type {import('czg').CommitizenGitOptions}
 */
export default definePrompt({
  ...config,
  useEmoji: true,
});
```

Put your options after `...config`, so they win.

## Exports

| Import                       | Export   | Holds                                              |
| ---------------------------- | -------- | -------------------------------------------------- |
| `@famiglio/cz-config`        | `config` | The prompt configuration, also the default export. |
| `@famiglio/cz-config/prompt` | `prompt` | The same configuration, from its own entry point.  |

See the [czg configuration reference](https://cz-git.qbb.sh/config/) for every option.

## The File Header

The configuration file is a module too, so it needs its own `@file` block:

```js
/**
 * @file czg commit prompt configuration for this project.
 * @see {@link https://cz-git.qbb.sh/config/ | czg cli config documentation}
 */
```
