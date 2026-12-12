# Hooks and CI

## Lefthook

Run Commitlint from the `commit-msg` hook. `{1}` is the file that holds the message:

```yaml
commit-msg:
  jobs:
    - name: 'lint:commit'
      run: 'pnpm exec commitlint --edit {1} --verbose'
      fail_text: 'Use Conventional Commits, for example "feat: add a page".'
```

Skip the hooks of one commit with `LEFTHOOK=0 git commit ...`, only when the user asks.

## CI

Check a range of commits:

| Range           | Command                                                       |
| --------------- | ------------------------------------------------------------- |
| The last commit | `pnpm exec commitlint --from HEAD~1 --to HEAD --verbose`      |
| A branch        | `pnpm exec commitlint --from origin/main --to HEAD --verbose` |

The checkout needs the history of the range: in GitHub Actions, set `fetch-depth: 0` on `actions/checkout`.

When pull requests are squash-merged, the title of the pull request becomes the commit message on `main`. Then check the title, for example with `amannn/action-semantic-pull-request`, instead of each commit.

## VS Code

Recommend `joshbolduc.commitlint` in `.vscode/extensions.json`. It reads `commitlint.config.*` and checks the message in the Source Control view before you commit. It needs no settings.

<!-- cspell:ignore joshbolduc amannn -->
