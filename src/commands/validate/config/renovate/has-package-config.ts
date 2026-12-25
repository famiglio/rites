/**
 * @file Looks for a Renovate configuration in `package.json`.
 */

import { existsSync } from 'node:fs';

import { readInsideCwd } from '../../../../lib/safe-path/read-inside-cwd.js';

/**
 * Says whether `package.json` has a Renovate configuration or presets.
 *
 * @returns Whether it has the `renovate` or the `renovate-config` field.
 */
export function hasPackageConfig(): boolean {
  if (!existsSync('package.json')) return false;
  let content: unknown;
  try {
    content = JSON.parse(readInsideCwd('package.json'));
  } catch (error) {
    throw new Error(
      `Could not read package.json: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  return (
    typeof content === 'object' &&
    content !== null &&
    ('renovate' in content || 'renovate-config' in content)
  );
}
