/**
 * @file The type of a stream that the output writes to.
 */

/**
 * A stream that the output writes to, such as `process.stdout`.
 */
export interface OutputStream {
  /**
  Whether the stream is a terminal.
  */
  isTTY?: boolean;
}
