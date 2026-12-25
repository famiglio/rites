/**
 * @file Asks a command for a version.
 */

import { spawnSync } from 'cross-spawn';

/**
 * How long to wait for the version of Renovate, in milliseconds.
 */
const VERSION_TIMEOUT = 10_000;

/**
 * Reads the version that a command prints.
 *
 * @param command - The name of the command.
 * @param args - Its arguments.
 * @returns The version, or `undefined` when the command fails or is too slow.
 */
export function readVersion(
  command: string,
  args: readonly string[],
): string | undefined {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: VERSION_TIMEOUT,
  });
  // The command is missing, or took too long: the caller says so.
  return result.error ? undefined : /^\d+\.\d+\.\d+$/m.exec(result.stdout)?.[0];
}
