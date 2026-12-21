# Development environment: changes of this project

## `single-install-command`

`pnpm install` does not install the Git hooks. Run `pnpm exec lefthook install` once after it. `package.json` has no `prepare` script, and `allowBuilds` in `pnpm-workspace.yaml` stops the install script of Lefthook.

**Why:** an installation replaced the hooks of tools that set their own `core.hooksPath`, such as an agent workspace. CI runs the same checks, so a computer without the hooks cannot let a problem through.
