/**
 * @file Checks that a value is an object with fields, before the code reads
 * them.
 */

/**
 * Says whether a value is an object with fields.
 *
 * @param value - Any value.
 * @returns Whether it is an object, and not a list or `null`.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
