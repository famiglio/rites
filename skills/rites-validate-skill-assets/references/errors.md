# Errors of rites validate skill-assets

Find the message in the output, and do what the table says.

| Message                               | What to do                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `does not publish assets/**`          | Add `assets/**` to `files` in the `package.json` of the package                                      |
| `which does not exist`                | Correct the path in the skill. If the file is gone by mistake, tell the user                         |
| `The skill does not use`              | Add a step that copies the file from `node_modules/<package>/assets/`                                |
| `The skill repeats the text of`       | Remove the code block, and copy the file instead. An example of up to two lines of the file can stay |
| `No package has a skill`              | Nothing to check: there is no `SKILL.md` in `skills/` of the packages                                |
| `No package found in`                 | Go to the main folder of the project, or correct the path                                            |
| `is not valid JSON`, `has no "name"`  | Correct the `package.json` that the message names                                                    |
| `must stay inside the current folder` | The path, or a link, leads outside the folder. Tell the user                                         |

## Exit codes

| Code | Meaning                                                        |
| ---- | -------------------------------------------------------------- |
| `0`  | Each skill agrees with its package, or no package has a skill  |
| `1`  | A skill and its package disagree, or the command could not run |
