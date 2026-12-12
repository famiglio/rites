---
id: tests
name: Tests
paths:
  - 'tests/**'
---

Check the tests against `docs/standards/testing.md`:

- Tests use Vitest, import `describe`, `it` and `expect` from `vitest`, and
  live in `tests/`, with their own `tests/tsconfig.json` (TT-6, TT-7, NP-4).
- They check the behavior that callers depend on, edge cases and errors
  included, and not the implementation details (TT-1).
- Every test passes alone and in any order: mocks and spies are restored, and
  temporary files go to the system's temporary folder (TT-3, TT-4).
- No fixed waits, and no change to `src/` made only to make a test pass
  (TT-5, TT-11).
