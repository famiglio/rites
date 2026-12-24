---
'@famiglio/rites': minor
---

Add `--json` to `rites sync version node` and `rites sync version pnpm`, which prints the result as one JSON object for scripts and other tools. The two commands now have separate exit codes: `1` only for a version that is outdated, missing or different, `2` for a wrong use, such as an unknown option, and `3` when the check could not run, such as without a `package.json` or a connection. Before, all of these gave `1`.
