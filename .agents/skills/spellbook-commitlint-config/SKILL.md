---
name: spellbook-commitlint-config
description: Set up Commitlint with @famiglio/commitlint-config to enforce Conventional Commits with the workspace packages as scopes, run it from a commit-msg hook or CI, and write commit messages that pass. Use when the user creates or changes commitlint.config.*, sets up a commit-msg hook, asks which type or scope to use, or a commit is rejected in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/commitlint-config'
---

# spellbook Commitlint

`@famiglio/commitlint-config` checks that commit messages follow [Conventional Commits](https://www.conventionalcommits.org/). In a monorepo, it accepts the names of the workspace packages as scopes.

## Steps

1. **Install** the package and Commitlint as dev dependencies:

   ```sh
   pnpm add -D @famiglio/commitlint-config @commitlint/cli @commitlint/config-conventional
   ```

   The peer dependency is `@commitlint/cli` 21.

2. **Write the configuration.** Copy [assets/commitlint.config.mjs](assets/commitlint.config.mjs) to the project root. To change a rule or use another file format, read [references/config-files.md](references/config-files.md).
3. **Run it on each commit.** Add the `commit-msg` hook of [assets/lefthook.yml](assets/lefthook.yml) to the Lefthook configuration. For other hooks and for CI, read [references/hooks-and-ci.md](references/hooks-and-ci.md).
4. **Check** a message:

   ```sh
   echo 'feat: add a dark theme' | pnpm exec commitlint --verbose
   ```

## Write a Commit Message

1. Choose the type of the change: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`, `build` or `revert`.
2. In a monorepo, use the name of the changed package as the scope, exactly as in its `package.json`: `fix(@acme/ui): ...`. Use `release` for version bumps, and no scope for the workspace root.
3. Write the subject in the imperative and in lowercase, with no full stop. Keep the header at 72 characters or less.
4. Wrap the body and the footer at 100 characters.

```text
feat(@acme/ui): add a dark theme to the button
```

The rules and the examples are in [references/rules.md](references/rules.md). When a commit is rejected, read [references/troubleshooting.md](references/troubleshooting.md).

## References

| File                                                | Read it to                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| [config-files.md](references/config-files.md)       | Write the configuration as `.mjs`, with `extends`, or in `package.json`. |
| [rules.md](references/rules.md)                     | Look up the rules, the types and how the scopes are found.               |
| [hooks-and-ci.md](references/hooks-and-ci.md)       | Check messages in a Git hook, in CI, and in VS Code.                     |
| [troubleshooting.md](references/troubleshooting.md) | Fix a rejected commit message.                                           |
