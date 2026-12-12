# Fix Unknown Words

## Decide

For each unknown word, in this order:

1. **A real misspelling:** fix it. CSpell suggests a fix with `--show-suggestions`.
2. **Project vocabulary,** such as a product name or an identifier used in several files: add it to `.config/cspell/project-words.txt`, one word per line, and keep the file sorted.
3. **A one-off word in one file:** ignore it in that file with a comment.

| File type              | Comment                         |
| ---------------------- | ------------------------------- |
| Markdown, HTML         | `<!-- cspell:ignore myword -->` |
| JavaScript, TypeScript | `// cspell:ignore myword`       |
| YAML, shell, Python    | `# cspell:ignore myword`        |

Never change the spelling in test fixtures or snapshots, and never add a word only to make the check pass.

## Commands

| Task                             | Command                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| Check some files                 | `pnpm exec cspell --no-progress src/index.ts README.md`                                   |
| Check the whole project          | `pnpm exec cspell --no-progress .`                                                        |
| Check a text before you write it | `echo 'some text' \| pnpm exec cspell --no-progress --show-suggestions stdin://README.md` |
| Find which dictionary has a word | `pnpm exec cspell trace --only-found myword`                                              |

The summary line says how many files were checked and skipped. A file that was skipped is ignored by the configuration or by Git.
