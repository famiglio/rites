/**
 * @file Reads the major of a version of Renovate.
 */

/**
 * Reads the major of an exact version.
 *
 * @param version - A version, such as `45.1.0`.
 * @returns The major, such as `45`.
 */
export function readMajor(version: string): number {
  return Number(version.split('.', 1)[0]);
}
