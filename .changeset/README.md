# Changesets

This folder holds the [changesets](https://github.com/changesets/changesets) of the pending release. Each changeset is a Markdown file that names the package, the kind of version bump, and a summary for the changelog.

Add one with every change that users of `rites` should know about, such as a new command or option, or a fixed bug, but not for tests, CI or internal documentation (RL-8):

```sh
pnpm changeset
```

Before `1.0.0`, a breaking change or a feature is a `minor` bump, and a fix is a `patch`. Never add a `major` changeset on `0.x` (RL-2).

`pnpm release:version` applies the pending changesets: it bumps the version in `package.json` and writes `CHANGELOG.md`, in a pull request (RL-5). See the [releases standard](../docs/standards/releases.md).
