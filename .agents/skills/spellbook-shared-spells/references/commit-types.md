# Commit Types

Import them from their subpath: they are not exported from the package root.

```js
import {
  COMMIT_TYPES,
  COMMIT_TYPE_DEFINITIONS,
} from '@famiglio/shared-spells/commit-types';
```

| Export                    | Holds                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `COMMIT_TYPES`            | `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`, `build`, `revert`. |
| `commitTypes`             | The same list, in camel case.                                                                 |
| `COMMIT_TYPE_DEFINITIONS` | One object for each type, with `type`, `title`, `emoji` and `description`.                    |
| `CommitType`              | The TypeScript type of a commit type.                                                         |

## Commitlint Rule

```js
import { COMMIT_TYPES } from '@famiglio/shared-spells/commit-types';

export default {
  rules: {
    'type-enum': [2, 'always', [...COMMIT_TYPES]],
  },
};
```
