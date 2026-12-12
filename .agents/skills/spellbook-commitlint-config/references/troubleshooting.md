# Troubleshooting

| Message                                    | Fix                                                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `scope must be one of [...]`               | Use a package name from the list, `release`, or no scope.                                                  |
| A new package is not an allowed scope      | Add it to the workspace (`pnpm-workspace.yaml` or `workspaces`), give it a `name`, and run `pnpm install`. |
| `type must be one of [...]`                | Use one of the types in `rules.md`.                                                                        |
| `type must be lower-case`                  | Write the type in lowercase: `feat`, not `Feat`.                                                           |
| `subject must not be sentence-case`        | Start the subject with a lowercase letter.                                                                 |
| `subject may not end with full stop`       | Remove the `.` at the end of the subject.                                                                  |
| `header must not be longer than 72 …`      | Shorten the subject, or move the details to the body.                                                      |
| `body's lines must not be longer than 100` | Wrap the body at 100 characters.                                                                           |

To fix the message of the last commit, before you push it:

```sh
git commit --amend
```
