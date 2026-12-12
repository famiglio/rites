# Layouts

## Library

A library has three projects: one builds the source, one type-checks the source, the scripts and the configuration files, and one type-checks the tests.

| File                  | Extends                                            |
| --------------------- | -------------------------------------------------- |
| `tsconfig.build.json` | `build/node-library.json`                          |
| `tsconfig.json`       | `check/node-library.json`                          |
| `tests/tsconfig.json` | `check/node-library.json`, then `test/vitest.json` |

For a React library, use `build/react-library.json` and `check/react-library.json` instead.

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.build.json",
    "lint:types": "tsc -p tsconfig.json && tsc -p tests"
  }
}
```

Editors use the nearest `tsconfig.json`, so the source files get the settings of the project, and the test files get the settings of the tests.

## App

A Node.js app has the same layout, with `build/node-app.json` and `check/node-app.json`. It writes no declarations.

An app that a framework builds, such as Next.js, Astro, SvelteKit or Vite, has no `tsconfig.build.json`: its `tsconfig.json` extends the `check/` preset, and the framework builds it.

## Monorepo

Give each package its own `tsconfig.json`, `tsconfig.build.json` and `tests/tsconfig.json`, with the presets of its type. Each package has its own `lint:types` script, and the root runs them all, for example with `turbo run lint:types`.

Keep the root free of a `tsconfig.json` that includes the packages: each package is type-checked with its own settings.

## Add Options

Add only what the project needs after `extends`:

```json
{
  "extends": "@famiglio/typescript-config/check/node-app.json",
  "compilerOptions": {
    "paths": {
      "#lib/*": ["./src/lib/*"]
    }
  },
  "include": ["src", "scripts", "*.config.ts", "types"]
}
```

A list such as `include` or `types` replaces the one of the preset: repeat the entries of the preset that you want to keep.
