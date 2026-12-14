---
name: spellbook-typescript-config
description: Set up tsconfig.json, tsconfig.build.json and the tests tsconfig with the @famiglio/typescript-config presets for Node.js libraries and apps, Express, React libraries and Vite apps, Next.js, Astro, SvelteKit and Cloudflare Workers, and write code that their strict options accept. Use when the user creates or changes tsconfig*.json, chooses a preset, sets up type checks for tests, or fixes a TypeScript error caused by the strict options in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/typescript-config'
---

# spellbook TypeScript

`@famiglio/typescript-config` ships `tsconfig` presets with strict settings. Each project type has a `check/` preset to type-check the code, a `build/` preset when `tsc` builds it, and `test/` presets for the test runners.

## Steps

1. **Install** the package and TypeScript as dev dependencies:

   ```sh
   pnpm add -D @famiglio/typescript-config typescript @types/node
   ```

   The presets need TypeScript 5.5 or later, and 5.7 for `build/node-native.json`. The Node.js presets and most `test/` presets load the `node` types, so install `@types/node` too.

2. **Make the project an ES module.** The presets use `NodeNext` modules, so `package.json` needs `"type": "module"`.

3. **Choose the presets** of the project type: [references/presets.md](references/presets.md) lists them, with the extra steps for Vite, SvelteKit and Cloudflare Workers.
4. **Write the files.** For a Node.js library, copy the files of [assets/](assets/): `tsconfig.json` to type-check, `tsconfig.build.json` to build, and `tests/tsconfig.json` for the tests. For other project types and for monorepos, read [references/layouts.md](references/layouts.md).
5. **Add the scripts** to `package.json`:

   ```json
   {
     "scripts": {
       "build": "tsc -p tsconfig.build.json",
       "lint:types": "tsc -p tsconfig.json && tsc -p tests"
     }
   }
   ```

6. **Check** the types with `pnpm run lint:types`. For the errors that the strict options cause, read [references/strict-code.md](references/strict-code.md).

## Rules

- Extend only the presets of the package root, `check/`, `build/` and `test/`. Never extend the files of `presets/layers/`: they are internal.
- Never use a `test/` preset alone: list the `check/` preset of the project first, then the `test/` preset.
- After `extends`, add only what the project needs, such as `compilerOptions.paths` or more `include` entries.
- Paths in the presets resolve from the folder of the project `tsconfig.json`, not from the package.
- When you write code, follow the strict options: `.js` extensions in relative imports, `import type`, explicit types on exports, and no `enum`. See [references/strict-code.md](references/strict-code.md).

## References

| File                                        | Read it to                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| [presets.md](references/presets.md)         | Choose the presets of a project type, including Vite, SvelteKit and Workers. |
| [layouts.md](references/layouts.md)         | Lay out the `tsconfig` files of a library, an app, the tests and a monorepo. |
| [tests.md](references/tests.md)             | Choose the `test/` preset of Vitest, Jest, `node --test` or Playwright.      |
| [strict-code.md](references/strict-code.md) | Write code that the strict options accept, and fix their errors.             |
