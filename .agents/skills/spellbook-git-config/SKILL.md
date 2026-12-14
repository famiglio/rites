---
name: spellbook-git-config
description: Add and update the Git configuration of @famiglio/git-config, which provides sensible cross-platform defaults for hooks, aliases, line endings, credentials, and ignore patterns. Use when the user sets up a new project, wants to share Git settings across machines, or needs to fix line-ending issues, credential handling, or ignored files in a project that uses the spellbook configs.
license: MIT
metadata:
  author: famiglio
  package: '@famiglio/git-config'
  standard: repository-baseline
---

# spellbook Git Config

`@famiglio/git-config` provides a shareable Git configuration with:

- **Main config** (`.gitconfig`) — aliases, sensible defaults
- **Platform-specific configs** (`.gitconfig-linux`, `.gitconfig-macos`, `.gitconfig-windows`) — editor, credentials, filesystem settings
- **Git attributes** (`.gitattributes`) — line-ending normalization, language-aware diffs, binary handling
- **Global gitignore** (`.gitignore`) — comprehensive ignore patterns for macOS, Windows, Linux, editors, build outputs

The files can be used **globally** (linked via `git config --global include.path`) or **project-locally** (copied or symlinked into the project).

## Steps

### Option A: Global Configuration (recommended for personal use)

1. **Ask the user** before changing their global Git configuration (SC-10). Show them what they have now:

   ```sh
   git config --global --list --show-origin
   ```

2. **Install** the package globally:

   ```sh
   pnpm add -g @famiglio/git-config
   ```

3. **Link the configs** globally. `--add` keeps the user's other `include.path` entries:

   ```sh
   PKG_ROOT="$(pnpm root --global)/@famiglio/git-config"
   # Platform config for this OS, selected at setup time
   # (use .gitconfig-linux, .gitconfig-macos, or .gitconfig-windows)
   git config --global --add include.path "$PKG_ROOT/.gitconfig-linux"
   # Main config, after the platform config
   git config --global --add include.path "$PKG_ROOT/.gitconfig"
   
   # Git attributes and global gitignore: check first that they are not set
   # to other files (`git config --global --get core.attributesFile`)
   git config --global core.attributesFile "$PKG_ROOT/.gitattributes"
   git config --global core.excludesFile "$PKG_ROOT/.gitignore"
   ```

4. **Add local overrides** (user.name, user.email, signing keys) in `~/.gitconfig.local` — this file is untracked and loaded last.

### Option B: Project-Local Configuration (recommended for teams)

1. **Install** the package as a dev dependency:

   ```sh
   pnpm add -D @famiglio/git-config
   ```

2. **Symlink** `.gitconfig`, and **copy** `.gitattributes` and `.gitignore` when the project has none. Git reads `.gitattributes` and `.gitignore` only as real files, and they must exist in a fresh clone before dependencies are installed:

   ```sh
   ln -s node_modules/@famiglio/git-config/.gitconfig .gitconfig
   test -e .gitattributes || cp node_modules/@famiglio/git-config/.gitattributes .gitattributes
   test -e .gitignore || cp node_modules/@famiglio/git-config/.gitignore .gitignore
   ```

   When a file already exists, `cp` would replace it and its project rules. Compare it with `diff .gitignore node_modules/@famiglio/git-config/.gitignore`, and merge the rules you want by hand.

3. **Include `.gitconfig`** from the local Git configuration. Git resolves the path from `.git/config`, so it is `../.gitconfig`:

   ```sh
   git config --local --replace-all include.path ../.gitconfig '^\.\./\.gitconfig$'
   ```

4. **Run that step in every clone:** Git does not share `.git/config`. Add it to the `prepare` script of `package.json`, which `pnpm install` runs. When the project already has a `prepare` script, append the command with `&&` instead of replacing it:

   ```json
   "prepare": "git config --local --replace-all include.path ../.gitconfig '^\\.\\./\\.gitconfig$'"
   ```

5. **Commit** `.gitconfig`, `.gitattributes`, `.gitignore`, `package.json` and `pnpm-lock.yaml` to share the config with the team (DP-2).

### Using the Script

Run the helper script to set up the configuration. Its default mode changes the global Git configuration, so ask the user first (SC-10). It keeps other `include.path` entries, and skips existing files and settings unless `--force` is given:

```sh
node path/to/spellbook-git-config/scripts/add-git-config.mjs
```

Options:

- `--mode global` — runs global setup (default)
- `--mode project` — runs project-local setup: copies `.gitattributes` and `.gitignore`, links `.gitconfig`, and includes it from the local Git configuration
- `--force` — replaces existing files and global settings without asking; it erases their rules, so ask the user first
- `--copy` — copies `.gitconfig` instead of symlinking it (project mode only)

## Rules

- Ask before changing the user's global Git configuration, and never replace their existing settings or files without asking (SC-10).
- For project-local setup, commit `.gitattributes` (RB-8) and `.gitignore` (RB-5) so the team shares the same settings.
- Keep `~/.gitconfig.local` for personal settings (user.name, user.email, signing keys).
- When a new version of `@famiglio/git-config` is released, re-run the script to get updates.
- For global setup, the platform-specific config for the current OS is included at setup time — no `includeIf` location condition is needed.

## References

| File                                              | Read it to                                                                          |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [config-details.md](references/config-details.md) | Learn each setting in .gitconfig, platform configs, .gitattributes, and .gitignore. |
| [by-hand.md](references/by-hand.md)               | Set up without the script, and understand global vs project-local tradeoffs.        |
