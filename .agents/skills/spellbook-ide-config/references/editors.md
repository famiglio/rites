# Editors

## VS Code

VS Code reads `.editorconfig` with the EditorConfig extension, `editorconfig.editorconfig`, which `vscode/extensions.json` recommends.

## Other Editors

JetBrains IDEs, Visual Studio, Neovim 0.9 and later, and most other editors read `.editorconfig` without a plugin. The VS Code files do nothing in them.

## Copy the Files by Hand

Without Node.js, copy the files of the package. Copying replaces the existing files: check that they do not exist first.

On macOS and Linux:

```sh
cp node_modules/@famiglio/ide-config/.editorconfig .editorconfig
mkdir -p .vscode
cp node_modules/@famiglio/ide-config/vscode/settings.json .vscode/settings.json
cp node_modules/@famiglio/ide-config/vscode/extensions.json .vscode/extensions.json
```

On Windows (PowerShell):

```powershell
Copy-Item node_modules/@famiglio/ide-config/.editorconfig .editorconfig
New-Item -ItemType Directory -Force .vscode
Copy-Item node_modules/@famiglio/ide-config/vscode/settings.json .vscode/settings.json
Copy-Item node_modules/@famiglio/ide-config/vscode/extensions.json .vscode/extensions.json
```

## Use the Files From the Package

Tools that resolve files from packages can read them as `@famiglio/ide-config/editorconfig`, `@famiglio/ide-config/vscode/settings.json` and `@famiglio/ide-config/vscode/extensions.json`.

## Formatting

`@famiglio/prettier-config` formats `.editorconfig` with the INI parser of `prettier-plugin-ini`, so the file may lose the spaces around `=` when Prettier formats it. The `.vscode/` files are JSONC: they can hold comments and trailing commas.

## Troubleshooting

| Problem                                          | Fix                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| The editor indents differently from Prettier     | Align `.editorconfig` with `tabWidth`, `useTabs` and `printWidth` of Prettier.  |
| Files are not formatted on save                  | Add a Prettier configuration, and install `esbenp.prettier-vscode`.             |
| ESLint reports nothing                           | Install `dbaeumer.vscode-eslint`, and check the **ESLint** output panel.        |
| VS Code reports words that `cspell` accepts      | Point `cSpell.import` to the configuration of the project.                      |
| TypeScript errors differ from `tsc`              | Run **TypeScript: Select TypeScript Version** and choose the workspace version. |
| Imports are reordered, then ESLint reorders them | Keep `"source.organizeImports": "never"` in `editor.codeActionsOnSave`.         |
