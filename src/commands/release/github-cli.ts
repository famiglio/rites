/**
 * @file The type of the GitHub CLI, as the command uses it.
 */

/**
 * The GitHub CLI, as the command uses it. Tests use a fake one.
 */
export interface GitHubCli {
  /**
   * Runs `gh` and returns what it prints. Throws when it fails.
   */
  readonly read: (args: readonly string[]) => string;
  /**
   * Runs `gh` with its output in the terminal, and returns its exit code.
   */
  readonly show: (args: readonly string[]) => number;
}
