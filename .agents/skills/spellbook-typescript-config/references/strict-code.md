# Code for the Strict Options

## What `base.json` Turns On

- `target` and `lib` set to `ES2024`, with `NodeNext` modules and module resolution.
- `strict`, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature` and `noFallthroughCasesInSwitch`.
- `isolatedModules`, `isolatedDeclarations`, `verbatimModuleSyntax` and `erasableSyntaxOnly`.
- `resolveJsonModule`, `esModuleInterop` and `skipLibCheck`.

## Write Code That Passes

| Option                               | Write                                                                                                                                        |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `NodeNext`                           | Relative imports with the `.js` extension, also in `.ts` files: `import { run } from './run.js'`. With the `node-native` presets, use `.ts`. |
| `verbatimModuleSyntax`               | Types with `import type { Config } from './config.js'`.                                                                                      |
| `isolatedDeclarations`               | Explicit types on exported values, such as the return type of an exported function. Only the library `build/` presets keep it on.            |
| `noUncheckedIndexedAccess`           | A check before you use `array[0]` or `record[key]`: they can be `undefined`.                                                                 |
| `noPropertyAccessFromIndexSignature` | Brackets for record keys: `process.env['PORT']`, not `process.env.PORT`.                                                                     |
| `noImplicitReturns`                  | A `return` on every code path of a function that returns a value.                                                                            |
| `exactOptionalPropertyTypes`         | No `undefined` in an optional property, unless its type includes it.                                                                         |
| `erasableSyntaxOnly`                 | Union types and plain objects instead of `enum`, `namespace` and parameter properties.                                                       |

## Fix the Errors

| Message                                                                         | Fix                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Relative import paths need explicit file extensions`                           | Add `.js` to the relative import.                                         |
| `… with --isolatedDeclarations`                                                 | Add the type to the exported value, or type-check with a `check/` preset. |
| `This syntax is not allowed when 'erasableSyntaxOnly' is enabled`               | Replace the `enum`, the `namespace` or the parameter property.            |
| `Property '…' comes from an index signature, so it must be accessed with ['…']` | Use brackets: `obj['key']`.                                               |
| `Object is possibly 'undefined'` on an indexed access                           | Check the value first, or use `array.at(0)` and handle `undefined`.       |
| `Cannot find type definition file for 'node'`                                   | Install `@types/node` as a dev dependency.                                |
| `A top-level 'export' modifier cannot be used … in a CommonJS module`           | Add `"type": "module"` to `package.json`.                                 |
| `${configDir}` is not resolved                                                  | Upgrade TypeScript to 5.5 or later.                                       |

## VS Code

Use the TypeScript version of the project, the one that `tsc` uses, with these settings in `.vscode/settings.json`:

```jsonc
{
  "js/ts.tsdk.path": "node_modules/typescript/lib",
  "js/ts.tsdk.promptToUseWorkspaceVersion": true,
}
```

VS Code then asks whether to use the workspace version: choose **Allow**. The `next` plugin of `check/nextjs.json` works only with the workspace version.
