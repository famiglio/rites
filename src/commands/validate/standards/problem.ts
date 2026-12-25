/**
 * @file The type of a problem in a standard.
 */

/**
 * Something to correct.
 */
export interface Problem {
  /**
   * The path of the file, relative to the current folder, with `/`.
   */
  readonly file: string;
  readonly line: number;
  /**
   * What is wrong, and what to write instead.
   */
  readonly message: string;
}
