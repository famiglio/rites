---
'@famiglio/rites': minor
---

**Breaking:** rename `rites fcp` to `rites sync`, and replace `--from`/`-f` with `--origin`/`-o` and `--to`/`-t` with `--dest`/`-d`. The old `fcp` and `copyf` command names no longer work. Each option accepts several patterns separated by commas, such as `rites sync -o .gitattributes,.gitignore -d .,packages/**`; commas inside braces (`{a,b}`) or brackets (`[a,b]`) stay part of the pattern.
