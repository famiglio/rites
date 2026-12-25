/**
 * @file Reads the lists that `gh` prints.
 */

import { isRecord } from './is-record.js';

/**
 * Parses the JSON list that `gh` prints.
 *
 * @param text - What `gh` printed.
 * @returns The objects of the list.
 */
export function parseList(text: string): Record<string, unknown>[] {
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value)) {
    throw new TypeError(`GitHub did not answer with a list: ${text}`);
  }
  return value.filter((item) => isRecord(item));
}
