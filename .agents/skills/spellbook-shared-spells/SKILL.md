---
name: spellbook-shared-spells
description: Reuse @famiglio/shared-spells, the building blocks that the spellbook configs share, in a custom configuration or script - the ignore glob patterns, the import groups, the Conventional Commit types, and workspace package discovery (listWorkspacePackages, discoverWorkspaceScopes, detectPackageManager). Use when the user wants the spellbook ignores, import groups, commit types or workspace scopes in their own ESLint, Prettier, CSpell or Commitlint configuration, or in a script.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/shared-spells'
---

# spellbook Shared Spells

`@famiglio/shared-spells` holds the data and helpers that the other spellbook packages share, so ESLint, Prettier, CSpell and Commitlint ignore the same files and see the same workspace. Use it when a configuration or a script of the project needs the same lists.

## Steps

1. **Install it only when a project file imports it.** The other spellbook packages already depend on it, but pnpm does not expose the dependencies of dependencies:

   ```sh
   pnpm add -D @famiglio/shared-spells
   ```

2. **Choose what to import**, from the package root or from a subpath that loads one module:

   | Need                                 | Import from                            | Reference                                     |
   | ------------------------------------ | -------------------------------------- | --------------------------------------------- |
   | Ignore glob patterns                 | `@famiglio/shared-spells/ignores`      | [ignores.md](references/ignores.md)           |
   | Import groups for sorting            | `@famiglio/shared-spells/imports`      | [imports.md](references/imports.md)           |
   | Conventional Commit types            | `@famiglio/shared-spells/commit-types` | [commit-types.md](references/commit-types.md) |
   | Workspace packages and commit scopes | `@famiglio/shared-spells`              | [workspace.md](references/workspace.md)       |

3. **Spread the lists** into the configuration. They are read-only: copy them before you change them, for example `[...ignores.all, 'fixtures/**']`.

## Rules

- `commit-types` and `workspace-scopes` are not exported from the package root: import them from their subpaths.
- Prefer the configurations of the other spellbook packages when they already do the job: they use these lists.
- The workspace functions run the package manager. Call them in configuration files and scripts, not in code that runs often.
