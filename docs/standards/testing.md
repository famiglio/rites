---
id: testing
title: Testing
summary: Tests check the behavior that callers depend on, and pass alone and in any order, with Vitest for TypeScript, pytest for Python and Playwright in the browser.
prefix: TT
labels: [testing, code]
skills: [add-tests]
status: draft
---

# Testing

## Decision

Famiglio projects test JavaScript and TypeScript with Vitest and V8
coverage, Python with pytest and pytest-cov, and user flows in a real
browser with Playwright. Tests live in their own folder with their own type
configuration, test behavior through the public API, and use real code
wherever it can run, mocking only what cannot, such as a network service.
Every test passes alone, in any order, without touching the repository, the
real environment or the network.

## Why

Tests show quickly whether a change breaks something that people rely on. A
test that checks the implementation breaks on every refactor and proves
nothing about behavior; a test that only checks that a mock was called
proves even less. Tests that share state or depend on their order fail at
random, and a suite that fails at random is soon ignored. One runner for
every JavaScript project means one configuration, one coverage report and
one way to run a single test. In the browser, locators that find elements
the way a person does survive redesigns, and assertions that wait remove
most flaky tests.

## Requirements

### Every test

- **TT-1** (must) Test the behavior that callers depend on, including edge
  cases and errors, through the public API.
- **TT-2** (should) Use the real code and libraries, and mock only what
  cannot run in a test, such as a network service.
- **TT-3** (must) Make every test pass alone and in any order: restore mocks
  and environment changes after each test, and give each test its own data.
- **TT-4** (must) Write temporary files in the system's temporary folder,
  never in folders that Git tracks.
- **TT-5** (must not) Change the code under test only to make a new test
  pass. Report the bug instead.

### Tools

- **TT-6** (must) Test JavaScript and TypeScript with Vitest, and import its
  functions explicitly instead of using globals.
- **TT-7** (must) Keep the tests in their own folder, `tests/` or `e2e/`,
  with their own type configuration. Repository scripts may keep a
  `*.test.ts` file next to the script.
- **TT-8** (must) Measure coverage, with V8 for Vitest and pytest-cov with
  branch coverage for pytest.
- **TT-9** (must) Configure pytest in strict mode, so unknown markers,
  configuration typos and passing `xfail` tests fail.

### Browser tests

- **TT-10** (must) In Playwright, find elements by role, label or text, and
  use `getByTestId` only when nothing else fits. Never use CSS paths.
- **TT-11** (must not) Wait for a fixed time, such as
  `page.waitForTimeout()`. Wait with assertions that retry.
- **TT-12** (must) In CI, forbid `test.only`, and upload the Playwright
  report and traces when tests fail.

## Adopt it

- Set up the test tsconfig with the `spellbook-typescript-config` skill,
  which has a preset for Vitest and one for Playwright.
- Run the tests once with the `test` script, `vitest run`, on the computer
  and in CI (QC-13).
- Agents follow the same steps as people, with the `add-tests` skill.

## Examples

```ts
import { describe, expect, it } from 'vitest';

import { parsePort } from '../src/parse-port.js';

describe('parsePort', () => {
  it('rejects text', () => {
    expect(() => parsePort('http')).toThrow('PORT must be a whole number');
  });
});
```

```ts
await page.getByRole('button', { name: 'Save' }).click();
await expect(page.getByText('Saved')).toBeVisible();
```

Breaks the standard: `page.waitForTimeout(2000)` (TT-11),
`page.locator('#app > div:nth-child(3)')` (TT-10), and a test that writes
`tests/fixtures/out.json` (TT-4).

## Exceptions

- A test of a boundary that can only be mocked, such as a client for a paid
  API, may check the request it sends (TT-2).
- Go and Rust keep their unit tests next to the code, as their tools
  require (TT-7).

## Related

- [Quality checks](./quality-checks.md): the `test` script, and where it
  runs.
- [Error handling](./error-handling.md): the errors that tests check.
- [Naming](./naming.md): the `.test.ts` role in file names (NM-5).
- [Accessibility](./accessibility.md): the checks in the end-to-end tests.
