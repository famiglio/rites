---
id: secrets
title: Secrets
summary: Passwords, keys and tokens stay out of Git, logs and browser bundles, committed env files are encrypted, and a secret that leaks is revoked first.
prefix: SC
labels: [secrets, security]
skills: [encrypt-env-file, respond-to-leaked-secret]
status: draft
---

# Secrets

## Decision

Secrets live in the environment, never in the code. A project may commit
its `.env` files only when [dotenvx](https://dotenvx.com/) encrypts every
value; the private keys in `.env.keys` never enter Git. `.env.example`
documents every variable without real values. CI uses short-lived OIDC
credentials where it can, and each environment has its own secrets. A secret
that leaks is revoked and replaced first; cleaning up comes after.

## Why

A secret in Git, in a log or in a browser bundle is public: Git keeps it in
every clone and every fork, logs are copied to other systems and kept for
months, and a bundle is downloaded by every visitor. Rewriting history does
not take back what was pushed, so revoking is the only fix. Encrypted env
files keep configuration reviewable and versioned without exposing the
values. Short-lived credentials for each environment limit what one leak can
reach.

## Requirements

### Keeping them out

- **SC-1** (must not) Commit secrets or private keys: `.env` files with plain
  values, `.env.keys`, `*.pem`, `*.key`, `*.p12`, service account files or
  tokens.
- **SC-2** (must) Commit `.env.example`, with every variable and empty or
  fake values, and update it in the same change that adds, renames or
  removes a variable.
- **SC-3** (must) Commit an encrypted `.env` file only when every value is
  encrypted, with one key pair for each environment.
- **SC-4** (must not) Print decrypted values where the output is kept,
  including the transcript of an agent.
- **SC-5** (must not) Put secrets in variables that reach the browser:
  `NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*` or `REACT_APP_*`.
- **SC-6** (must not) Log `process.env`, authorization headers, cookies or
  connection strings (LG-6).
- **SC-7** (must) Use separate secrets for each environment, and prefer
  short-lived OIDC credentials to long-lived keys (CI-13).
- **SC-11** (should) Turn on secret scanning and push protection, so that
  GitHub blocks a push that holds a secret. They are free on a public
  repository, and need GitHub Advanced Security on a private one.

### When one leaks

- **SC-8** (must) When a secret was committed, pushed, logged or bundled,
  revoke and replace it at once, before any clean-up.
- **SC-9** (must not) Rewrite shared Git history or force-push to remove a
  secret without a person's approval (GC-6).
- **SC-10** (must) Ask before changing a person's global Git setup, as
  `dotenvx protect` does.

## Adopt it

- Ignore `.env`, `.env.*` except `.env.example`, `.env.keys`, `*.pem` and
  `*.key` (RB-5).
- Check the variables at startup, as the
  [runtime configuration](./runtime-configuration.md) standard says, and
  redact secrets in the logger (LG-6).
- Scan with gitleaks when it is installed.
- Agents follow the same steps as people, with the `encrypt-env-file` and
  `respond-to-leaked-secret` skills.

## Examples

`.env.example`:

```text
DATABASE_URL=postgresql://user:password@localhost:5432/app
API_KEY=
```

An encrypted `.env.production`, safe to commit:

```text
#/------------------[DOTENV_PUBLIC_KEY]-------------------/
DOTENV_PUBLIC_KEY_PRODUCTION="03f8…"
API_KEY="encrypted:BE9Y7…"
```

Breaks the standard: `NEXT_PUBLIC_STRIPE_SECRET` (SC-5),
`logger.info({ env: process.env })` (SC-6), and a force-push to remove a
pushed token before revoking it (SC-8, SC-9).

## Exceptions

Test fixtures may hold fake values that look like secrets, marked as fake.

## Related

- [Runtime configuration](./runtime-configuration.md): how the code reads
  the variables.
- [Logging](./logging.md): redaction in the logger.
- [Continuous integration](./continuous-integration.md): credentials in CI
  and in environments.
- [Repository baseline](./repository-baseline.md): what `.gitignore` holds.
