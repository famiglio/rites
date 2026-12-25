/**
 * @file Asks a command for a version.
 */

import { spawnSync } from 'node:child_process';

import { commandCall } from '../../../../lib/external-command/command-call.js';

/**
 * How long to wait for the version of Renovate, in milliseconds.
 */
const VERSION_TIMEOUT = 10_000;

/**
 * Reads the version that a command prints.
 *
 * @param command - The name of the command.
 * @param commandArgs - Its arguments.
 * @returns The version, or `undefined` when the command fails or is too slow.
 */
export function readVersion(
  command: string,
  commandArgs: readonly string[],
): string | undefined {
  const { args, file, shell } = commandCall(command, commandArgs);
  const result = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
    timeout: VERSION_TIMEOUT,
  });
  // The command is missing, or took too long: the caller says so.
  return result.error ? undefined : /^\d+\.\d+\.\d+$/m.exec(result.stdout)?.[0];
}
