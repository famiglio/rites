---
name: rites-validate-config-renovate
description: Checks the Renovate configuration with the rites validate config renovate command, and fixes what the validator of Renovate reports. Use when the user asks to check or validate renovate.json, renovate.json5 or .renovaterc, after a change to one of them, when Renovate says that the configuration needs a migration, or when this check fails in CI. Not for choosing how Renovate updates the dependencies.
license: MIT
compatibility: Needs Node.js 26 or later, pnpm, and a connection to the npm registry when Renovate is not installed.
metadata:
  author: famiglio
  package: '@famiglio/rites'
---

# Check the Renovate configuration

1. Check that the project has the command:

   ```sh
   pnpm exec rites validate config renovate --help
   ```

   - If `rites` is not found, ask the user before you add it with `pnpm add -D @famiglio/rites`.
   - If the command is unknown, the installed version is too old. Ask the user before you update it.

   The [guide of the command](https://github.com/famiglio/rites/blob/main/docs/rites/validate-config-renovate.md) has every option, exit code and error.

2. Check the configuration. The command finds the file where Renovate does. For a shared preset, such as `default.json`, add its path:

   ```sh
   pnpm exec rites validate config renovate
   ```

   If Renovate is not installed, the command downloads it, so the first run is slow. `No Renovate configuration found` is a warning with the exit code 0: if the project should have one, look for a file with a wrong name.

3. If it fails, read the report above the last line:
   - `Config migration necessary`: apply the lines with `+` and `-` of the report to the file. Keep its comments.
   - `Invalid configuration option`: look up the right name in the [options of Renovate](https://docs.renovatebot.com/configuration-options/), and do not guess it.
   - If the download failed, it is not a problem of the file. Check the connection, and try again.

4. Run the check again until it exits with 0, then show the user the difference, and say if it changes what Renovate does.

5. To check the other tools too, use the skill `rites-validate-configs`.
