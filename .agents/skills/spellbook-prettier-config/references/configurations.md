# Configurations

Each configuration is the recommended configuration plus one plugin. The plugin is an optional peer dependency: install it as a dev dependency of the project.

| Configuration      | Import name       | Install                                 | Adds                                               |
| ------------------ | ----------------- | --------------------------------------- | -------------------------------------------------- |
| `recommended`      | `recommended`     | nothing more                            | The rules and the built-in plugins                 |
| `astro`            | `astro`           | `prettier-plugin-astro`                 | `.astro` files                                     |
| `svelte`           | `svelte`          | `prettier-plugin-svelte` and `svelte` 5 | `.svelte` files                                    |
| `tailwind`         | `tailwind`        | `prettier-plugin-tailwindcss`           | Sorted Tailwind CSS classes                        |
| `sql`              | `sql`             | `prettier-plugin-sql`                   | `.sql` files, with the keyword case kept           |
| `nginx`            | `nginx`           | `prettier-plugin-nginx`                 | `nginx.conf` and `*.nginx` files                   |
| `multiline-arrays` | `multilineArrays` | `prettier-plugin-multiline-arrays`      | Arrays written across lines stay one item per line |

## Use One Configuration

Import it from its own entry point:

```js
export { default } from '@famiglio/prettier-config/configs/astro';
```

Or as a named export of the package:

```js
import { astro } from '@famiglio/prettier-config';

export default astro;
```

Both give the same object. Every configuration is also exported by `@famiglio/prettier-config/configs`.

## Combine Configurations With `mergeConfigs`

`mergeConfigs` merges configurations and options from left to right:

```js
import { astro, mergeConfigs, tailwind } from '@famiglio/prettier-config';

export default mergeConfigs(astro, tailwind, { printWidth: 100 });
```

- A later argument wins for the same option.
- Plugins and overrides are kept once, in order.
- `prettier-plugin-tailwindcss` is moved last, which that plugin requires.

Never spread two configurations or their `plugins` arrays yourself: the plugins would be listed twice, or the Tailwind CSS plugin would not be last.

## Tailwind CSS

- With Tailwind CSS 4, pass the CSS entry file as the last argument: `mergeConfigs(tailwind, { tailwindStylesheet: './src/styles.css' })`.
- `prettier-plugin-tailwindcss` 0.8.1 does not sort the classes in `.astro` files with `prettier-plugin-astro` 1.x. The fix is merged upstream but not released. Formatting `.astro` files still works.
