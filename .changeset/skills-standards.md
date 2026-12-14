---
'@famiglio/rites': minor
---

`rites skills --validate` has three new options. `--license <id>` and `--author <name>` require that every skill declares this `license` and `metadata.author`. `--standards <folder>` also checks the rules of the Famiglio documentation standard against the standards of the folder, as famiglio/rede's `lint-skills.ts` does: a description that says "Use when", a `#` title, `## Steps` and `## References` sections, a `metadata.standard` whose standard lists the skill back, the requirement block of that standard, and the requirement IDs that the skill and its linked files cite.
