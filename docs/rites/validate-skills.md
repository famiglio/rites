# Check agent skills with rites validate skills

`rites validate skills` checks every `SKILL.md` against the [Agent Skills specification](https://agentskills.io/specification) and the skills standard of Famiglio. Run it after you write or change a skill, or in CI.

It only checks. A name or a description needs a person, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- You need Git only for `--include-gitignore`.

## Usage

```sh
pnpm exec rites validate skills [path ...]
```

## Arguments and options

| Name                  | What it does                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `path`                | A folder, a file or a glob pattern inside the current folder. The default is `skills`    |
| `--ignore <path>`     | Skips a path. If the path does not exist, it is a regular expression. Repeat it for more |
| `--include-gitignore` | Skips what Git ignores too                                                               |
| `-h`, `--help`        | Shows the help                                                                           |

Put glob patterns and regular expressions in quotes, so that your shell does not change them. The command always skips `.git`, and does not follow links inside a folder.

## Examples

Check every skill in `skills/`:

```sh
pnpm exec rites validate skills
```

Check the skills of another folder:

```sh
pnpm exec rites validate skills .agents/skills
```

Check the whole project, without what Git ignores and without a folder:

```sh
pnpm exec rites validate skills . --include-gitignore --ignore skills/drafts
```

A skill with a problem looks like this. Each line starts with the rule:

```text
❌ skills/review/SKILL.md
  verb-and-object: "review" must be a verb and its object, such as "review-code".

❌ 1 of 1 skills are not valid. Fix the problems above: each one starts with the rule that it breaks.
```

## Rules

| Rule                | What a skill needs                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `specification`     | Valid YAML frontmatter, with only the fields of the specification and the right kind of values                            |
| `valid-name`        | A `name` of up to 64 characters, in lowercase words with hyphens, the same as its folder, without "claude" or "anthropic" |
| `verb-and-object`   | A `name` with an imperative verb and its object, such as `review-code`                                                    |
| `no-plugin-name`    | A `name` without the name of the plugin that holds it                                                                     |
| `clear-description` | A `description` of up to 1024 characters, in the third person, that says what the skill does and then "Use when"          |
| `numbered-steps`    | A title at the start, and the task as numbered steps                                                                      |
| `short-skill-file`  | Fewer than 500 lines                                                                                                      |
| `standard-folders`  | A file named exactly `SKILL.md`, and other files only in `references/`, `assets/` or `scripts/`                           |
| `direct-references` | A link from `SKILL.md` to every file in `references/`                                                                     |

A valid skill can be this short:

```md
---
name: review-code
description: Reviews a pull request for bugs. Use when the user asks for a review.
---

# Review code

1. Read the whole diff.
2. Report each bug with its file and line.
```

## What it changes

Nothing. It only reads files inside the current folder.

## Exit codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| `0`  | Every skill is valid, or it found none and printed a warning |
| `1`  | A skill is not valid, or the command could not run           |

## Errors

| Message                                                    | What to do                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------ |
| `skills are not valid`                                     | Fix each line above it. The table of the rules explains them |
| `is not a file or a folder that exists`                    | Give the folder of your skills: the default is `skills`      |
| `no SKILL.md found`                                        | Correct the path or the pattern                              |
| `must stay inside the current folder`                      | Go to a folder that contains the skills                      |
| `is not a path that exists, or a valid regular expression` | Correct the value of `--ignore`                              |
| `--include-gitignore works only in a Git repository`       | Remove the option, or go to a Git repository                 |
