# Naming: local departures

## NM-20: `lint:code` runs ESLint on every kind of file

NM-20 asks to run a tool that checks many kinds of files from a helper script or a CI step, instead of naming a script after one target. Here ESLint checks code, JSON, Markdown, CSS and shell, and the `lint:code` script runs it.

`lint:code` gives ESLint one script with its flags, so `lint:check` and the "Lint check" step of [`check-code-quality.yml`](../../.github/workflows/check-code-quality.yml) run the same command as the developers (QC-13), instead of copying the flags of the hidden `.cmd:eslint` script into the workflow. "Code" stands for every file that ESLint checks, not only the TypeScript.

Remove this note when the standard names a target for a linter that checks many kinds of files, or when the project splits ESLint into one script for each target.
