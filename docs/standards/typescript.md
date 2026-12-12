---
id: typescript
title: TypeScript
summary: TypeScript is strict and erasable, with explicit types on every public export, so it runs without a build and publishes to npm and JSR.
prefix: TS
labels: [typescript, code]
skills: []
status: draft
---

# TypeScript

## Decision

Famiglio TypeScript is written under the strict settings of
`@famiglio/typescript-config`: `verbatimModuleSyntax`,
`isolatedDeclarations`, `erasableSyntaxOnly` and
`exactOptionalPropertyTypes`. Every public export has an explicit type, so
the same source publishes to npm and to JSR, and only erasable syntax is
used, so Node.js runs the files without a build. The rules that apply to
JavaScript too, such as modules, imports and JSDoc, are in the
[JavaScript](./javascript.md) standard.

## Why

Erasable syntax runs in Node.js without a build, and explicit public types
let tools emit declarations without a full type check, which is what JSR
requires and what makes builds fast. `any` turns the type checker off where
it is needed most, and `unknown` keeps it on. Types already live in
TypeScript, so comments that repeat them only drift. Shared presets keep the
strict settings the same in every project.

## Requirements

### Configuration

- **TS-1** (must) Extend a `@famiglio/typescript-config` preset, and keep its
  strict settings.
- **TS-2** (must not) Change compiler options outside the task.

### Types

- **TS-3** (must) Import types with `import type`, or an inline `type`.
- **TS-4** (must) Give every exported function an explicit return type, and
  every exported constant and class property an explicit type, unless it is
  a simple literal.
- **TS-5** (must) Use union types and `as const` objects instead of `enum`,
  `namespace` and parameter properties.
- **TS-6** (must) Leave an optional property out instead of setting it to
  `undefined`.
- **TS-7** (must not) Use `any`. Use `unknown`, and narrow it.
- **TS-8** (should not) Silence the type checker with `as`, `!` or
  `@ts-expect-error`. Narrow the value instead, and when there is no other
  way, write why in a comment.
- **TS-9** (must not) Repeat the types in JSDoc: write
  `@param from The first port`, not `@param {number} from`.

### Exports

- **TS-10** (must) Export values one by one, with their types, never by
  destructuring, and declare all the properties of an object in its type.
- **TS-11** (must not) Use `declare global`, `declare module` or
  `export as namespace` in a published module.

## Adopt it

- Set up the tsconfig files with the `spellbook-typescript-config` skill.
  Library presets turn on `isolatedDeclarations`, which finds the missing
  public types.
- Run `tsc` from the `lint:types` script, which `lint:check` runs.
- Install TypeScript 7 next to TypeScript 6 while `typescript-eslint` does
  not support it (QC-5).
- Publishing to JSR adds `jsr.json`, with `license` and `exports` pointing to
  the `.ts` sources.

## Examples

```ts
/** The result of reading a configuration file. */
export type ReadResult = { kind: 'found'; text: string } | { kind: 'missing' };

export const MODES = ['check', 'fix'] as const;

/** A mode of the lint scripts. */
export type Mode = (typeof MODES)[number];
```

Breaks the standard: `enum Mode { Check, Fix }` (TS-5),
`function parse(input: any)` (TS-7), and `{ timeout: undefined }` for an
optional property (TS-6).

## Exceptions

A `.d.ts` file that types a package without its own types may use
`declare module` (TS-11), when it is not published.

## Related

- [JavaScript](./javascript.md): modules, imports, headers and JSDoc.
- [Quality checks](./quality-checks.md): the type check in `lint:check`.
- [Releases](./releases.md): publishing to npm and JSR.
