---
'@famiglio/rites': minor
---

New `rites skills --validate [path ...]` command: checks each `SKILL.md` against the Agent Skills specification — the frontmatter fields, a `name` that matches its folder, a `description` of at most 1024 characters, and a body of at most 500 lines — and exits with 1 when a skill is invalid or none is found. Paths are files, folders or glob patterns, `.` by default; folders are searched without `node_modules` and `.git`, and `--ignore-pattern <text>` skips the matching files.
