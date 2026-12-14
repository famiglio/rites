---
'@famiglio/rites': minor
---

New `rites skills --sync --standards <folder> [path ...]`: writes into each skill whose `metadata.standard` names a standard of the folder the requirement block of that standard, when it is missing or differs, as famiglio/rede's `sync-skills.ts` does. It changes only those blocks, and prints the files it changed. `rites skills --validate --standards` now names this command to fix a block.
