---
name: spellbook-ide-config
description: Add, merge and update the editor files of @famiglio/ide-config - the .editorconfig that matches the spellbook Prettier formatting, and the VS Code settings.json and extensions.json that make VS Code lint, format and spell-check files as the spellbook tools do. Use when the user sets up the editor or IDE of a project, adds or updates .editorconfig, .vscode/settings.json or .vscode/extensions.json, asks about the indentation of a file type, or the editor and Prettier or the command line disagree in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/ide-config'
---

# spellbook IDE config

`@famiglio/ide-config` holds the editor files of the spellbook configurations: an `.editorconfig` for every editor, and a `settings.json` and an `extensions.json` for the `.vscode/` folder of VS Code, in its `vscode/` folder. Editors read these files only from the project, so they are copied into it, and they belong to it.

## Steps

1. **Install** the package as a dev dependency:

   ```sh
   pnpm add -D @famiglio/ide-config
   ```

2. **Add the files.** Run [scripts/add-ide-config.mjs](scripts/add-ide-config.mjs) from the project root:

   ```sh
   node path/to/spellbook-ide-config/scripts/add-ide-config.mjs
   ```

   - It copies each of `.editorconfig`, `.vscode/settings.json` and `.vscode/extensions.json` that the project does not have.
   - With an `.editorconfig`, it merges: it adds the missing sections and properties, and keeps every value of the project.
   - With a `.vscode/` file, it keeps the file and lists the settings and recommendations that it lacks. Add the ones the project needs by hand, so its comments stay.
   - With `--force`, it replaces the existing files. Ask the user first.

3. **Review the result** with `git diff .editorconfig .vscode/`.
4. **Uncomment the extensions** the project needs in `.vscode/extensions.json`: Turborepo, CodeRabbit, Python, Rust or Go. See [references/vscode-extensions.md](references/vscode-extensions.md).
5. **Adapt the settings** to the project: see [references/vscode-settings.md](references/vscode-settings.md).
6. **Reload VS Code.** It offers to install the recommended extensions, and asks whether to use the workspace TypeScript version: choose **Allow**. Other editors: see [references/editors.md](references/editors.md).

## Rules

- Never overwrite the `.editorconfig` or the `.vscode/` files of the user without asking.
- When you change an indentation, a line length or the line endings, change the matching Prettier options (`tabWidth`, `printWidth`, `endOfLine`) and `editor.rulers` too, or the editor and Prettier disagree.
- Keep the settings of languages the project does not use: they do nothing without their files.
- Remove a recommendation only when the user asks.
- To get the changes of a new version of the package, run the script again.

## References

| File                                                    | Read it to                                                                |
| ------------------------------------------------------- | ------------------------------------------------------------------------- |
| [editorconfig.md](references/editorconfig.md)           | Look up the indentation and line length of each file type.                |
| [vscode-settings.md](references/vscode-settings.md)     | Learn what each group of VS Code settings does, and adapt them.           |
| [vscode-extensions.md](references/vscode-extensions.md) | Choose the VS Code extensions, including the commented ones.              |
| [editors.md](references/editors.md)                     | Set up other editors, copy the files by hand, and fix editor differences. |
