/**
 * @file Runs the CodeRabbit CLI.
 */

import { spawnSync } from 'node:child_process';

import { CODERABBIT_COMMAND } from './coderabbit-names.js';
import { spawnCoderabbitOnWindows } from './spawn-coderabbit-on-windows.js';

/**
 * Runs `coderabbit` in the current folder, with its report shown in the
 * terminal.
 *
 * The command is fixed: only the configuration path, checked inside the
 * current folder, changes. A shell starts the command only on Windows, where
 * npm installs it as a `.cmd` file, and `commandCall` refuses every argument
 * that a shell would read as code.
 *
 * @param args - The arguments for `coderabbit`.
 * @returns The exit code of `coderabbit`, or 1 when a signal stopped it.
 */
export function runCoderabbit(args: readonly string[]): number {
  const result =
    process.platform === 'win32'
      ? spawnCoderabbitOnWindows(args)
      : spawnSync(CODERABBIT_COMMAND, [...args], {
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
