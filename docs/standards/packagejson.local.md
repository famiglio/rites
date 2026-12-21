# package.json: changes of this project

## `complete-lint`

`lint` does not run `lint:spelling`, which has its own step in CI and its own job in the Git hooks.

**Why:** a misspelling and a code problem are different failures, and `lint` runs only ESLint, so each one is quick to run and easy to find. Run both before you finish.
