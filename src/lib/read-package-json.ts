/**
 * @file Reads `package.json` of the current folder.
 */

import { readFileSync } from 'node:fs';

import { isNotFound } from './is-not-found.js';

/**
 * Reads `package.json` in the current folder as a JSON object.
 *
 * @returns The parsed fields of `package.json`.
 */
export function readPackageJson(): Record<string, unknown> {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync('package.json', 'utf8'));
  } catch (error) {
    if (isNotFound(error)) {
      throw new Error('package.json does not exist in the current folder.', {
        cause: error,
      });
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read package.json: ${reason}`, { cause: error });
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('package.json must hold a JSON object.');
  }
  // The check above ensures `data` is a non-null, non-array object.
  return data as Record<string, unknown>;
}
