# Ignores

`ignores` groups glob patterns by kind:

| Key          | Contents                                                     |
| ------------ | ------------------------------------------------------------ |
| `core`       | Build junk, generated changelogs and temporary caches.       |
| `node`       | Node.js, JavaScript and TypeScript build outputs and caches. |
| `lockFiles`  | npm, pnpm, Yarn and Bun lock files.                          |
| `rust`       | Rust build outputs and `Cargo.lock`.                         |
| `go`         | Go build outputs, vendor folders and dependency files.       |
| `python`     | Python caches, bytecode and virtual environments.            |
| `aiAgents`   | AI coding agent folders and instruction files.               |
| `toolchains` | IDE folders, toolchains and system dotfiles.                 |
| `windows`    | Windows and WSL metadata files.                              |
| `misc`       | Other project artifacts and template files.                  |
| `all`        | Every pattern above.                                         |

`aiAgents` includes `.agents/`, `.claude/`, `AGENTS.md`, `CLAUDE.md` and `skills-lock.json`, so the spellbook tools skip agent skills and instruction files.

## Ways to Import

| Import                                                         | Gives                                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `import { ignores } from '@famiglio/shared-spells'`            | The object with every group.                                             |
| `import { core, node } from '@famiglio/shared-spells/ignores'` | One group.                                                               |
| `import { ALL_IGNORE_PATHS } from '@famiglio/shared-spells'`   | An uppercase alias: `CORE_IGNORE_PATHS`, `NODE_IGNORE_PATHS`, and so on. |
| `import { ignorePaths } from '@famiglio/shared-spells'`        | A mutable `string[]` copy of `all`.                                      |

## ESLint

```js
import { defineConfig, globalIgnores } from 'eslint/config';
import { ignores } from '@famiglio/shared-spells';

export default defineConfig([globalIgnores([...ignores.all, 'fixtures/**'])]);
```

## CSpell

```js
import { ignores } from '@famiglio/shared-spells';

export default {
  version: '0.2',
  ignorePaths: [...ignores.node, ...ignores.lockFiles],
};
```
