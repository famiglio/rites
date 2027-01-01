---
name: spellbook-configure-git
description: Shows the reference Git files of @famiglio/git-config (gitconfig, gitattributes and gitignore), and explains how the user can apply them by hand, without changing any file or setting. Use when the user asks for the Git defaults, aliases, line endings or ignore patterns of the @famiglio configs, or moves from version 7 of the package.
license: MIT
compatibility: Needs Git.
metadata:
  author: famiglio
  package: '@famiglio/git-config'
---

# Guide the user through the Git files

The files of `@famiglio/git-config` are a reference. Git settings belong to the user, so this skill only reads, shows and explains. Do not create, change, rename or delete a Git file, a Git setting or a script of `package.json`, also when it looks helpful: the user does it by hand.

1. Ask what the user wants, if it is not clear: files to ignore, line endings, or Git settings and aliases.

2. Find the file in `node_modules/@famiglio/git-config/assets/`:

   | The user wants                      | File                                                         | The user copies it to                    |
   | ----------------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
   | Files to ignore in a project        | `node_modules/@famiglio/git-config/assets/gitignore`         | `.gitignore`, in the root of the project |
   | Line endings and diffs in a project | `node_modules/@famiglio/git-config/assets/gitattributes`     | `.gitattributes`, in the root            |
   | Settings and aliases                | `node_modules/@famiglio/git-config/assets/gitconfig`         | `~/.gitconfig`                           |
   | Editor and credentials on Linux     | `node_modules/@famiglio/git-config/assets/gitconfig-linux`   | `~/.gitconfig`, before `gitconfig`       |
   | Editor and credentials on macOS     | `node_modules/@famiglio/git-config/assets/gitconfig-macos`   | `~/.gitconfig`, before `gitconfig`       |
   | Editor and credentials on Windows   | `node_modules/@famiglio/git-config/assets/gitconfig-windows` | `~/.gitconfig`, before `gitconfig`       |

   If the package is not installed, do not install it. Give the user the link to [the files on GitHub](https://github.com/famiglio/spellbook/tree/main/packages/git-config/assets).

3. Show the parts of the file that matter for the request, and say what each one changes. Name the effects that can surprise the user:
   - `gitignore` ignores common names, such as `build/`, `out/` and `*.crt`.
   - `gitattributes` changes CRLF files to LF when they are committed.
   - `gitconfig` makes `git pull` rebase, ignores changes of the executable bit, and refuses to commit without `user.name` and `user.email`.
   - The file of each system sets the editor and the credential helper.

4. If the user already has the file, read it, and list only the lines that are missing and the ones that disagree. For `~/.gitconfig`, ask before you read it, because it can hold personal data.

5. Explain the steps to do by hand, from [Usage](https://github.com/famiglio/spellbook/tree/main/packages/git-config#usage) in the README: make a copy of the old file, copy only the parts that they want, and check the result with `git status` or `git config --global --list --show-origin`.

6. If the user comes from version 7, explain [Move from Version 7](https://github.com/famiglio/spellbook/tree/main/packages/git-config#move-from-version-7): an include of the old path stops working without an error.
