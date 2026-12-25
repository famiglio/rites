/**
 * @file Gives the same order to the paths on every computer.
 */

/**
 * Compares two texts, to sort them in the same order on every computer.
 *
 * @param a - The first text.
 * @param b - The second text.
 * @returns A negative number when the first one comes first.
 */
export function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
