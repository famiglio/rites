/**
 * @file Reads the fields of a plugin manifest or of `package.json`.
 */

import { isNotFound } from '../../../../lib/is-not-found.js';
import type { Fields } from './fields.js';
import type { ManifestFile } from './manifests.js';
import { readFileText } from './read-file-text.js';

/**
 * Reads a JSON file in the current folder that holds an object.
 *
 * @param file - The file to read.
 * @returns Its fields.
 */
export function readFields(file: 'package.json' | ManifestFile): Fields {
  // A missing or broken file needs a message that says which one it is.
  let data: unknown;
  try {
    data = JSON.parse(readFileText(file));
  } catch (error) {
    if (file === 'package.json' && isNotFound(error)) {
      throw new Error('package.json does not exist in the current folder.', {
        cause: error,
      });
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read ${file}: ${reason}`, { cause: error });
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error(`${file} must hold a JSON object.`);
  }
  // The check above lets only an object through, and its values stay unknown.
  return data as Fields;
}
