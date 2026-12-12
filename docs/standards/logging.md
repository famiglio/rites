---
id: logging
title: Logging
summary: Services log one JSON object per line, with static messages, consistent fields and no secrets, so logs can be searched and followed across services.
prefix: LG
labels: [code, security]
skills: [add-structured-logs]
status: draft
---

# Logging

## Decision

Services log through one configured logger, such as pino, as one JSON object
per line on `stdout`. Every line has an ISO 8601 UTC `time`, a `level` name,
a static `message`, the `service`, and the `trace_id` of the request when
there is one. Values go in fields, errors are logged as objects, and secrets
and personal data are redacted in the configuration of the logger.
Command-line tools write for people instead.

## Why

Text logs can be read but not queried: to find every failed order of one
customer, the values must be fields, and the message must be the same for
every event of a kind. A trace ID follows one request across services.
Logging an error as an object keeps its type, stack and cause, which a string
throws away. Logs are copied to many systems and kept for months, so a
password or a token in a log is a leak; redacting in the configuration
catches what a call site forgets.

## Requirements

- **LG-1** (must) In services, log through one logger as one JSON object per
  line on `stdout`. Never use `console.log`.
- **LG-2** (must) Write on each line an ISO 8601 UTC `time`, a `level`, a
  static `message`, the `service`, and the `trace_id` when there is one, with
  the same field names in every service.
- **LG-3** (must) Keep the message static, and put the values in fields:
  `logger.info({ orderId, durationMs }, 'order created')`.
- **LG-4** (must) Use the levels consistently: `debug` for diagnostics,
  `info` for milestones, `warn` for problems the code recovers from, `error`
  for failed operations, and `fatal` for errors that stop the process.
- **LG-5** (must) Log errors as objects, with their type, message, stack and
  cause.
- **LG-6** (must) Redact credentials, authorization headers, cookies and
  personal data in the configuration of the logger.
- **LG-7** (must not) Log full request or response bodies, or large arrays,
  at `info` on hot paths.
- **LG-8** (should) Log an error once, where it is handled, not at every
  layer it passes through.

## Adopt it

- A command-line tool writes its output to `stdout` and its errors to
  `stderr` directly, for people (EH-6).
- Agents follow the same steps as people, with the `add-structured-logs`
  skill.

## Examples

```js
import pino from 'pino';

export const logger = pino({
  base: { service: 'orders' },
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password'],
});

logger.error({ err: error, orderId }, 'order failed');
```

```json
{
  "level": "error",
  "time": "2026-12-08T10:15:00.000Z",
  "service": "orders",
  "trace_id": "4bf92f3577b34da6",
  "orderId": "o_123",
  "message": "order failed"
}
```

Breaks the standard: ``logger.info(`order ${id} created`)`` (LG-3),
`console.log(error.message)` in a service (LG-1, LG-5), and a log of the
request headers with the `Authorization` token (LG-6).

## Exceptions

Command-line tools and build scripts skip LG-1 and LG-2.

## Related

- [Error handling](./error-handling.md): where an error is handled and
  logged (EH-7).
- [Input validation](./input-validation.md): what reaches the logs from
  outside.
- [Secrets](./secrets.md): what never reaches a log (SC-6).
