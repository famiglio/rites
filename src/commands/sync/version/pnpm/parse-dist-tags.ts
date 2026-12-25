/**
 * @file Checks the tags that `pnpm view` prints.
 */

import type { DistTags } from './dist-tags.js';

/**
 * Checks the tags that `pnpm view` prints.
 *
 * @param output - The JSON that the command prints.
 * @returns The tags, when every one has a version.
 */
export function parseDistTags(output: string): DistTags {
  let data: unknown;
  try {
    data = JSON.parse(output);
  } catch (error) {
    throw new Error('pnpm view did not print valid JSON.', { cause: error });
  }
  if (
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    Object.values(data).every((version) => typeof version === 'string')
  ) {
    // The checks above prove that it is an object with only texts.
    return data as DistTags;
  }
  throw new Error('pnpm view did not print the tags of pnpm.');
}
