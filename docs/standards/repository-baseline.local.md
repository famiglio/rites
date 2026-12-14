# Repository baseline: local departures

## RB-9: the `.editorconfig` comes from `@famiglio/ide-config`

RB-9 asks for the `.editorconfig` of `@famiglio/editorconfig`. That package is deprecated, and its file now ships in [`@famiglio/ide-config`](https://github.com/famiglio/spellbook/tree/main/packages/ide-config), together with the VS Code settings and extension recommendations. Projects that use the spellbook tools copy `.editorconfig` from `@famiglio/ide-config` instead.

Remove this note when the standard names `@famiglio/ide-config`.
