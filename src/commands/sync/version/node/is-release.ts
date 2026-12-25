/**
 * @file Checks one release of the list of Node.js.
 */

import type { NodeRelease } from './node-release.js';

/**
 * Says whether a value is a release.
 *
 * @param value - Any value.
 * @returns Whether it has the fields of a release.
 */
export function isRelease(value: unknown): value is NodeRelease {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'string' &&
    'lts' in value &&
    (value.lts === false || typeof value.lts === 'string')
  );
}
