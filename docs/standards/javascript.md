---
id: javascript
title: JavaScript
summary: JavaScript and TypeScript files are ES modules with full import paths, a header that says why the file exists, and JSDoc on every public export.
prefix: JS
labels: [javascript, code, documentation]
skills: [document-source-files]
status: draft
---

# JavaScript

## Decision

Every JavaScript and TypeScript file in a Famiglio project is an ES module.
Relative imports carry their file extension, Node.js built-ins carry the
`node:` prefix, and a module does nothing when it is imported unless it is
an entry point. Every hand-written file starts with a `@file` header that
says why it exists, and every public export has a JSDoc comment. The rules
for types are in the [TypeScript](./typescript.md) standard.

## Why

ES modules are the standard that Node.js, browsers, Deno and bundlers share;
CommonJS is not. Full import paths are what Node.js resolves without a
bundler, so the same file runs everywhere. A module that acts when it is
imported cannot be tested or reused without that side effect. A header tells
a reader why a file exists before they read the code, and JSDoc shows in the
editor, at the call site, where people need it.

## Requirements

### Modules

- **JS-1** (must) Write ES modules. Never use `require()` or
  `module.exports`, except in a `.cjs` or `.cts` file that says why in its
  header.
- **JS-2** (must) End relative imports with the file extension: `.js` in
  projects that compile TypeScript with `NodeNext`, and `.ts` in projects
  that run the `.ts` files directly.
- **JS-3** (must) Import Node.js built-ins with the `node:` prefix, and
  packages by the name in `package.json`, never from a URL, `npm:` or
  `jsr:`.
- **JS-4** (should) Keep imports free of side effects. For entry points that
  can also be imported, use a guard supported by the project's declared Node.js
  range, or require Node.js 24.2 or later for `import.meta.main`.

### Documentation

- **JS-5** (must) Start each hand-written source and configuration file with
  a `/** @file … */` block that says why the file exists, with its side
  effects and the environment variables it reads when it has them.
- **JS-6** (must not) Put `@author`, `@date`, `@version` or a change log in a
  header: Git records them.
- **JS-7** (must) Update a header in the same commit as a change to the role,
  side effects or environment variables of its file.
- **JS-8** (must) Document every public export, including interface members
  and the public methods of exported classes, starting with a plain sentence
  that says what it does or is.
- **JS-9** (should) Add `@returns` for functions that return a value,
  `@example` for APIs that are not obvious, and `{@link name}` for
  references.
- **JS-10** (must) Put scoped package names in backticks in JSDoc, such as
  `` `@famiglio/eslint-plugin` ``, so they are not read as tags.
- **JS-11** (should) In a JavaScript file, give the types of public exports
  in JSDoc, and check them with `// @ts-check` or `checkJs`. TypeScript files
  never repeat their types in JSDoc (TS-9).

## Adopt it

- `@famiglio/eslint-plugin` reports CommonJS, imports without the `node:`
  prefix, missing headers and JSDoc, and unescaped package names. Set it up
  with the `spellbook-eslint-plugin` skill.
- Set `"type": "module"` in `package.json`, so `.js` files are ES modules.
- Agents follow the same steps as people, with the `document-source-files`
  skill.

## Examples

```ts
/**
 * @file Reads the port of the server from the environment, so the server
 * and its tests agree on it. Reads PORT.
 */

import { parsePort } from './parse-port.js';

/**
 * Reads the port of the server, with 3000 when PORT is not set.
 * @returns The port, between 1 and 65535.
 */
export function readPort(): number {
  return parsePort(process.env['PORT'] ?? '3000');
}
```

Breaks the standard: `const fs = require('fs')` (JS-1, JS-3),
`import { parsePort } from './parse-port'` (JS-2), and a header that says
`@author Jane` (JS-6).

## Exceptions

Files that a tool generates, such as a lock file or a build output, have no
header (JS-5).

## Related

- [TypeScript](./typescript.md): the rules for types.
- [Naming](./naming.md): the names of the files.
- [Quality checks](./quality-checks.md): ESLint, which checks these rules.
