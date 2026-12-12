# Rules

The configuration extends `@commitlint/config-conventional` and sets:

| Rule                     | Value                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `type-enum`              | `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`, `build`, `revert` |
| `scope-enum`             | `release` and the names of the workspace packages                                            |
| `subject-empty`          | Never empty                                                                                  |
| `subject-full-stop`      | Never ends with `.`                                                                          |
| `header-max-length`      | 72                                                                                           |
| `body-max-line-length`   | 100                                                                                          |
| `footer-max-line-length` | 100                                                                                          |

`@commitlint/config-conventional` also requires a lowercase type, and a subject that is not in sentence case, start case, pascal case or upper case.

## Types

| Type       | Use it for                                           |
| ---------- | ---------------------------------------------------- |
| `feat`     | A new feature                                        |
| `fix`      | A bug fix                                            |
| `docs`     | Documentation only                                   |
| `style`    | Formatting, with no change to the code's behavior    |
| `refactor` | A change that neither fixes a bug nor adds a feature |
| `perf`     | A change that makes the code faster                  |
| `test`     | Tests only                                           |
| `chore`    | Maintenance that changes no source or test file      |
| `ci`       | The CI configuration                                 |
| `build`    | The build system or the dependencies                 |
| `revert`   | A revert of an earlier commit                        |

## Scopes

- The scope is optional.
- The allowed scopes are read from the workspace when the configuration loads. The package manager (pnpm, Yarn, npm or Bun) is found from the `packageManager` field of `package.json` or from the lock files, and asked for the workspace packages. The root package is left out.
- Without a workspace, only `release` is allowed.
- Separate several scopes with `,`: `fix(@acme/ui,@acme/api): ...`. Only `,` separates scopes, so scoped names such as `@acme/ui` stay whole.

## Examples

| Message                                          | Result                                   |
| ------------------------------------------------ | ---------------------------------------- |
| `feat(@acme/ui): add a dark theme to the button` | Passes                                   |
| `fix: handle an empty config file`               | Passes                                   |
| `chore(release): version packages`               | Passes                                   |
| `feat(nope): add a rule`                         | `nope` is not a workspace package        |
| `Feat: Bad.`                                     | Uppercase type, sentence case, full stop |
