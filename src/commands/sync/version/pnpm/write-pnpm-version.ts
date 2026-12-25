/**
 * @file Writes the version of pnpm in the project.
 */

import { writeFileSync } from 'node:fs';

import { readPackageJson } from '../../../../lib/read-package-json.js';

/**
 * Writes `packageManager` in `package.json` of the current folder.
 *
 * @param version - The exact version to write.
 */
export function writePnpmVersion(version: string): void {
  const manifest = readPackageJson();
  manifest['packageManager'] = `pnpm@${version}`;
  writeFileSync('package.json', `${JSON.stringify(manifest, undefined, 2)}\n`);
}
