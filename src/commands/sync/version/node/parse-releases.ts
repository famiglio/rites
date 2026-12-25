/**
 * @file Checks the list of releases of Node.js.
 */

import { isRelease } from './is-release.js';
import type { NodeRelease } from './node-release.js';
import { RELEASES_URL } from './releases-url.js';

/**
 * Checks the list of releases that nodejs.org sends.
 *
 * @param data - The content of the answer.
 * @returns The same list, when every release is valid.
 */
export function parseReleases(data: unknown): NodeRelease[] {
  if (Array.isArray(data) && data.length > 0 && data.every(isRelease)) {
    return data;
  }
  throw new Error(`${RELEASES_URL} did not send a list of releases.`);
}
