# Tests

Tests get their own project: `tests/tsconfig.json`, or `e2e/tsconfig.json` for Playwright. List the `check/` preset of the project first, then one `test/` preset:

```json
{
  "extends": [
    "@famiglio/typescript-config/check/node-library.json",
    "@famiglio/typescript-config/test/vitest.json"
  ]
}
```

| Test runner                         | Preset                     |
| ----------------------------------- | -------------------------- |
| Vitest, importing from `vitest`     | `test/vitest.json`         |
| Vitest with `globals: true`         | `test/vitest-globals.json` |
| Jest                                | `test/jest.json`           |
| Node.js test runner (`node --test`) | `test/node-test.json`      |
| Playwright                          | `test/playwright.json`     |

- Never use a `test/` preset alone: it has no strict settings, so that it does not undo the `check/` preset listed before it.
- A `test/` preset that sets `types` replaces the list of the project. Add types such as `vite/client` again in the tests `tsconfig.json`.
- For DOM tests (jsdom, happy-dom, browser mode), start from a `check/` preset with DOM types, such as `check/react-app.json`.
- Add every project to the type-check script: `tsc -p tsconfig.json && tsc -p tests`.
