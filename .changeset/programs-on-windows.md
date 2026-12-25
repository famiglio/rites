---
'@famiglio/rites': patch
---

On Windows, `rites` accepts paths with spaces and other special characters, such as `rites validate config coderabbit "my config.yaml"`. It starts the other programs with [`cross-spawn`](https://www.npmjs.com/package/cross-spawn), a new dependency, and not through a shell.
