---
'@famiglio/rites': minor
---

`rites skills --validate` also checks the links of each skill: every relative link in `SKILL.md`, and in the Markdown files it links directly, must point to a file that exists, and every file in `references/` must be named in `SKILL.md`. Links in code, URLs, anchors, absolute paths and templates (`*template*.md`) are not checked. Problems now print as `file:line message`, with the line of the field or the link, so that editors can jump to them.
