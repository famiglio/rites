---
name: rites-release
description: Checks that a Changesets release can start on GitHub, and starts it, with the rites release command. Use when the user asks to start, trigger or launch a release now, to see if a release is ready or which changesets wait on main, or when rites release fails. Not for writing a changeset, or for publishing to npm by hand.
license: MIT
compatibility: Needs Node.js 26 or later, pnpm, and the GitHub CLI (gh), signed in.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Start a release

1. Check that the project has the command:

   ```sh
   pnpm exec rites release --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.
   - If `gh` is missing or not signed in, ask the user to install it or to run `gh auth login`.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/release.md) has every option, exit code and error.

2. Check the release. This starts nothing:

   ```sh
   pnpm exec rites release
   ```

   It reads `main` on GitHub, so local changes and changesets that are not merged do not count. If it fails:
   - `Nothing to release`: tell the user, and stop. Do not write a changeset only to make it pass.
   - `main has no .github/workflows/...`: look for the release workflow in `.github/workflows/`, and run the check again with `--workflow <file>`.
   - `no "workflow_dispatch" trigger`, or required inputs: the workflow does not follow the [release convention](https://github.com/famiglio/rites/blob/main/docs/rites/release.md#the-release-convention). Propose the change. It works only after it is merged into `main`.

3. Show the user the changesets that the check listed, and ask for a yes before you start. The release runs on GitHub, where other people see it. If the user only wanted to know the state, stop here.

4. Start it, with the same `--workflow` as in the check:

   ```sh
   pnpm exec rites release --start
   ```

   It waits until the workflow ends, which can take some minutes, so give the command enough time. If it stops halfway, do not start it again: find the run with `gh run list --workflow <file>`, and follow that one.

5. Give the user the address of the version pull request that the command prints. Do not merge it, and do not approve the publish: a person reads the changelog and does both.
