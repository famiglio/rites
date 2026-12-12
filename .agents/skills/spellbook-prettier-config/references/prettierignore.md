# `.prettierignore`

`@famiglio/prettier-config/prettierignore` exports the patterns of the files that Prettier should not format: build outputs, caches, lock files, generated files, agent instructions and logs. They are the shared ignores of `@famiglio/shared-spells` plus the Prettier-only ones, followed by the negated patterns of the files that Prettier formats again, such as `.vscode/*.json` and `.editorconfig`.

## Write the File

Run the script of the skill from the project root:

```sh
node path/to/spellbook-prettier-config/scripts/write-prettierignore.mjs
```

It stops if `.prettierignore` exists. Add `--force` to replace the file.

Then add the paths of the project **before** the negated patterns at the end of the file (the lines that start with `!`). A negated pattern re-includes only the files that an earlier pattern excluded, so a path added after them would exclude files again.

## Exports

| Export                | Type                | Holds                                                       |
| --------------------- | ------------------- | ----------------------------------------------------------- |
| `prettierIgnoreFile`  | `string`            | The content of the file, one pattern per line.              |
| `prettierIgnore`      | `readonly string[]` | Every pattern, without duplicates. Also the default export. |
| `prettierOnlyIgnores` | `readonly string[]` | The patterns that only Prettier needs.                      |
| `prettierExceptions`  | `readonly string[]` | The negated patterns, which must come last.                 |

To write the file from your own script:

```js
import { writeFileSync } from 'node:fs';
import { prettierIgnoreFile } from '@famiglio/prettier-config/prettierignore';

writeFileSync('.prettierignore', prettierIgnoreFile);
```

## Update the File

The written file belongs to the project. To get the patterns of a new version of the package, run the script again with `--force`, then add the project paths again. Check the result with `git diff .prettierignore`.
