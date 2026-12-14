---
id: runtime-configuration
title: Runtime configuration
summary: The same build runs everywhere, and one module reads, validates and freezes the environment variables at startup.
prefix: RC
labels: [code, security]
skills: [configure-runtime-settings]
status: draft
---

# Runtime configuration

## Decision

As [The Twelve-Factor App](https://12factor.net/config) says, the same build
runs in every environment, and only the environment variables change. One
configuration module reads `process.env`, parses and validates every value at
startup, and exports a frozen, typed object that the rest of the code
imports. The app stops at startup when a value is missing or wrong, and every
variable is documented in `.env.example`.

## Why

A build that holds environment-specific URLs or flags must be rebuilt for
each environment, and what was tested is not what runs. Code that reads
`process.env` everywhere fails at the first request that needs a missing
value, sometimes hours after a deploy; one module that checks everything at
startup fails at once, with a clear message. A default for a secret turns a
missing secret into a silent use of a development key. Branching on the name
of the environment hides behavior that should be a setting.

## Requirements

- **RC-1** (must) Build once, and configure each environment with
  environment variables. Never put environment-specific URLs or flags in the
  build.
- **RC-2** (must not) Branch on the name of the environment, such as
  `if (env === 'production')`. Add a setting for the behavior instead.
- **RC-3** (must) Read `process.env` in one configuration module, parse and
  validate the values at startup (IV-1), and export a frozen, typed object.
- **RC-4** (must) Stop at startup when a value is missing or malformed, with
  a message that names the key and the problem, never the value of a secret.
- **RC-5** (must not) Give a secret a default. Defaults are fine for harmless
  settings, such as `PORT=3000` or `LOG_LEVEL=info`.
- **RC-6** (must) Parse flags into numbers and booleans, not strings such as
  `"yes"`.
- **RC-7** (must) Document every variable in `.env.example`, without real
  values (SC-2).

## Adopt it

- Validate many settings with the schema library of the project, as the
  [input validation](./input-validation.md) standard says.
- Keep secrets out of Git, as the [secrets](./secrets.md) standard says.
- Agents follow the same steps as people, with the
  `configure-runtime-settings` skill.

## Examples

`src/config.ts`:

```ts
/**
 * @file Reads and checks the settings of the server at startup. Reads PORT
 * and DATABASE_URL.
 */

/** The settings of the server. */
export interface Config {
  readonly port: number;
  readonly databaseUrl: string;
}

const port = Number(process.env['PORT'] ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) throw new Error('DATABASE_URL is missing');
let databaseProtocol: string;
try {
  databaseProtocol = new URL(databaseUrl).protocol;
} catch {
  throw new Error('DATABASE_URL is not a valid URL');
}
if (
  !['postgres:', 'postgresql:', 'mysql:', 'sqlite:'].includes(databaseProtocol)
) {
  throw new Error('DATABASE_URL must be a supported database URL');
}

export const config: Config = Object.freeze({ port, databaseUrl });
```

Breaks the standard: `process.env.API_KEY ?? 'dev-key'` (RC-5),
`process.env.FEATURE === 'yes'` in a handler (RC-3, RC-6), and
`if (process.env.NODE_ENV === 'production')` around a feature (RC-2).

## Exceptions

- Tests may set variables before they import the configuration module.
- Build tools that inline public variables, such as `NEXT_PUBLIC_*`, follow
  the framework, and never inline secrets (SC-5).

## Related

- [Secrets](./secrets.md): where the secret values live.
- [Input validation](./input-validation.md): environment variables are
  input (IV-3).
- [JavaScript](./javascript.md): the header names the variables a file reads
  (JS-5).
