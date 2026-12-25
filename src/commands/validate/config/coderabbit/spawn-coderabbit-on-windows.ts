/**
 * @file Starts the CodeRabbit CLI on Windows.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

import { prepareCoderabbitCall } from './prepare-coderabbit-call.js';

/**
 * Starts `coderabbit` through the shell on Windows, where it is a `.cmd` file
 * that only a shell can run.
 *
 * @param args - The arguments for `coderabbit`.
 * @returns The spawn result.
 */
export function spawnCoderabbitOnWindows(
  args: readonly string[],
): SpawnSyncReturns<Buffer> {
  const { args: callArgs, file } = prepareCoderabbitCall(args, 'win32');
  // commandCall refuses any argument with a character that a shell reads.
  return spawnSync(file, callArgs, {
    shell: true,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
}
