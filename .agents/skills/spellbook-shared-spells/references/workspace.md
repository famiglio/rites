# Workspace Discovery

These functions ask the package manager (pnpm, Yarn, npm or Bun) for the workspace packages. They find the package manager from the `packageManager` field of `package.json` or from the lock files. They cache the results, and return empty results instead of throwing.

```js
import {
  discoverWorkspaceScopes,
  getScopeDescription,
  listWorkspacePackages,
} from '@famiglio/shared-spells';

listWorkspacePackages();
// => [{ name: '@acme/ui', dir: '/repo/packages/ui', isRoot: false }, ...]

discoverWorkspaceScopes();
// => ['@acme']

getScopeDescription('@acme/ui');
// => the `description` field of packages/ui/package.json
```

| Function                                         | Returns                                                                                               |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `listWorkspacePackages(options)`                 | Each package with its `name`, its absolute `dir`, and `isRoot`.                                       |
| `discoverWorkspaceScopes(options)`               | The npm scopes of the packages, such as `@acme`, sorted, without duplicates.                          |
| `getScopeDescription(scope, options)`            | The description of a package, a scope or `release`.                                                   |
| `getWorkspaceScopesDescription(scopes, options)` | An object that maps each scope to its description.                                                    |
| `detectPackageManager(cwd)`                      | `{ manager, root }`, such as `{ manager: 'pnpm', root: '/repo' }`, or `undefined`. It does not cache. |

`options` is optional. It takes `cwd`, the folder to start from, and `packageManager`, to skip the detection.

## Commit Scopes

`@famiglio/shared-spells/workspace-scopes` computes the scopes when it is imported:

| Export          | Holds                                              |
| --------------- | -------------------------------------------------- |
| `STATIC_SCOPES` | `release`.                                         |
| `scopesArray`   | `release` and the names of the workspace packages. |
| `scopesEnum`    | Each scope, mapped to `{ description }`.           |

```js
import { scopesArray } from '@famiglio/shared-spells/workspace-scopes';

export default {
  rules: {
    'scope-enum': [2, 'always', scopesArray],
  },
};
```

`@famiglio/commitlint-config` and `@famiglio/cz-config` use these scopes.
