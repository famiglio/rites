/**
 * @file Gives the right exit code to a command that fails.
 */

import { printError } from '../../output/print-error.js';
import { EXIT_CODES } from './exit-codes.js';
import { isUsageError } from './is-usage-error.js';

/**
 * Runs a command, and turns an error into its message on `stderr` and the exit
 * code of a wrong use or of a failure.
 *
 * @param run - The command. It returns its own code when the check could run.
 * @returns The exit code.
 */
export async function withExitCodes(
  run: () => number | Promise<number>,
): Promise<number> {
  try {
    return await run();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    printError(`rites: ${message}`);

    return isUsageError(error) ? EXIT_CODES.usage : EXIT_CODES.failure;
  }
}
