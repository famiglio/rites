# Setting Up @famiglio/git-config by Hand

This guide explains how to set up the Git configuration without the helper script, and the tradeoffs between global and project-local modes.

## Global Setup (per user)

Best for: personal machines, sharing settings across all your projects.

Ask the user before you change their global Git configuration (SC-10).

```sh
# 1. Install globally
pnpm add -g @famiglio/git-config

# 2. Find the package root
PKG_ROOT="$(pnpm root --global)/@famiglio/git-config"

# 3. Link platform config for this OS, selected at setup time
# (use .gitconfig-linux, .gitconfig-macos, or .gitconfig-windows).
# --add keeps your other include.path entries; run it once.
git config --global --add include.path "$PKG_ROOT/.gitconfig-linux"

# 4. Link main config (after the platform config)
git config --global --add include.path "$PKG_ROOT/.gitconfig"

# 5. Link gitattributes and the global gitignore. Check first that they are
# not set to other files: git config --global --get core.attributesFile
git config --global core.attributesFile "$PKG_ROOT/.gitattributes"
git config --global core.excludesFile "$PKG_ROOT/.gitignore"

# 6. Create local overrides file (for user.name, user.email, signing keys)
touch ~/.gitconfig.local
# Git automatically includes it via the [include] section in .gitconfig
```

**How it works:** Setup selects the platform-specific config for the current OS and adds it to the global `include.path` before the main config, so it applies in every repository regardless of checkout location. Your `~/.gitconfig.local` is loaded last, so it overrides everything.

**Tradeoffs:**

- ✅ One setup, works across all projects
- ✅ Automatically gets updates when you `pnpm up -g @famiglio/git-config`
- ❌ Not shared with team (each person must set it up)
- ❌ Requires global install

## Project-Local Setup (per project)

Best for: teams, CI/CD, ensuring everyone uses the same settings.

```sh
# 1. Install as dev dependency
pnpm add -D @famiglio/git-config

# 2. Symlink .gitconfig, and copy .gitattributes and .gitignore when the
# project has none. Git reads these two only as real files, and they exist in
# a fresh clone before dependencies are installed. When one exists, merge
# its rules by hand instead: cp would erase the project's rules.
ln -s node_modules/@famiglio/git-config/.gitconfig .gitconfig
test -e .gitattributes || cp node_modules/@famiglio/git-config/.gitattributes .gitattributes
test -e .gitignore || cp node_modules/@famiglio/git-config/.gitignore .gitignore

# 3. Include .gitconfig from the local Git configuration. Git resolves the
# path from .git/config, so it is ../.gitconfig
git config --local --replace-all include.path ../.gitconfig '^\.\./\.gitconfig$'

# 4. Commit the files, with the manifest and lock file that step 1 changed
git add .gitconfig .gitattributes .gitignore package.json pnpm-lock.yaml
git commit -m "chore: add shared git-config from @famiglio/git-config"
```

Git does not track `.git/config`, so every clone must run step 3. Add it to the `prepare` script of `package.json`, which `pnpm install` runs, and commit `package.json` too. When the project already has a `prepare` script, such as `lefthook install`, append the command with `&&`:

```json
"prepare": "lefthook install && git config --local --replace-all include.path ../.gitconfig '^\\.\\./\\.gitconfig$'"
```

**Alternative: Copy `.gitconfig` instead of symlinking**

```sh
cp node_modules/@famiglio/git-config/.gitconfig .gitconfig
# .gitattributes and .gitignore are copied as above either way
# Then include it and add the prepare script as above
```

**Tradeoffs:**

- ✅ Shared with team via Git
- ✅ Works in CI without global install
- ✅ Pinned to package version in lockfile
- ❌ Must re-run/copy when package updates
- ❌ Each project needs setup

## Hybrid Approach

Use global for personal settings, project-local for team-enforced settings:

1. Global: aliases, editor preferences, credential helpers
2. Project-local: `.gitattributes`, `.gitignore` (enforced via repo)

## Updating

### Global

```sh
pnpm up -g @famiglio/git-config
# No re-linking needed; paths stay the same
```

### Project-Local

```sh
pnpm up @famiglio/git-config
# Merge the new rules into your copies; compare first to keep project rules
diff .gitattributes node_modules/@famiglio/git-config/.gitattributes
diff .gitignore node_modules/@famiglio/git-config/.gitignore
# pnpm up changes the lock file, and can change package.json (DP-2)
git add package.json pnpm-lock.yaml .gitattributes .gitignore
git commit -m "chore: update @famiglio/git-config"
```

### Project-Local (copied)

```sh
pnpm up @famiglio/git-config
# Re-copy .gitconfig, and merge the new rules into the other two as above
cp node_modules/@famiglio/git-config/.gitconfig .gitconfig
# pnpm up changes the lock file, and can change package.json (DP-2)
git add package.json pnpm-lock.yaml .gitconfig .gitattributes .gitignore
git commit -m "chore: update @famiglio/git-config"
```

## Verification

Check that the config is loaded:

```sh
# List all config sources
git config --list --show-origin

# Check specific settings
git config --get core.autocrlf
git config --get include.path
git config --get core.attributesFile
git config --get core.excludesFile

# Test aliases
git st
git lg
```

## Troubleshooting

**Config not loading?**

- Check `git config --list --show-origin` for the include.path
- Global: ensure the include paths are absolute
- Project: the include path is `../.gitconfig`, relative to `.git/config`, and each clone has run the `prepare` script
- For global: verify `pnpm root --global` returns the correct path

**Platform-specific config not loading?**

- Setup included the platform file for the current OS: `.gitconfig-linux` (Linux), `.gitconfig-macos` (macOS), or `.gitconfig-windows` (Windows)
- Check `git config --global --get-all include.path` lists that platform file before `.gitconfig`; re-run setup if it does not

**Want to override a setting?**

- Global: add to `~/.gitconfig.local`
- Project: run `git config --local <key> <value>`, or change the copied `.gitconfig`
