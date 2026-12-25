/**
 * @file The `rites sync version` command: checks or updates the version of
 * Node.js or pnpm that the project in the current folder declares, or the
 * version of its agent plugin manifests.
 */

import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { runSyncVersionNode } from './node/index.js';
import { runSyncVersionPlugin } from './plugin/index.js';
import { runSyncVersionPnpm } from './pnpm/index.js';
import { SYNC_VERSION_HELP } from './sync-version-help.js';

/**
 * Runs the `sync version` command with its arguments.
 *
 * @param args - The arguments after `rites sync version`.
 * @returns The exit code.
 */
export async function runSyncVersion(args: readonly string[]): Promise<number> {
  const [command, ...rest] = args;

  if (command === undefined || ['--help', '-h'].includes(command)) {
    print(SYNC_VERSION_HELP);

    return 0;
  }

  if (command === 'node') {
    return runSyncVersionNode(rest);
  }

  if (command === 'plugin') {
    return runSyncVersionPlugin(rest);
  }

  if (command === 'pnpm') {
    return runSyncVersionPnpm(rest);
  }

  printError(
    `rites sync version: unknown command "${command}". Run "rites sync version --help".`,
  );

  return 1;
}
