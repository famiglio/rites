/**
 * @file Reads the major of a version of pnpm.
 */

/**
 * Reads the major of an exact version.
 *
 * @param version - A text, such as `12.29.0`.
 * @returns The major, or `undefined` for a tag, a range or a prerelease.
 */
export function parseMajor(version: string): number | undefined {
  const major = /^(\d+)\.\d+\.\d+$/.exec(version)?.[1];
  return major === undefined ? undefined : Number(major);
}
