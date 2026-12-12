# Ways to Write the Configuration

CSpell looks for its configuration in the project, including `.config/cspell.yaml`. Keep only one configuration file.

## `.config/cspell.yaml` (recommended)

Import a configuration of the package, and add the project words:

```yaml
$schema: https://raw.githubusercontent.com/streetsidesoftware/cspell/main/cspell.schema.json
version: '0.2'

import:
  - '@famiglio/cspell-config/configs/recommended'

dictionaryDefinitions:
  - name: project-words
    path: './cspell/project-words.txt'
    addWords: true

dictionaries:
  - project-words

ignorePaths:
  - './cspell/**'
```

- `import` loads the configuration of the package. `@famiglio/cspell-config` alone gives the same `recommended` configuration.
- `addWords: true` lets the VS Code extension add words to `project-words.txt` with **Add Words to Dictionary**.
- Paths in the file resolve from the folder of the file, here `.config/`.

## Ignore More Paths

Add them to `ignorePaths`, from the folder of the configuration file:

```yaml
ignorePaths:
  - './cspell/**'
  - '../fixtures/**'
  - '../**/*.snap'
```

The configuration already ignores build outputs, caches, lock files, tool folders and the files that Git ignores.

## `cspell.config.mjs`

Spread a configuration of the package, and keep its lists when you add to them:

```js
/**
 * @file CSpell configuration for this project.
 */

import { recommended } from '@famiglio/cspell-config';

export default {
  ...recommended,
  words: [...(recommended.words ?? []), 'frobnicate'],
};
```

Assigning `words` without the spread would drop the words of the package. Prefer the YAML file with a words file: it keeps the configuration of the package and the words of the project apart.

## `cspell.json`

A JSON file works like the YAML file:

```json
{
  "version": "0.2",
  "import": ["@famiglio/cspell-config/configs/recommended"],
  "words": ["frobnicate"]
}
```

<!-- cspell:ignore frobnicate -->
