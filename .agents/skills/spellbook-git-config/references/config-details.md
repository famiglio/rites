# @famiglio/git-config Configuration Details

This document expands on the package README with practical guidance for the skill.

## Main Configuration (`.gitconfig`)

### User Settings

- `useConfigOnly = true` — Forces explicit `user.name` and `user.email` configuration (prevents Git from guessing)

### Initialization

- `init.defaultBranch = main` — Sets default branch name for new repositories

### Core Settings

- `core.autocrlf = input` — Converts CRLF to LF on commit, keeps LF on checkout
- `core.safecrlf = warn` — Warns on mixed line endings
- `core.filemode = false` — Ignores executable bit changes across filesystems
- `core.quotepath = false` — Displays non-ASCII characters without escaping

### Pull & Fetch

- `pull.rebase = true` — Rebases local commits on top of fetched changes
- `fetch.prune = true` — Removes stale remote-tracking branches
- `fetch.pruneTags` — Not set: fetching keeps local tags. Set `fetch.pruneTags = true` yourself to remove tags that the remote deleted

### Push

- `push.autoSetupRemote = true` — Sets upstream tracking on first push
- `push.default = simple` — Pushes only current branch to its upstream

### Rebase

- `rebase.autoSquash = true` — Auto-reorders fixup!/squash! commits
- `rebase.autoStash = true` — Auto-stashes before rebase

### Merge & Diff

- `merge.conflictstyle = zdiff3` — Includes common ancestor in conflict markers
- `diff.algorithm = histogram` — Cleaner diffs
- `diff.colorMoved = default` — Highlights moved lines

### Rerere

- `rerere.enabled = true` — Records and reuses conflict resolutions

### Status

- `status.showUntrackedFiles = all` — Shows individual untracked files in new directories

### Aliases

| Alias     | Command                    | Description                            |
| --------- | -------------------------- | -------------------------------------- |
| `st`      | `status -sb`               | Compact status with branch tracking    |
| `co`      | `checkout`                 | Shorthand checkout                     |
| `sw`      | `switch`                   | Shorthand switch                       |
| `br`      | `branch -vv`               | Branches with upstream and last commit |
| `cm`      | `commit -m`                | Commit with inline message             |
| `amend`   | `commit --amend --no-edit` | Amend without changing message         |
| `unstage` | `reset HEAD --`            | Unstage files                          |
| `last`    | `log -1 HEAD --stat`       | Latest commit with stats               |
| `lg`      | `log --graph --pretty=...` | Colorized commit graph                 |

### Platform-Specific Includes (selected at setup time)

- Linux → `.gitconfig-linux`
- macOS → `.gitconfig-macos`
- Windows → `.gitconfig-windows`

### Local Overrides

- `~/.gitconfig.local` — For user.name, user.email, signing keys (untracked)

## Platform-Specific Configs

### Linux (`.gitconfig-linux`)

- Editor: `nano`
- Credentials: `cache --timeout=3600` (1-hour in-memory cache)

### macOS (`.gitconfig-macos`)

- Editor: `code --wait` (VS Code)
- Credentials: `osxkeychain` (native Keychain)

### Windows (`.gitconfig-windows`)

- Editor: `code --wait` (VS Code)
- `core.fscache = true` — Filesystem caching for large repos
- `core.symlinks = true` — Native symbolic links support
- Credentials: `manager` (Git Credential Manager)

## Git Attributes (`.gitattributes`)

- **Default**: `text=auto eol=lf` — Normalizes to LF on all platforms
- **Windows scripts**: `*.bat`, `*.cmd` → CRLF
- **Language-aware diffs**: Python, Markdown, CSS, HTML, Bash
- **SVG**: Text (diffable XML)
- **Binary files**: Images, fonts, documents, audio/video, archives
- **Lock files**: Marked `linguist-generated=true` for GitHub stats

## Global Gitignore (`.gitignore`)

Comprehensive patterns covering:

- macOS system files (.DS_Store, .AppleDouble, etc.)
- Windows/WSL (Thumbs.db, Zone.Identifier, shortcuts)
- Linux (backup files, .fuse_hidden, .Trash)
- Editors: VS Code, JetBrains, Vim/Neovim
- Dependencies: node_modules, pnpm, yarn, .pnp
- Environment & secrets: .env*, keys, certificates
- Build outputs: dist, build, .next, .turbo, .vercel, etc.
- Testing: coverage, playwright-report, test-results
- Logs, runtime data, temporary files

## Related Standards

This package implements:

- [repository-baseline](https://github.com/famiglio/spellbook/tree/main/docs/standards/repository-baseline.md) standard (RB-8) for `.gitattributes`
- [dependencies](https://github.com/famiglio/spellbook/tree/main/docs/standards/dependencies.md) standard (DP-11) for lock file handling
