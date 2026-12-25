/**
 * @file Writes the versions of Node.js in the project.
 */

import { writeFileSync } from 'node:fs';

import { readPackageJson } from '../../../../lib/read-package-json.js';
import type { NodeVersionPlan } from './plan-node-version.js';

/**
 * Writes the versions of a project in the current folder, and keeps the rest
 * of `package.json`.
 *
 * @param versions - The versions to write.
 */
export function writeNodeVersions(versions: NodeVersionPlan['expected']): void {
  // Keep the other fields, and the other engines.
  const manifest = readPackageJson();
  const rawEngines = manifest['engines'];
  const existingEngines =
    typeof rawEngines === 'object' &&
    rawEngines !== null &&
    !Array.isArray(rawEngines)
      ? // The checks above prove `rawEngines` is a plain object.
        (rawEngines as Record<string, unknown>)
      : {};
  manifest['engines'] = { ...existingEngines, node: versions.engines };

  // Write both files, so that they agree.
  writeFileSync('package.json', `${JSON.stringify(manifest, undefined, 2)}\n`);
  writeFileSync('.nvmrc', `${versions.nvmrc}\n`);
}
