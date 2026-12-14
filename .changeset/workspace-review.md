---
'@famiglio/rites': minor
---

New `rites workspace review [-- <options>]`: reviews the whole repository with the CodeRabbit CLI, as famiglio/spellbook's `review-workspace.ts` does. It finds the root commit of `HEAD`, runs `coderabbit review --base-commit <root>` with the options after `--`, and exits with the exit code of `coderabbit`.
