/**
 * @file The exit codes of the commands that other tools call, so that a tool
 * can tell a problem in the project from a check that could not run.
 */

import { printError } from '../output.js';

/**
 * What each exit code means. The guides in `docs/rites/` promise them.
 */
export const EXIT_CODES = {
  /**
   * There is no problem, or `--fix` solved it.
   */
  ok: 0,
  /**
   * The check found a problem, such as an old version.
   */
  problem: 1,
  /**
   * The command line is wrong, such as an unknown option.
   */
  usage: 2,
  /**
   * The check could not run, such as without an answer from the network.
   */
  failure: 3,
} as const;

/**
 * Says whether an error comes from `parseArgs`, which refused the arguments.
 *
 * @param error - Any thrown value.
 * @returns Whether its code starts with `ERR_PARSE_ARGS_`.
 */
function isUsageError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code.startsWith('ERR_PARSE_ARGS_')
  );
}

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
