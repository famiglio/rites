/**
 * @file Runs the GitHub CLI.
 */

import { spawnSync } from 'node:child_process';

/**
 * Runs `gh` in the current folder. It needs no shell: on Windows too, it is a
 * program and not a `.cmd` file.
 *
 * @param args - The arguments for `gh`.
 * @param stdout - Whether to return what it prints, or to show it.
 * @returns The exit code, or 1 when a signal stopped it, and the output.
 */
export function callGh(
  args: readonly string[],
  stdout: 'inherit' | 'pipe',
): { output: string; status: number } {
  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    stdio: ['ignore', stdout, 'inherit'],
  });
  if (result.error) {
    throw new Error(`Could not run gh: ${result.error.message}`, {
      cause: result.error,
    });
  }
  // With "inherit" there is no output to read.
  return { output: result.stdout ?? '', status: result.status ?? 1 };
}
