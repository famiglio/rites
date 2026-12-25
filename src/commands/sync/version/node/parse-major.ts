/**
 * @file Reads the major of a version of Node.js.
 */

/**
 * Reads the major of an exact version.
 *
 * @param version - A version, such as `26.15.0` or `v26.15.0`.
 * @returns The major, or `undefined` for an alias, a range or a prerelease.
 */
export function parseMajor(version: string): number | undefined {
  const major = /^v?(\d+)\.\d+\.\d+$/.exec(version)?.[1];
  return major === undefined ? undefined : Number(major);
}
