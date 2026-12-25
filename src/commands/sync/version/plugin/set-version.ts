/**
 * @file Puts the version in a plugin manifest.
 */

import type { Fields } from './fields.js';

/**
 * Sets the version of a manifest, right after its `$schema` (if any) and name.
 *
 * @param manifest - The fields of the manifest.
 * @param version - What to write, such as `1.4.0`.
 * @returns The new fields. The others keep their order.
 */
export function setVersion(manifest: Fields, version: string): Fields {
  const { $schema, name, version: _, ...others } = manifest;
  return {
    ...($schema !== undefined && { $schema }),
    ...(name !== undefined && { name }),
    version,
    ...others,
  };
}
