/**
 * @file Leaves out the lines that say nothing.
 */

/**
 * Splits a text into its lines that have a letter, without the spaces around
 * them: the indentation changes inside a list, and brackets are in every file.
 *
 * @param text - The content of a file or of a code block.
 * @returns The meaningful ones, in their order.
 */
export function meaningfulLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /[a-z]/i.test(line));
}
