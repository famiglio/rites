/**
 * @file Runs a command that must succeed.
 */

import type { SpawnSyncOptions } from 'node:child_process';

import { spawnSync } from 'cross-spawn';

/**
 * Runs a command without a shell, and stops when it fails. On Windows it also
 * starts the `.cmd` files that npm and pnpm install.
 *
 * @param command - The name of the command, such as `pnpm`.
 * @param args - Its arguments, one item each.
 * @param options - The folder, the environment, and where the output goes.
 * @returns What the command printed, or an empty text when the output goes
 * somewhere else.
 */
export function runChecked(
  command: string,
  args: readonly string[],
  options: Pick<SpawnSyncOptions, 'cwd' | 'env' | 'stdio'> = {},
): string {
  const result = spawnSync(command, args, {
    ...options,
    encoding: 'utf8',
  });
  const call = [command, ...args].join(' ');

  // The command did not start.
  if (result.error) {
    throw new Error(`Could not run ${call}: ${result.error.message}`, {
      cause: result.error,
    });
  }

  // It started, and failed. Without a pipe, the person has already read why.
  if (result.status !== 0) {
    throw new Error(`Command failed: ${call}\n${result.stderr ?? ''}`.trim());
  }

  return result.stdout ?? '';
}
