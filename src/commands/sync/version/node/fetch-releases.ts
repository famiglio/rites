/**
 * @file Downloads the list of releases of Node.js.
 */

import type { NodeRelease } from './node-release.js';
import { parseReleases } from './parse-releases.js';
import { RELEASES_URL } from './releases-url.js';

/**
 * Downloads the list of releases.
 *
 * @returns Every release, prereleases included, newest first.
 */
export async function fetchReleases(): Promise<NodeRelease[]> {
  // A server that does not answer must not stop the command forever.
  let response: Response;
  try {
    response = await fetch(RELEASES_URL, {
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${RELEASES_URL} did not answer: ${reason}`, {
      cause: error,
    });
  }

  // An answer can be an error page.
  if (!response.ok) {
    throw new Error(`${RELEASES_URL} answered ${response.status}.`);
  }
  return parseReleases(await response.json());
}
