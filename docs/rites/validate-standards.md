# Check standards with rites validate standards

`rites validate standards` checks the standards in the `standards/` folder of a project, in the format of the Famiglio standards. It also checks that the links and the rules that the documents of the project name exist. Run it after you write or change a standard, or in CI.

It only checks. A reason or an example needs a person, so there is no `--fix`.

## Before you start

- You need Node.js 26 or later, and `@famiglio/rites` in the project: `pnpm add -D @famiglio/rites`.
- The current folder must have `standards/README.md`, with a table of the standards.

## Usage

```sh
pnpm exec rites validate standards
```

## Options

| Option         | What it does   |
| -------------- | -------------- |
| `-h`, `--help` | Shows the help |

## Examples

Check the standards of the project:

```sh
pnpm exec rites validate standards
```

A standard with a problem looks like this. Each line starts with the file and the line:

```text
❌ standards/colors.md:11: `dark-theme`: Add a bad example, after "Bad:".

💡 Found 1 problems. Fix them as "Write a standard" in standards/README.md says.
```

## What it checks

Each Markdown file in `standards/`, except `README.md`, must have:

- a frontmatter with a `summary` of one sentence, and the same summary in a table of `standards/README.md`
- one title, an introduction, and then the sections `Rules` and, if there are any, `Exceptions`
- at least one rule. Each rule is a heading such as ``### `short-lines` `` with two to four lowercase words, used once
- in each rule, **must** or **must not**, and never **may** or **should**
- in each rule, `**Why:**` and the reason, then `Good:` and an example, then `Bad:` and an example, in this order
- in `Exceptions`, only names of rules of the same standard

In every Markdown file of the project, in `.coderabbit.yaml` and in the YAML and Markdown files of `.github/`:

- a link to a file of `standards/` must lead to a file that exists, and to a heading that exists
- a rule such as `` `scripts/one-task` `` must exist in that standard, unless it is the path of a folder

It skips `node_modules`, `.changeset` and `CHANGELOG.md`, and the code blocks of every file.

## What it changes

Nothing. It only reads files inside the current folder.

## Exit codes

| Code | Meaning                                              |
| ---- | ---------------------------------------------------- |
| `0`  | Every standard and every reference is valid          |
| `1`  | Something is not valid, or the command could not run |

## Errors

| Message                                                    | What to do                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------- |
| `Found ... problems`                                       | Fix each line above it. The list of what it checks says how   |
| `standards/README.md does not exist in the current folder` | Go to the main folder of the project                          |
| `must stay inside the current folder`                      | A file of `standards/` is a link to a file outside the folder |
