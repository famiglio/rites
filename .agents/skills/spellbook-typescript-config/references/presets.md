# Presets

Each project type has a `check/` preset for `tsconfig.json` and, when `tsc` builds it, a `build/` preset for `tsconfig.build.json`. Every preset extends `base.json`, which holds the shared strict settings.

| Project type                          | `tsconfig.json`                 | `tsconfig.build.json`             |
| ------------------------------------- | ------------------------------- | --------------------------------- |
| Node.js library                       | `check/node-library.json`       | `build/node-library.json`         |
| Node.js library built by tsdown, tsup | `check/node-library.json`       | `build/node-library-bundled.json` |
| Node.js app                           | `check/node-app.json`           | `build/node-app.json`             |
| Express app                           | `check/express.json`            | `build/express.json`              |
| Node.js app that runs `.ts` files     | `check/node-native.json`        | `build/node-native.json`          |
| React library                         | `check/react-library.json`      | `build/react-library.json`        |
| React app built by Vite               | See [Vite](#vite)               | None: Vite builds it.             |
| Next.js app                           | `check/nextjs.json`             | None: Next.js builds it.          |
| Astro site                            | `check/astro.json`              | None: Astro builds it.            |
| SvelteKit app                         | See [SvelteKit](#sveltekit)     | None: Vite builds it.             |
| Cloudflare Worker                     | `check/cloudflare-workers.json` | None: Wrangler builds it.         |

Write the presets with the package name: `"extends": "@famiglio/typescript-config/check/node-library.json"`.

## What the Presets Do

- `check/` presets type-check `src`, `scripts` and `*.config.ts` without writing files. `check/nextjs.json` and `check/astro.json` cover every file except `tests` and `e2e`.
- `build/node-library.json` and `build/react-library.json` compile `src` to `dist` with declarations, declaration maps and source maps. `build/node-app.json` writes JavaScript and source maps only.
- The `express.json` presets extend the `node-app.json` presets. Install `@types/express` next to `@types/node`.
- `build/node-library-bundled.json` writes nothing: it checks that the exports have the explicit types that tsdown or tsup need. Set the `tsconfig` option of the bundler to `tsconfig.build.json`.
- `check/node-native.json` allows imports with a `.ts` extension, so `node src/index.ts` runs the source. `build/node-native.json` rewrites those imports to `.js` when it compiles.

## Vite

Use three files:

- `tsconfig.json` holds only `"files": []` and the `references` to `./tsconfig.app.json` and `./tsconfig.node.json`.
- `tsconfig.app.json` extends `check/react-app.json` and adds `"types": ["vite/client"]`.
- `tsconfig.node.json` extends `check/vite-node.json`, which covers `*.config.ts` and `scripts` with the Node.js types only.

Type-check with `tsc -b`.

## SvelteKit

List the generated configuration first:

```json
{
  "extends": [
    "./.svelte-kit/tsconfig.json",
    "@famiglio/typescript-config/check/sveltekit.json"
  ]
}
```

The preset keeps the file list of SvelteKit. Check `.svelte` files with `svelte-check`.

## Astro

Check `.astro` files with `astro check`.

## Cloudflare Workers

Run `wrangler types` to write `worker-configuration.d.ts`, which the preset includes. The preset has no DOM or Node.js types; with the `nodejs_compat` flag, add `"types": ["node"]`.
