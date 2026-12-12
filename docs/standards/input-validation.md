---
id: input-validation
title: Input validation
summary: Untrusted data is checked once, where it enters the system, with strict schemas and limits, so the rest of the code can trust it.
prefix: IV
labels: [security, code]
skills: [validate-input]
status: draft
---

# Input validation

## Decision

Every input from outside the process is parsed at the boundary with a strict
runtime schema, such as Zod, that rejects unknown fields, before any other
code uses it. Sizes are limited before data is processed. Paths stay inside
their folder, commands and queries take values as parameters, and webhooks
are verified before they are parsed.

## Why

TypeScript types disappear at runtime: `JSON.parse(body) as User` checks
nothing, and the code behind it trusts data that nobody checked. One check at
the boundary is easier to review than checks scattered through the code, and
it gives one place to return a clear error. Unknown fields such as
`admin: true` are how mass-assignment bugs start. Oversized input is the
cheapest denial of service. Joined strings in a shell command, an SQL query
or a file path are how injection and path traversal happen.

## Requirements

### Parsing

- **IV-1** (must) Parse external data with a strict runtime schema. Never
  cast it.
- **IV-2** (must) Reject unknown fields at APIs and in configuration files,
  with strict objects or `additionalProperties: false`.
- **IV-3** (must) Validate every input: request bodies, query and path
  parameters, headers, cookies, webhooks, environment variables,
  command-line flags, configuration files, files from users and queue
  messages.
- **IV-4** (must) Limit the size of bodies, strings, arrays, uploads and
  pages before processing them.
- **IV-5** (should) Return validation errors as `422` Problem Details
  (EH-8, EH-9).

### Using the data

- **IV-6** (must) Resolve external paths against a trusted folder, and reject
  any result outside it.
- **IV-7** (must) Use parameterized queries, and run programs with
  `execFile` or `spawn` and an array of arguments.
- **IV-8** (must not) Run untrusted values through `exec` or `shell: true`.
- **IV-9** (must) Check webhook signatures on the raw request bytes, with a
  constant-time comparison, before parsing the payload.

## Adopt it

- Pick one schema library for the project, such as Zod, and use it at every
  boundary.
- Set the size limits in the framework too: body size, upload size, and the
  largest page a client can ask for.
- Test each boundary with wrong types, unknown fields, oversized values and
  paths with `../`.
- Agents follow the same steps as people, with the `validate-input` skill.

## Examples

```ts
import { execFile } from 'node:child_process';

import { z } from 'zod';

const uploadSchema = z.strictObject({
  fileName: z
    .string()
    .max(100)
    .regex(/^[a-z0-9][a-z0-9-]*\.png$/),
});

const { fileName } = uploadSchema.parse(input);
execFile('convert', [fileName, 'out.png']);
```

Breaks the standard: `JSON.parse(body) as User` (IV-1),
``exec(`convert ${name} out.png`)`` (IV-8), and parsing a webhook before
checking its signature (IV-9).

## Exceptions

Data that the process itself wrote and signed, such as its own session
cookie, may skip IV-2 when the signature is checked.

## Related

- [Error handling](./error-handling.md): the format of validation errors.
- [TypeScript](./typescript.md): why a cast is not a check (TS-8).
- [Testing](./testing.md): testing each boundary.
- [Runtime configuration](./runtime-configuration.md): environment variables,
  checked at startup.
