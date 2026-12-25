/**
 * @file The type of a Markdown file, after it is read.
 */

/**
 * A heading of a Markdown file.
 */
export interface Heading {
  readonly level: number;
  readonly line: number;
  readonly text: string;
}

/**
 * A Markdown file, ready to check.
 */
export interface Page {
  readonly file: string;
  readonly headings: readonly Heading[];
  /**
   * The lines of the file. Those of the code blocks are empty, because an
   * example can contain anything.
   */
  readonly lines: readonly string[];
  readonly text: string;
}
