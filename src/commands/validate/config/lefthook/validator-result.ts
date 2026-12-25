/**
 * @file The type of the report of Lefthook.
 */

/**
 * What `lefthook validate` reported.
 */
export interface ValidatorResult {
  /**
   * The exit code, or `null` when a signal stopped the command.
   */
  readonly status: number | null;
  /**
   * What the command wrote on the standard error.
   */
  readonly stderr: string;
  /**
   * What the command wrote on the standard output.
   */
  readonly stdout: string;
}
