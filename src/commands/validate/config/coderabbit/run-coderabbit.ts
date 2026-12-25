/**
 * @file Runs the CodeRabbit CLI.
 */

import { spawnSync } from 'cross-spawn';

import { CODERABBIT_COMMAND } from './coderabbit-names.js';

/**
 * Runs `coderabbit` in the current folder, with its report shown in the
 * terminal.
 *
 * The command is fixed: only the configuration path, checked inside the
 * current folder, changes. No shell reads it, so it can have spaces.
 *
 * @param args - The arguments for `coderabbit`.
 * @returns The exit code of `coderabbit`, or 1 when a signal stopped it.
 */
export function runCoderabbit(args: readonly string[]): number {
  const result = spawnSync(CODERABBIT_COMMAND, args, {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (result.error) {
    throw new Error(
      `Could not run ${CODERABBIT_COMMAND}: ${result.error.message}`,
      { cause: result.error },
    );
  }
  return result.status ?? 1;
}
