/**
 * @file The exit codes of the commands that other tools call, so that a tool
 * can tell a problem in the project from a check that could not run.
 */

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
