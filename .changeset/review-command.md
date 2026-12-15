---
'@famiglio/rites': minor
---

**Breaking:** replace `rites workspace review` with `rites review`, which runs `coderabbit review`. `--committed`, `--uncommitted` and `--untracked` choose the changes to review, and `--workspace` reviews every tracked file, also the files that did not change since the root commit, which `rites workspace review` skipped. To migrate, run `rites review --workspace` instead of `rites workspace review`.
