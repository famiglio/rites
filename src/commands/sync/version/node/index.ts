/**
 * @file The `rites sync version node` command: compares the Node.js version of
 * `.nvmrc` and `engines.node` of `package.json` in the current folder with the
 * latest release. Checks by default; writes or creates both with `--fix`. Looks
 * at every release, or only at LTS ones with `--lts`. Stays in the same major,
 * unless `--allow-major` allows a newer one.
 */

import { withExitCodes } from '../../../../lib/exit-codes/with-exit-codes.js';
import { fetchReleases } from './fetch-releases.js';
import { run } from './run.js';

/**
 * Runs the `sync version node` command with its arguments.
 *
 * @param args - The arguments after `rites sync version node`.
 * @returns The exit code.
 */
export async function runSyncVersionNode(
  args: readonly string[],
): Promise<number> {
  return withExitCodes(() => run({ args, loadReleases: fetchReleases }));
}
