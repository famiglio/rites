/**
 * @file The `rites sync version pnpm` command: compares the pnpm version of
 * `packageManager` in `package.json` of the current folder with the latest
 * release, which `pnpm view` gives. Checks by default; updates with
 * `pnpm self-update` with `--fix`, which changes `pnpm-lock.yaml` too, and the
 * pnpm of the computer. Stays in the same major, unless `--allow-major` allows
 * a newer one.
 *
 * The check never writes `pnpm-lock.yaml`. But when the file has no
 * `packageManagerDependencies`, `pnpm run` adds them as it starts, before this
 * command, as every pnpm command does that switches to `packageManager`.
 */

import { withExitCodes } from '../../../../lib/exit-codes/with-exit-codes.js';
import { requireCommand } from '../../../../lib/external-command/require-command.js';
import { parseOptions } from './parse-options.js';
import { readRunningVersion } from './read-running-version.js';
import { run } from './run.js';
import { selfUpdate } from './self-update.js';
import { viewDistTags } from './view-dist-tags.js';

/**
 * Runs the `sync version pnpm` command with its arguments.
 *
 * @param args - The arguments after `rites sync version pnpm`.
 * @returns The exit code.
 */
export async function runSyncVersionPnpm(
  args: readonly string[],
): Promise<number> {
  return withExitCodes(() => {
    const { help, json } = parseOptions(args);

    // The help must work without pnpm too.
    if (!help) {
      requireCommand('pnpm', {
        reason: 'The rite needs it to find and install the latest release.',
        url: 'https://pnpm.io/installation',
      });
    }

    // Give the steps the real calls to pnpm.
    return run({
      args,
      loadRunning: () => readRunningVersion(),
      loadTags: () => viewDistTags(),
      update: (version) => {
        selfUpdate(version, json);
      },
    });
  });
}
