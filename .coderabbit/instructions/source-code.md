---
id: source-code
name: Source code
paths:
  - 'src/**'
---

`src/` holds the `rites` command-line tool, in TypeScript. Check it against
`docs/standards/javascript.md`, `docs/standards/typescript.md`,
`docs/standards/error-handling.md`, `docs/standards/input-validation.md` and
`docs/standards/runtime-configuration.md`:

- ES modules, relative imports with the `.js` extension, and Node.js built-ins
  with the `node:` prefix (JS-1, JS-2, JS-3).
- Every file starts with an `@file` header that says why it exists, and every
  export has JSDoc without repeating the types (JS-5, JS-8, TS-9).
- Exported functions have an explicit return type; no `any`, no `enum`, and
  types are imported with `import type` (TS-3, TS-4, TS-5, TS-7).
- `src/index.ts` is the binary: it keeps the shebang, exports nothing, catches
  the top-level error, writes a clear message to `stderr` and sets
  `process.exitCode = 1` instead of calling `process.exit` (EH-6).
- Errors are `Error` objects that keep their cause, and a caught value is
  narrowed from `unknown` (EH-1, EH-2, EH-3). No empty `catch` (EH-4).
- Arguments, files and environment variables are untrusted: parse them with a
  strict schema, resolve paths against a trusted folder, and never pass them
  to a shell (IV-1, IV-6, IV-7, IV-8). Read `process.env` in one module and
  stop at startup when a value is missing (RC-3, RC-4).
- No secret, token or full environment in the output (SC-6, LG-6).
